const router = require('express').Router();
const c = require('../controllers/vehiclesController');
const { requireRole } = require('../middleware/auth');

router.post('/', requireRole('admin', 'advisor'), c.create);
router.get('/', c.list);

module.exports = router;
