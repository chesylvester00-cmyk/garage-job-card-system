const router = require('express').Router();
const c = require('../controllers/jobsController');
const { requireRole } = require('../middleware/auth');

router.post('/', requireRole('admin', 'advisor'), c.create);
router.get('/', c.list);
router.get('/:id', c.get);
router.post('/:id/technicians', requireRole('admin', 'advisor'), c.assign);
router.patch('/:id/status', c.status);
router.patch('/:id/notes', c.notes);

module.exports = router;
