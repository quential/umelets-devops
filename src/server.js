const app = require('./app');
const { pool, init } = require('./db');
const { log } = require('./log');

const port = Number(process.env.PORT || 3000);
pool.on('error', (err) => log('error', 'db_connection_failed', { code: err.code ?? 'unknown' }));

async function start() {
  await init();
  const server = app.listen(port, '0.0.0.0', () => log('info', 'listening', { port }));
  server.on('error', (err) => {
    log('error', 'listen_failed', { code: err.code ?? 'unknown' });
    process.exit(1);
  });
  const stop = () => server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

start().catch((err) => {
  log('error', 'startup_failed', { code: err.code ?? 'unknown' });
  process.exit(1);
});
