const { pool } = require('../config/db');

const SELECT_WITH_AUTHOR = `
  SELECT
    c.id, c.post_id, c.user_id, c.content, c.created_at,
    u.username AS author_username, u.avatar AS author_avatar
  FROM comments c
  JOIN users u ON u.id = c.user_id
`;

function shapeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    post_id: row.post_id,
    content: row.content,
    created_at: row.created_at,
    author: {
      id: row.user_id,
      username: row.author_username,
      avatar: row.author_avatar,
    },
  };
}

async function listByPost({ postId, page, pageSize }) {
  const offset = (page - 1) * pageSize;

  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS total FROM comments WHERE post_id = ?',
    [postId]
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE c.post_id = ? ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
    [postId, pageSize, offset]
  );

  return { items: rows.map(shapeRow), total };
}

async function create({ postId, userId, content }) {
  const [result] = await pool.query(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
    [postId, userId, content]
  );
  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE c.id = ? LIMIT 1`,
    [result.insertId]
  );
  return shapeRow(rows[0]);
}

async function findById(id) {
  const [rows] = await pool.query(
    'SELECT id, post_id, user_id FROM comments WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function remove(id) {
  await pool.query('DELETE FROM comments WHERE id = ?', [id]);
}

module.exports = { listByPost, create, findById, remove };
