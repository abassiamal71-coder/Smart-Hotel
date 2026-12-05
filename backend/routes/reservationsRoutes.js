const express = require('express');
const router = express.Router();

const {
    getReservations,
    checkAvailability,
    createReservation,
    setReservationStatus
} = require('../controllers/reservationsController');

router.get('/availability', checkAvailability);
router.get('/', getReservations);
router.post('/', createReservation);
router.patch('/:id/status', setReservationStatus);

module.exports = router;
