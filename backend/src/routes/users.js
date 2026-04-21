const express = require('express');

const { requireAuth } = require('../middleware/auth');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/me', requireAuth, userController.getMe);
router.put('/me', requireAuth, userController.updateMe);

module.exports = router;
