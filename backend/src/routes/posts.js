const express = require('express');

const { requireAuth } = require('../middleware/auth');
const { optionalAuth } = require('../middleware/optionalAuth');
const postController = require('../controllers/postController');
const commentController = require('../controllers/commentController');

const router = express.Router();

router.get('/archive', postController.archive);
router.get('/mine', requireAuth, postController.listMine);
router.get('/', optionalAuth, postController.list);
router.get('/:id', optionalAuth, postController.detail);
router.post('/', requireAuth, postController.create);
router.put('/:id', requireAuth, postController.update);
router.delete('/:id', requireAuth, postController.remove);
router.post('/:id/like', requireAuth, postController.toggleLike);
router.post('/:id/view', postController.recordView);
router.get('/:id/comments', commentController.listByPost);
router.post('/:id/comments', requireAuth, commentController.createForPost);

module.exports = router;
