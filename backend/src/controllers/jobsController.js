const service = require('../services/jobsService');

exports.create = (req, res) => res.status(201).json(service.createJob(req.body || {}, req.user));
exports.list = (req, res) => res.json(service.listJobs(req.query, req.user));
exports.get = (req, res) => res.json(service.getJobFor(req.params.id, req.user));
exports.assign = (req, res) =>
  res.status(201).json(service.assignTechnician(req.params.id, req.body || {}));
exports.status = (req, res) =>
  res.json(service.changeStatus(req.params.id, req.body || {}, req.user));
exports.notes = (req, res) =>
  res.json(service.updateNotes(req.params.id, req.body || {}, req.user));
