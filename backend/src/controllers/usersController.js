const service = require('../services/authService');

exports.create = (req, res) => res.status(201).json(service.createUser(req.body || {}));
exports.list = (req, res) => res.json(service.listUsers());
