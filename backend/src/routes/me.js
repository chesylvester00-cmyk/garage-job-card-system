const router = require('express').Router();
const c = require('../controllers/meController');
const { requireRole } = require('../middleware/auth');

router.use(requireRole('customer'));

router.get('/', c.profile);
router.get('/vehicles', c.vehicles);
router.get('/jobs', c.jobs);
router.get('/jobs/:id', c.job);

module.exports = router;
