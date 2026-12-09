const service = require('../services/authService');

exports.login = (req, res) => res.json(service.login(req.body || {}));
