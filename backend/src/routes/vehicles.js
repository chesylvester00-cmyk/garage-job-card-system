const router = require('express').Router();
const c = require('../controllers/vehiclesController');

router.post('/', c.create);
router.get('/', c.list);

module.exports = router;
