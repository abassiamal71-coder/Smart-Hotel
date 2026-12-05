const express = require('express');
const router = express.Router();

const {
    checkState,
    checkIn,
    checkOut
} = require('../controllers/checkInController');

router.get('/:id', checkState);
router.post('/:id/check-in', checkIn);
router.post('/:id/check-out', checkOut);

module.exports = router;
