const express = require('express');
const router = express.Router();

const {
    getEnergy,
    setEnergyStatus,
    guestLeaves
} = require('../controllers/energyController');

router.get('/', getEnergy);
router.patch('/:roomId/status', setEnergyStatus);
router.post('/:roomId/guest-leaves', guestLeaves);

module.exports = router;
