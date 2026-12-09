import { Pool } from 'pg';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { defineConfig } from '@neon/config/v1';
import { NEON_ENV_VAR_KEYS, functionBaseUrl, parseEnv } from '@neon/env';

// Mirrors the services declared in /neon.ts for runtime env validation via @neon/env
const neonServiceConfig = defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  aiGateway: true,
  functions: {
    hello: { name: 'Hello World', source: './hello.ts' },
  },
  buckets: {
    uploads: { access: 'private' },
  },
});

let pooledPgPool = null;
let s3Client = null;

function hasEnv(key) {
  return typeof process.env[key] === 'string' && process.env[key].trim().length > 0;
}

function tryParseEnv(keys) {
  if (!keys.every(hasEnv)) {
    return null;
  }
  try {
    return parseEnv(neonServiceConfig, keys);
  } catch {
    return null;
  }
}

function getPostgresUrl(envKey) {
  const parsed = tryParseEnv([envKey]);
  if (envKey === NEON_ENV_VAR_KEYS.postgres.databaseUrl && parsed?.postgres?.databaseUrl) {
    return parsed.postgres.databaseUrl;
  }
  if (envKey === NEON_ENV_VAR_KEYS.postgres.databaseUrlUnpooled && parsed?.postgres?.databaseUrlUnpooled) {
    return parsed.postgres.databaseUrlUnpooled;
  }
  const raw = typeof process.env[envKey] === 'string' ? process.env[envKey].trim() : '';
  return raw || null;
}

/**
 * Lakebase Postgres (Pooled — DATABASE_URL)
 * Uses a single module-scope node-postgres Pool with bounded max connections
 * for application runtime queries (per neon-postgres skill).
 * Lazily created on first use so idle/unconfigured environments never probe on startup.
 */
export function getNeonPool() {
  if (pooledPgPool) {
    return pooledPgPool;
  }

  const connectionString =
    getPostgresUrl(NEON_ENV_VAR_KEYS.postgres.databaseUrl) ||
    getPostgresUrl(NEON_ENV_VAR_KEYS.postgres.databaseUrlUnpooled);
  if (!connectionString) {
    return null;
  }

  pooledPgPool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

  // Prevent unhandled idle client disconnects (e.g. after scale-to-zero suspend)
  pooledPgPool.on('error', (err) => {
    console.error('[NEON PG] Idle client error:', err.message);
  });

  return pooledPgPool;
}

/**
 * Execute a parameterized SQL query against Lakebase Postgres (pooled).
 * Always use $1, $2, ... placeholders for untrusted parameters.
 */
export async function queryNeon(text, params = []) {
  const pool = getNeonPool();
  if (!pool) {
    throw new Error('Neon Postgres is not configured. Add DATABASE_URL and DATABASE_URL_UNPOOLED in Settings → Secrets or run `neon deploy`.');
  }
  return pool.query(text, params);
}

/**
 * Create a direct (unpooled) connection pool strictly for DDL/migrations,
 * session-level operations, or LISTEN/NOTIFY (DATABASE_URL_UNPOOLED).
 */
export function createNeonDirectPool() {
  const unpooledUrl = getPostgresUrl(NEON_ENV_VAR_KEYS.postgres.databaseUrlUnpooled);
  if (!unpooledUrl) {
    return null;
  }

  const directPool = new Pool({
    connectionString: unpooledUrl,
    max: 2,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 15_000,
  });

  directPool.on('error', (err) => {
    console.error('[NEON PG DIRECT] Idle client error:', err.message);
  });

  return directPool;
}

/**
 * Create a dedicated short-lived Pool for schema migrations & bulk data sync.
 * Strongly prefers DATABASE_URL_UNPOOLED (direct connection per neon-postgres skill),
 * falling back to DATABASE_URL only if the unpooled variable is not configured.
 */
export function createNeonMigrationPool() {
  const unpooledUrl = getPostgresUrl(NEON_ENV_VAR_KEYS.postgres.databaseUrlUnpooled);
  if (unpooledUrl) {
    const pool = new Pool({
      connectionString: unpooledUrl,
      max: 2,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 15_000,
    });
    pool.on('error', (err) => {
      console.error('[NEON PG MIGRATE] Idle client error:', err.message);
    });
    return { pool, isDirect: true };
  }

  const pooledUrl = getPostgresUrl(NEON_ENV_VAR_KEYS.postgres.databaseUrl);
  if (pooledUrl) {
    const pool = new Pool({
      connectionString: pooledUrl,
      max: 2,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 15_000,
    });
    pool.on('error', (err) => {
      console.error('[NEON PG MIGRATE] Idle client error:', err.message);
    });
    return { pool, isDirect: false };
  }

  return { pool: null, isDirect: false };
}

export async function closeNeonPool() {
  if (pooledPgPool) {
    const poolToClose = pooledPgPool;
    pooledPgPool = null;
    await poolToClose.end();
  }
}

/**
 * Neon Object Storage (S3-compatible, path-style addressing required).
 * Reads AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, AWS_REGION
 * from the standard AWS environment chain populated by `neon deploy`.
 */
export const DEFAULT_NEON_BUCKET = 'uploads';

function sanitizeObjectKey(key) {
  const cleaned = String(key || '').replace(/^\/+/, '').trim();
  if (!cleaned || cleaned.includes('..') || cleaned.includes('\0')) {
    throw new Error('Invalid object storage key');
  }
  return cleaned;
}

export function getNeonStorageClient() {
  if (s3Client) {
    return s3Client;
  }

  const parsed = tryParseEnv([
    NEON_ENV_VAR_KEYS.storage.accessKeyId,
    NEON_ENV_VAR_KEYS.storage.secretAccessKey,
    NEON_ENV_VAR_KEYS.storage.endpoint,
    NEON_ENV_VAR_KEYS.storage.region,
  ]);
  if (!parsed?.storage) {
    return null;
  }

  s3Client = new S3Client({
    region: parsed.storage.region,
    endpoint: parsed.storage.endpoint,
    credentials: {
      accessKeyId: parsed.storage.accessKeyId,
      secretAccessKey: parsed.storage.secretAccessKey,
    },
    forcePathStyle: true, // Required by Neon Object Storage
  });

  return s3Client;
}

export async function uploadToNeonStorage(key, body, { contentType, bucket = DEFAULT_NEON_BUCKET, cacheControl } = {}) {
  const client = getNeonStorageClient();
  if (!client) {
    throw new Error('Neon Object Storage is not configured. Run `neon deploy` to populate .env.local.');
  }
  const safeKey = sanitizeObjectKey(key);
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: safeKey,
      Body: body,
      ContentType: contentType || 'application/octet-stream',
      ...(cacheControl ? { CacheControl: cacheControl } : {}),
    })
  );
  return { bucket, key: safeKey };
}

export async function getNeonStorageDownloadUrl(key, { bucket = DEFAULT_NEON_BUCKET, expiresIn = 3600 } = {}) {
  const client = getNeonStorageClient();
  if (!client) {
    throw new Error('Neon Object Storage is not configured. Run `neon deploy` to populate .env.local.');
  }
  const safeKey = sanitizeObjectKey(key);
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket: bucket, Key: safeKey }),
    { expiresIn }
  );
}

export async function getNeonStorageUploadUrl(key, { contentType, bucket = DEFAULT_NEON_BUCKET, expiresIn = 900 } = {}) {
  const client = getNeonStorageClient();
  if (!client) {
    throw new Error('Neon Object Storage is not configured. Run `neon deploy` to populate .env.local.');
  }
  const safeKey = sanitizeObjectKey(key);
  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: safeKey,
      ...(contentType ? { ContentType: contentType } : {}),
    }),
    { expiresIn }
  );
}

export async function deleteFromNeonStorage(key, { bucket = DEFAULT_NEON_BUCKET } = {}) {
  const client = getNeonStorageClient();
  if (!client) {
    throw new Error('Neon Object Storage is not configured. Run `neon deploy` to populate .env.local.');
  }
  const safeKey = sanitizeObjectKey(key);
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: safeKey }));
}

/**
 * Neon AI Gateway (server-side only; NEON_AI_GATEWAY_BASE_URL is a bare host).
 * Appends `/v1` for the unified OpenAI-compatible chat completions and models endpoints.
 */
export function getNeonAiGatewayConfig() {
  const parsed = tryParseEnv([
    NEON_ENV_VAR_KEYS.aiGateway.baseUrl,
    NEON_ENV_VAR_KEYS.aiGateway.apiKey,
  ]);
  if (!parsed?.aiGateway) {
    return null;
  }
  const baseHost = parsed.aiGateway.baseUrl.replace(/\/+$/, '');
  return {
    baseUrl: baseHost,
    unifiedApiUrl: `${baseHost}/v1`,
    responsesApiUrl: `${baseHost}/openai/v1`,
    apiKey: parsed.aiGateway.apiKey,
  };
}

export async function listNeonAiModels() {
  const gw = getNeonAiGatewayConfig();
  if (!gw) {
    throw new Error('Neon AI Gateway is not configured. Run `neon deploy` to populate .env.local.');
  }
  const res = await fetch(`${gw.unifiedApiUrl}/models`, {
    headers: { Authorization: `Bearer ${gw.apiKey}` },
  });
  if (!res.ok) {
    throw new Error(`Neon AI Gateway /v1/models failed with HTTP ${res.status}`);
  }
  return res.json();
}

export async function createNeonChatCompletion({ model, messages, temperature, maxTokens }) {
  const gw = getNeonAiGatewayConfig();
  if (!gw) {
    throw new Error('Neon AI Gateway is not configured. Run `neon deploy` to populate .env.local.');
  }
  const res = await fetch(`${gw.unifiedApiUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${gw.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      ...(typeof temperature === 'number' ? { temperature } : {}),
      ...(typeof maxTokens === 'number' ? { max_tokens: maxTokens } : {}),
    }),
  });
  if (!res.ok) {
    throw new Error(`Neon AI Gateway chat completion failed with HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Neon Auth configuration (preserved alongside existing Firebase Google + OTP auth).
 */
export function getNeonAuthConfig() {
  const parsed = tryParseEnv([
    NEON_ENV_VAR_KEYS.auth.baseUrl,
    NEON_ENV_VAR_KEYS.auth.jwksUrl,
  ]);
  return parsed?.auth ?? null;
}

/**
 * Neon Realtime configuration (NEON_REALTIME_SECRET stays strictly server-side).
 */
export function getNeonRealtimeConfig() {
  const parsed = tryParseEnv([
    NEON_ENV_VAR_KEYS.realtime.url,
    NEON_ENV_VAR_KEYS.realtime.secret,
  ]);
  return parsed?.realtime ?? null;
}

/**
 * Neon Functions base URL resolver using `@neon/env`'s `functionBaseUrl(slug)`.
 */
export function getNeonFunctionUrl(slug = 'hello') {
  try {
    return functionBaseUrl(slug);
  } catch {
    return null;
  }
}

/**
 * Boolean-only check of which Neon services have env vars loaded (never exposes secrets or URLs).
 */
export function getNeonConfiguredServices() {
  return {
    postgresPooled: hasEnv(NEON_ENV_VAR_KEYS.postgres.databaseUrl),
    postgresUnpooled: hasEnv(NEON_ENV_VAR_KEYS.postgres.databaseUrlUnpooled),
    auth: hasEnv(NEON_ENV_VAR_KEYS.auth.baseUrl) && hasEnv(NEON_ENV_VAR_KEYS.auth.jwksUrl),
    aiGateway: hasEnv(NEON_ENV_VAR_KEYS.aiGateway.baseUrl) && hasEnv(NEON_ENV_VAR_KEYS.aiGateway.apiKey),
    objectStorage:
      hasEnv(NEON_ENV_VAR_KEYS.storage.accessKeyId) &&
      hasEnv(NEON_ENV_VAR_KEYS.storage.secretAccessKey) &&
      hasEnv(NEON_ENV_VAR_KEYS.storage.endpoint) &&
      hasEnv(NEON_ENV_VAR_KEYS.storage.region),
    realtime: hasEnv(NEON_ENV_VAR_KEYS.realtime.url) && hasEnv(NEON_ENV_VAR_KEYS.realtime.secret),
    functions: getNeonFunctionUrl('hello') !== null,
  };
}
