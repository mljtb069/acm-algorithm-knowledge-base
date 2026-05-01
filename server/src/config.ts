import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const isWindows = os.platform() === 'win32';

function getDataDir(): string {
  if (process.env.ACM_KB_DATA_DIR) {
    return process.env.ACM_KB_DATA_DIR;
  }
  // Cross-platform: use XDG_DATA_HOME on Linux, Application Support on macOS, AppData on Windows
  if (!isWindows && process.env.XDG_DATA_HOME) {
    return path.join(process.env.XDG_DATA_HOME, 'acm-kb');
  }
  return path.join(PROJECT_ROOT, 'data');
}

const dataDir = getDataDir();

export const config = {
  port: parseInt(process.env.ACM_KB_PORT || '5175', 10),
  host: process.env.ACM_KB_HOST || '127.0.0.1',
  dbPath: path.join(dataDir, 'acm-kb.db'),
  backupsDir: path.join(dataDir, 'backups'),
  dataDir,
  // Timeout values (ms)
  urlImportTimeout: parseInt(process.env.ACM_KB_IMPORT_TIMEOUT || '30000', 10),
  // Environment
  env: process.env.NODE_ENV || 'development',
  isWindows,
};
