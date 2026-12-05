const express = require('express');
const router = express.Router();

const {
    getRooms,
    saveRoom,
    deleteRoom
} = require('../controllers/roomsController');

router.get('/', getRooms);
router.post('/', saveRoom);
router.delete('/:id', deleteRoom);

module.exports = router;
