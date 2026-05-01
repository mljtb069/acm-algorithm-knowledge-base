import { config } from './config.js';
import { createApp } from './app.js';
import { runMigrations } from './db/migrate.js';

runMigrations();

const app = createApp();

app.listen(config.port, config.host, () => {
  console.log(`[server] ACM Knowledge Base backend running on http://${config.host}:${config.port}`);
  console.log(`[server] Environment: ${config.env}`);
  console.log(`[server] Data directory: ${config.dataDir}`);
});
