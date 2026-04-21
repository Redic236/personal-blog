const { pool } = require('../config/db');

const PUBLIC_COLUMNS = 'id, username, email, avatar, created_at';

async function findByUsername(username) {
  const [rows] = await pool.query(
    'SELECT id, username, email, password, avatar, created_at FROM users WHERE username = ? LIMIT 1',
    [username]
  );
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await pool.query(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function findPublicById(id) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function create({ username, email, passwordHash }) {
  const [result] = await pool.query(
    'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
    [username, email, passwordHash]
  );
  return findPublicById(result.insertId);
}

const UPDATABLE_FIELDS = ['avatar'];

async function update(id, fields) {
  const sets = [];
  const params = [];
  for (const key of UPDATABLE_FIELDS) {
    if (!(key in fields)) continue;
    sets.push(`${key} = ?`);
    params.push(fields[key]);
  }
  if (sets.length === 0) return findPublicById(id);
  params.push(id);
  await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, params);
  return findPublicById(id);
}

module.exports = { findByUsername, findByEmail, findPublicById, create, update };
