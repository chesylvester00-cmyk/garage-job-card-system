const customers = require('../repositories/customersRepository');
const vehicles = require('../repositories/vehiclesRepository');
const jobsRepo = require('../repositories/jobsRepository');
const httpError = require('../middleware/httpError');

function requireCustomerId(user) {
  if (!user.customer_id) throw httpError(403, 'This account is not linked to a customer');
  return user.customer_id;
}

function customerView(job) {
  return {
    id: job.id,
    job_number: job.job_number,
    status: job.status,
    registration_number: job.registration_number,
    brand: job.brand,
    model: job.model,
    mileage: job.mileage,
    fuel_level: job.fuel_level,
    complaint: job.complaint,
    findings: job.findings,
    notes: job.notes,
    recommendations: job.recommendations,
    created_at: job.created_at,
    completed_at: job.completed_at,
  };
}

function profile(user) {
  return customers.findById(requireCustomerId(user));
}

function myVehicles(user) {
  return vehicles.findByCustomer(requireCustomerId(user));
}

function myJobs(user) {
  return jobsRepo.list({ customer_id: requireCustomerId(user) }).map(customerView);
}

function myJob(user, id) {
  const customerId = requireCustomerId(user);
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) throw httpError(400, 'id must be a positive whole number');
  const job = jobsRepo.findById(n);
  if (!job || job.customer_id !== customerId) throw httpError(404, 'Job card not found');
  return customerView(job);
}

module.exports = { profile, myVehicles, myJobs, myJob };
