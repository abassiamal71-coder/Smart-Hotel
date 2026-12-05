const express = require('express');
const router = express.Router();

const {
    getNotifications,
    markRead,
    markAll
} = require('../controllers/notificationsController');

router.get('/:userId', getNotifications);
router.patch('/:userId/:id/read', markRead);
router.patch('/:userId/read-all', markAll);

module.exports = router;
