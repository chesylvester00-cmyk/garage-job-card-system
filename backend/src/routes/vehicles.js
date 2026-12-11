const router = require('express').Router();
const c = require('../controllers/vehiclesController');
const { requireRole } = require('../middleware/auth');

router.use(requireRole('admin', 'receptionist'));

router.post('/', c.create);
router.get('/', c.list);

module.exports = router;
