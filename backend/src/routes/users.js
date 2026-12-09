const router = require('express').Router();
const c = require('../controllers/usersController');
const { requireRole } = require('../middleware/auth');

router.post('/', requireRole('admin'), c.create);
router.get('/', requireRole('admin'), c.list);

module.exports = router;
