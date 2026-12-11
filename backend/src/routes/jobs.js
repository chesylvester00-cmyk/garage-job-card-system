const router = require('express').Router();
const c = require('../controllers/jobsController');
const { requireRole } = require('../middleware/auth');

const front = requireRole('admin', 'receptionist');

router.use(requireRole('admin', 'receptionist', 'mechanic'));

router.post('/', front, c.create);
router.get('/', c.list);
router.get('/:id', c.get);
router.post('/:id/technicians', front, c.assign);
router.patch('/:id/status', c.status);
router.patch('/:id/notes', c.notes);

module.exports = router;
