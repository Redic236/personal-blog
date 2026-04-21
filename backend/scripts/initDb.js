const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config/env');

const SCHEMA_PATH = path.join(__dirname, '..', 'src', 'config', 'schema.sql');

async function main() {
  const sql = fs.readFileSync(SCHEMA_PATH, 'utf8');

  const conn = await mysql.createConnection({
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    multipleStatements: true,
  });

  try {
    console.log(`[db:init] creating database \`${db.database}\` if not exists...`);
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${db.database}\``);

    console.log('[db:init] applying schema...');
    await conn.query(sql);

    const [tables] = await conn.query('SHOW TABLES');
    const tableKey = `Tables_in_${db.database}`;
    const names = tables.map((row) => row[tableKey]);
    console.log('[db:init] done. tables:', names.join(', '));
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('[db:init] failed:', err.message);
  process.exit(1);
});
