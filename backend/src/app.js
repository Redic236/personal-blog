const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { site } = require('./config/env');
const { UPLOADS_ROOT } = require('./middleware/upload');
const postModel = require('./models/postModel');
const { pool } = require('./config/db');
const { buildRss } = require('./utils/rss');

async function feedSignature(limit) {
  const [rows] = await pool.query(
    "SELECT updated_at FROM articles WHERE status = 'published' ORDER BY created_at DESC LIMIT ?",
    [limit]
  );
  let maxMs = 0;
  for (const r of rows) {
    const t = new Date(r.updated_at).getTime();
    if (t > maxMs) maxMs = t;
  }
  return {
    count: rows.length,
    lastModified: maxMs ? new Date(maxMs).toUTCString() : null,
    etag: `"rss-${maxMs.toString(16)}-${rows.length}"`,
    maxMs,
  };
}

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  '/uploads',
  express.static(UPLOADS_ROOT, {
    fallthrough: false,
    maxAge: '7d',
    immutable: true,
  })
);

app.get('/rss.xml', async (req, res, next) => {
  try {
    const sig = await feedSignature(site.feedLimit);

    res.setHeader('ETag', sig.etag);
    if (sig.lastModified) res.setHeader('Last-Modified', sig.lastModified);
    res.setHeader('Cache-Control', 'public, max-age=300');

    if (req.headers['if-none-match'] === sig.etag) {
      return res.status(304).end();
    }
    const ims = req.headers['if-modified-since'];
    if (ims && sig.maxMs > 0) {
      const since = new Date(ims).getTime();
      if (!Number.isNaN(since) && sig.maxMs <= since) {
        return res.status(304).end();
      }
    }

    const { items } = await postModel.list({
      page: 1,
      pageSize: site.feedLimit,
      full: true,
    });
    const feedUrl = `${req.protocol}://${req.get('host')}/rss.xml`;
    const xml = buildRss({ site, feedUrl, posts: items });
    res.type('application/rss+xml').send(xml);
  } catch (err) {
    next(err);
  }
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
