const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { site, cors: corsCfg, isProduction } = require('./config/env');
const { UPLOADS_ROOT } = require('./middleware/upload');
const { generalLimiter } = require('./middleware/rateLimit');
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

if (isProduction) {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

const corsOptions = isProduction
  ? {
      origin(origin, cb) {
        if (!origin) return cb(null, true);
        if (corsCfg.origins.includes(origin)) return cb(null, true);
        return cb(new Error(`Not allowed by CORS: ${origin}`));
      },
      credentials: true,
    }
  : { origin: true, credentials: true };

app.use(cors(corsOptions));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api', generalLimiter);

app.use(
  '/uploads',
  express.static(UPLOADS_ROOT, {
    fallthrough: false,
    maxAge: '7d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"
      );
    },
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
