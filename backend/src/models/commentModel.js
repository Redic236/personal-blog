const { pool } = require('../config/db');

const SELECT_WITH_AUTHOR = `
  SELECT
    c.id, c.post_id, c.parent_id, c.user_id, c.content, c.created_at,
    u.username AS author_username, u.avatar AS author_avatar
  FROM comments c
  JOIN users u ON u.id = c.user_id
`;

function shapeRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    post_id: row.post_id,
    parent_id: row.parent_id,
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
    'SELECT COUNT(*) AS total FROM comments WHERE post_id = ? AND parent_id IS NULL',
    [postId]
  );
  const total = countRows[0].total;

  const [topRows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE c.post_id = ? AND c.parent_id IS NULL ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?`,
    [postId, pageSize, offset]
  );
  const topItems = topRows.map(shapeRow);

  if (topItems.length === 0) {
    return { items: [], total };
  }

  const topIds = topItems.map((c) => c.id);
  const placeholders = topIds.map(() => '?').join(',');
  const [replyRows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE c.parent_id IN (${placeholders}) ORDER BY c.created_at ASC, c.id ASC`,
    topIds
  );
  const replies = replyRows.map(shapeRow);

  const byParent = new Map();
  for (const r of replies) {
    if (!byParent.has(r.parent_id)) byParent.set(r.parent_id, []);
    byParent.get(r.parent_id).push(r);
  }

  for (const top of topItems) {
    top.replies = byParent.get(top.id) ?? [];
  }

  return { items: topItems, total };
}

async function create({ postId, userId, parentId, content }) {
  const [result] = await pool.query(
    'INSERT INTO comments (post_id, user_id, parent_id, content) VALUES (?, ?, ?, ?)',
    [postId, userId, parentId ?? null, content]
  );
  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE c.id = ? LIMIT 1`,
    [result.insertId]
  );
  return shapeRow(rows[0]);
}

async function findById(id) {
  const [rows] = await pool.query(
    'SELECT id, post_id, user_id, parent_id FROM comments WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function remove(id) {
  await pool.query('DELETE FROM comments WHERE id = ?', [id]);
}

module.exports = { listByPost, create, findById, remove };
