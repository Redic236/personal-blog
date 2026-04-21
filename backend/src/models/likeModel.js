const { pool } = require('../config/db');

async function toggle(userId, postId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      'SELECT 1 FROM likes WHERE user_id = ? AND post_id = ? FOR UPDATE',
      [userId, postId]
    );

    let liked;
    if (existing.length > 0) {
      await conn.query('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
      liked = false;
    } else {
      await conn.query('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [userId, postId]);
      liked = true;
    }

    const [countRows] = await conn.query(
      'SELECT COUNT(*) AS c FROM likes WHERE post_id = ?',
      [postId]
    );

    await conn.commit();
    return { liked, likesCount: countRows[0].c };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { toggle };
