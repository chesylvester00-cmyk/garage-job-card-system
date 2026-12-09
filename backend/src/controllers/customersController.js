const service = require('../services/customersService');
const vehiclesService = require('../services/vehiclesService');

exports.create = (req, res) => res.status(201).json(service.createCustomer(req.body || {}));
exports.list = (req, res) => res.json(service.listCustomers(req.query.search));
exports.get = (req, res) => res.json(service.getCustomer(Number(req.params.id)));
exports.vehicles = (req, res) =>
  res.json(vehiclesService.listCustomerVehicles(Number(req.params.id)));
