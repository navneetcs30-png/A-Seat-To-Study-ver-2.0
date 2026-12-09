import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const envLocalPath = path.resolve(rootDir, '.env.local');
const envPath = path.resolve(rootDir, '.env');

// Load .env.local first (written by `neon deploy` / `neon env pull`),
// then .env as fallback. Existing process.env values always take precedence.
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath, quiet: true });
}
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath, quiet: true });
}
