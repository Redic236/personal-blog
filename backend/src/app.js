const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { site } = require('./config/env');
const { UPLOADS_ROOT } = require('./middleware/upload');
const postModel = require('./models/postModel');
const { buildRss } = require('./utils/rss');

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
