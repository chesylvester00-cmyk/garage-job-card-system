const router = require('express').Router();
const c = require('../controllers/customersController');

router.post('/', c.create);
router.get('/', c.list);
router.get('/:id', c.get);
router.get('/:id/vehicles', c.vehicles);

module.exports = router;
