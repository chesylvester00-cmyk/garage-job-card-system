const service = require('../services/meService');

exports.profile = (req, res) => res.json(service.profile(req.user));
exports.vehicles = (req, res) => res.json(service.myVehicles(req.user));
exports.jobs = (req, res) => res.json(service.myJobs(req.user));
exports.job = (req, res) => res.json(service.myJob(req.user, req.params.id));
