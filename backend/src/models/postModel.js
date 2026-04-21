const { pool } = require('../config/db');

const UPDATABLE_FIELDS = ['title', 'content', 'cover', 'category', 'tags', 'status'];
const VALID_STATUSES = new Set(['draft', 'published']);
const EXCERPT_LEN = 200;

function makeExcerpt(content) {
  if (!content) return '';
  if (content.length <= EXCERPT_LEN) return content;
  return content.slice(0, EXCERPT_LEN) + '…';
}

const SELECT_WITH_AUTHOR = `
  SELECT
    a.id, a.title, a.content, a.cover, a.category, a.tags,
    a.views, a.status, a.created_at, a.updated_at,
    a.author_id, u.username AS author_username, u.avatar AS author_avatar
  FROM articles a
  JOIN users u ON u.id = a.author_id
`;

async function loadLikesMetadata(postIds, viewerUserId = null) {
  if (postIds.length === 0) {
    return { counts: new Map(), liked: new Set() };
  }

  const placeholders = postIds.map(() => '?').join(',');
  const [countRows] = await pool.query(
    `SELECT post_id, COUNT(*) AS cnt FROM likes WHERE post_id IN (${placeholders}) GROUP BY post_id`,
    postIds
  );
  const counts = new Map(
    countRows.map((r) => [r.post_id, Number(r.cnt) || 0])
  );

  let liked = new Set();
  if (viewerUserId) {
    const [likedRows] = await pool.query(
      `SELECT post_id FROM likes WHERE user_id = ? AND post_id IN (${placeholders})`,
      [viewerUserId, ...postIds]
    );
    liked = new Set(likedRows.map((r) => r.post_id));
  }

  return { counts, liked };
}

function shapeRow(row, likesMeta, { full = true } = {}) {
  if (!row) return null;
  const shaped = {
    id: row.id,
    title: row.title,
    content: full ? row.content : makeExcerpt(row.content),
    cover: row.cover,
    category: row.category,
    tags: row.tags,
    views: row.views,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    likesCount: likesMeta.counts.get(row.id) ?? 0,
    likedByMe: likesMeta.liked.has(row.id),
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar: row.author_avatar,
    },
  };
  if (!full) shaped.truncated = true;
  return shaped;
}

async function create({ title, content, cover, category, tags, status, authorId }) {
  const normalizedStatus = VALID_STATUSES.has(status) ? status : 'published';
  const [result] = await pool.query(
    'INSERT INTO articles (title, content, cover, category, tags, status, author_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      title,
      content,
      cover ?? null,
      category ?? null,
      tags ? JSON.stringify(tags) : null,
      normalizedStatus,
      authorId,
    ]
  );
  return findById(result.insertId, authorId);
}

async function findById(id, viewerUserId = null) {
  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} WHERE a.id = ? LIMIT 1`,
    [id]
  );
  if (!rows[0]) return null;
  const likesMeta = await loadLikesMetadata([rows[0].id], viewerUserId);
  return shapeRow(rows[0], likesMeta);
}

async function findAuthorIdById(id) {
  const [rows] = await pool.query('SELECT author_id FROM articles WHERE id = ? LIMIT 1', [id]);
  return rows[0] ? rows[0].author_id : null;
}

async function exists(id) {
  const [rows] = await pool.query('SELECT 1 FROM articles WHERE id = ? LIMIT 1', [id]);
  return rows.length > 0;
}

async function list({
  page,
  pageSize,
  category,
  keyword,
  yearMonth,
  viewerUserId = null,
  full = false,
}) {
  const filters = ["a.status = 'published'"];
  const filterParams = [];

  if (category) {
    filters.push('a.category = ?');
    filterParams.push(category);
  }
  if (keyword) {
    filters.push("(a.title LIKE ? ESCAPE '\\\\' OR a.content LIKE ? ESCAPE '\\\\')");
    const escaped = keyword.replace(/[\\%_]/g, '\\$&');
    const like = `%${escaped}%`;
    filterParams.push(like, like);
  }
  if (yearMonth) {
    const [y, m] = yearMonth.split('-').map(Number);
    const pad = (n) => String(n).padStart(2, '0');
    const start = `${y}-${pad(m)}-01 00:00:00`;
    const end =
      m === 12
        ? `${y + 1}-01-01 00:00:00`
        : `${y}-${pad(m + 1)}-01 00:00:00`;
    filters.push('a.created_at >= ? AND a.created_at < ?');
    filterParams.push(start, end);
  }

  const where = `WHERE ${filters.join(' AND ')}`;
  const offset = (page - 1) * pageSize;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM articles a ${where}`,
    filterParams
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    [...filterParams, pageSize, offset]
  );

  const likesMeta = await loadLikesMetadata(
    rows.map((r) => r.id),
    viewerUserId
  );

  return { items: rows.map((r) => shapeRow(r, likesMeta, { full })), total };
}

async function listByAuthor({
  authorId,
  status,
  page,
  pageSize,
  full = false,
  viewerUserId = null,
}) {
  const filters = ['a.author_id = ?'];
  const filterParams = [authorId];

  if (status && VALID_STATUSES.has(status)) {
    filters.push('a.status = ?');
    filterParams.push(status);
  }

  const where = `WHERE ${filters.join(' AND ')}`;
  const offset = (page - 1) * pageSize;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM articles a ${where}`,
    filterParams
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `${SELECT_WITH_AUTHOR} ${where} ORDER BY a.updated_at DESC LIMIT ? OFFSET ?`,
    [...filterParams, pageSize, offset]
  );

  const likesMeta = await loadLikesMetadata(
    rows.map((r) => r.id),
    viewerUserId
  );

  return { items: rows.map((r) => shapeRow(r, likesMeta, { full })), total };
}

async function update(id, fields, viewerUserId = null) {
  const sets = [];
  const params = [];
  for (const key of UPDATABLE_FIELDS) {
    if (!(key in fields)) continue;
    sets.push(`${key} = ?`);
    const value = fields[key];
    if (key === 'tags' && value != null) {
      params.push(JSON.stringify(value));
    } else {
      params.push(value);
    }
  }
  if (sets.length === 0) return findById(id, viewerUserId);

  params.push(id);
  await pool.query(`UPDATE articles SET ${sets.join(', ')} WHERE id = ?`, params);
  return findById(id, viewerUserId);
}

async function remove(id) {
  await pool.query('DELETE FROM articles WHERE id = ?', [id]);
}

async function incrementAndGetViews(id) {
  const [result] = await pool.query(
    "UPDATE articles SET views = views + 1 WHERE id = ? AND status = 'published'",
    [id]
  );
  if (result.affectedRows === 0) return null;
  const [rows] = await pool.query(
    'SELECT views FROM articles WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ? rows[0].views : null;
}

async function archiveGroups() {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
     FROM articles
     WHERE status = 'published'
     GROUP BY month
     ORDER BY month DESC`
  );
  return rows.map((r) => ({ month: r.month, count: Number(r.count) }));
}

module.exports = {
  create,
  findById,
  findAuthorIdById,
  exists,
  list,
  listByAuthor,
  update,
  remove,
  incrementAndGetViews,
  archiveGroups,
  VALID_STATUSES,
};
