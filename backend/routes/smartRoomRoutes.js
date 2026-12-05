const express = require('express');
const router = express.Router();

const {
    getSmartRoom,
    updateSmartRoom
} = require('../controllers/smartRoomController');

router.get('/:userId', getSmartRoom);
router.put('/:userId', updateSmartRoom);

module.exports = router;
