const express = require('express');

const { requireAuth } = require('../middleware/auth');
const commentController = require('../controllers/commentController');

const router = express.Router();

router.delete('/:id', requireAuth, commentController.remove);

module.exports = router;
