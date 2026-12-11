const repo = require('../repositories/jobsRepository');
const vehicles = require('../repositories/vehiclesRepository');
const users = require('../repositories/usersRepository');
const httpError = require('../middleware/httpError');

const FUEL_LEVELS = ['empty', 'quarter', 'half', 'three_quarters', 'full'];

const TRANSITIONS = {
  pending: ['diagnosing'],
  diagnosing: ['waiting_for_approval'],
  waiting_for_approval: ['in_progress', 'diagnosing'],
  in_progress: ['waiting_for_parts', 'quality_check'],
  waiting_for_parts: ['in_progress'],
  quality_check: ['completed', 'in_progress'],
  completed: [],
};
const STATUSES = Object.keys(TRANSITIONS);

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseId(value, name = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) {
    throw httpError(400, `${name} must be a positive whole number`);
  }
  return n;
}

function parseMileage(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 2000000) {
    throw httpError(400, 'mileage must be a whole number between 0 and 2000000');
  }
  return n;
}

function parseFuel(value) {
  if (value === undefined || value === null || value === '') return null;
  if (!FUEL_LEVELS.includes(value)) {
    throw httpError(400, `fuel_level must be one of: ${FUEL_LEVELS.join(', ')}`);
  }
  return value;
}

function nextJobNumber(now) {
  const prefix = `JC-${now.getFullYear()}-`;
  return `${prefix}${String(repo.lastSequence(prefix) + 1).padStart(4, '0')}`;
}

function timestamp(now) {
  return now.toISOString().replace('T', ' ').slice(0, 19);
}

function getJob(id) {
  const job = repo.findById(parseId(id));
  if (!job) throw httpError(404, 'Job card not found');
  return { ...job, technicians: repo.listTechnicians(job.id) };
}

function requireAssignment(job, actor) {
  if (actor.role === 'mechanic' && !repo.isAssigned(job.id, actor.id)) {
    throw httpError(403, 'You are not assigned to this job card');
  }
}

function getJobFor(id, actor) {
  const job = getJob(id);
  requireAssignment(job, actor);
  return job;
}

function createJob(input, user, now = new Date()) {
  const vehicle_id = parseId(input.vehicle_id, 'vehicle_id');
  const complaint = clean(input.complaint);
  if (complaint.length < 3) throw httpError(400, 'complaint is required (at least 3 characters)');
  if (complaint.length > 1000)
    throw httpError(400, 'complaint is too long (1000 characters maximum)');
  const mileage = parseMileage(input.mileage);
  const fuel_level = parseFuel(input.fuel_level);

  if (!vehicles.findById(vehicle_id)) throw httpError(404, 'Vehicle not found');

  const id = repo.create({
    job_number: nextJobNumber(now),
    vehicle_id,
    created_by: user.id,
    mileage,
    fuel_level,
    complaint,
  });
  return getJob(id);
}

function listJobs(query, actor) {
  const filters = {};
  if (query.status) {
    if (!STATUSES.includes(query.status)) {
      throw httpError(400, `status must be one of: ${STATUSES.join(', ')}`);
    }
    filters.status = query.status;
  }
  if (query.vehicle_id) filters.vehicle_id = parseId(query.vehicle_id, 'vehicle_id');
  if (query.customer_id) filters.customer_id = parseId(query.customer_id, 'customer_id');
  if (query.job_number) filters.job_number = clean(query.job_number).toUpperCase();
  if (query.registration) filters.registration = clean(query.registration).toUpperCase();
  if (actor && actor.role === 'mechanic') filters.assigned_to = actor.id;
  return repo.list(filters);
}

function assignTechnician(jobId, input) {
  const job = getJob(jobId);
  if (job.status === 'completed') throw httpError(409, 'This job card is completed');
  const userId = parseId(input.user_id, 'user_id');
  const user = users.findById(userId);
  if (!user) throw httpError(404, 'User not found');
  if (user.role !== 'mechanic') throw httpError(400, 'The user is not a mechanic');
  if (repo.isAssigned(job.id, userId)) {
    throw httpError(409, 'This mechanic is already assigned to the job card');
  }
  repo.addTechnician(job.id, userId);
  return getJob(job.id);
}

function changeStatus(jobId, input, actor, now = new Date()) {
  const job = getJob(jobId);
  const status = clean(input.status);
  if (!STATUSES.includes(status)) {
    throw httpError(400, `status must be one of: ${STATUSES.join(', ')}`);
  }
  requireAssignment(job, actor);
  if (!TRANSITIONS[job.status].includes(status)) {
    throw httpError(409, `Cannot change status from ${job.status} to ${status}`);
  }
  repo.updateStatus(job.id, status, status === 'completed' ? timestamp(now) : null);
  return getJob(job.id);
}

function updateNotes(jobId, input, actor) {
  const job = getJob(jobId);
  requireAssignment(job, actor);
  if (job.status === 'completed') throw httpError(409, 'This job card is completed');

  const fields = {};
  for (const name of ['findings', 'notes', 'recommendations']) {
    if (input[name] !== undefined) {
      const text = clean(input[name]);
      if (text.length > 2000) throw httpError(400, `${name} is too long (2000 characters maximum)`);
      fields[name] = text || null;
    }
  }
  if (Object.keys(fields).length === 0) {
    throw httpError(400, 'Provide findings, notes or recommendations');
  }

  repo.updateNotes(job.id, {
    findings: 'findings' in fields ? fields.findings : job.findings,
    notes: 'notes' in fields ? fields.notes : job.notes,
    recommendations: 'recommendations' in fields ? fields.recommendations : job.recommendations,
  });
  return getJob(job.id);
}

module.exports = {
  createJob,
  listJobs,
  getJob,
  getJobFor,
  assignTechnician,
  changeStatus,
  updateNotes,
  TRANSITIONS,
};
