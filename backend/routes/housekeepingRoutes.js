const express = require('express');
const router = express.Router();

const {
    getHousekeeping,
    setHousekeeping
} = require('../controllers/housekeepingController');

router.get('/', getHousekeeping);
router.patch('/:roomId', setHousekeeping);

module.exports = router;
