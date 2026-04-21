const express = require('express');

const authRoutes = require('./auth');
const postRoutes = require('./posts');
const commentRoutes = require('./comments');
const uploadRoutes = require('./uploads');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime() }, error: null });
});

router.use('/auth', authRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);
router.use('/uploads', uploadRoutes);

module.exports = router;
