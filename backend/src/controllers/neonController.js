import {
  getNeonDatabaseStatus,
  syncSqliteToNeon,
} from '../seeders/migrateNeon.js';

function sanitizeNeonError(err) {
  const msg = String(err?.message || '');
  if (msg.includes('not configured')) {
    return 'Neon PostgreSQL is not configured yet. Add DATABASE_URL and DATABASE_URL_UNPOOLED in Settings → Secrets (or run `neon deploy`) and try again.';
  }
  if (msg.includes('ENOTFOUND') || msg.includes('ECONNREFUSED') || msg.includes('timeout')) {
    return 'Could not connect to Neon PostgreSQL. Verify your connection strings and confirm your Neon branch compute is active.';
  }
  if (msg.includes('password authentication failed') || msg.includes('28P01')) {
    return 'Neon PostgreSQL authentication failed. Double-check DATABASE_URL and DATABASE_URL_UNPOOLED in Settings → Secrets.';
  }
  return 'Failed to sync tables with Neon PostgreSQL. Please verify your Neon connection configuration.';
}

/**
 * GET /api/admin/neon/status
 * Returns boolean configuration state plus local vs. Neon table existence and row counts.
 */
export async function getNeonStatus(req, res) {
  try {
    const status = await getNeonDatabaseStatus();
    return res.json(status);
  } catch (err) {
    console.error('[NEON API] Status check error:', err.message);
    return res.status(500).json({ error: sanitizeNeonError(err) });
  }
}

/**
 * POST /api/admin/neon/sync
 * Creates all 10 relational tables in Neon PostgreSQL and upserts all application data transactionally.
 */
export async function syncToNeon(req, res) {
  try {
    const { isDirect, syncedCounts } = await syncSqliteToNeon();
    const status = await getNeonDatabaseStatus();

    const totalRows = Object.values(syncedCounts).reduce((sum, n) => sum + Number(n || 0), 0);

    return res.json({
      message: `Created all 10 tables and synced ${totalRows.toLocaleString()} rows to Neon PostgreSQL.`,
      connectionType: isDirect ? 'direct' : 'pooled',
      syncedCounts,
      ...status,
    });
  } catch (err) {
    console.error('[NEON API] Sync error:', err.message);
    const statusCode = String(err?.message || '').includes('not configured') ? 400 : 500;
    return res.status(statusCode).json({ error: sanitizeNeonError(err) });
  }
}
