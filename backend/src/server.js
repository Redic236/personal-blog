const app = require('./app');
const { port } = require('./config/env');
const { testConnection } = require('./config/db');

async function start() {
  try {
    await testConnection();
    console.log('[db] connected');
  } catch (err) {
    console.error('[db] connection failed:', err.message);
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(`[server] listening on http://localhost:${port}`);
  });
}

start();
