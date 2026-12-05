const express = require('express');
const router = express.Router();

const {
    getServices,
    requestService,
    setService
} = require('../controllers/servicesController');

router.get('/', getServices);
router.post('/', requestService);
router.patch('/:id/status', setService);

module.exports = router;
