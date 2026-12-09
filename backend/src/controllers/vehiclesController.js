const service = require('../services/vehiclesService');

exports.create = (req, res) => res.status(201).json(service.createVehicle(req.body || {}));
exports.list = (req, res) => res.json(service.listVehicles(req.query.registration));
