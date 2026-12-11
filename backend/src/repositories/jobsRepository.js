const db = require('../config/db');

const BASE_SELECT = `
  SELECT j.*, v.registration_number, v.brand, v.model, v.customer_id,
         c.full_name AS customer_name, c.phone AS customer_phone
  FROM job_cards j
  JOIN vehicles v ON v.id = j.vehicle_id
  JOIN customers c ON c.id = v.customer_id`;

function findById(id) {
  return db.prepare(`${BASE_SELECT} WHERE j.id = ?`).get(id);
}

function list({ status, vehicle_id, customer_id, job_number, registration, assigned_to }) {
  const where = [];
  const params = [];
  if (status) {
    where.push('j.status = ?');
    params.push(status);
  }
  if (vehicle_id) {
    where.push('j.vehicle_id = ?');
    params.push(vehicle_id);
  }
  if (customer_id) {
    where.push('v.customer_id = ?');
    params.push(customer_id);
  }
  if (job_number) {
    where.push('j.job_number LIKE ?');
    params.push(`%${job_number}%`);
  }
  if (registration) {
    where.push('v.registration_number LIKE ?');
    params.push(`%${registration}%`);
  }
  if (assigned_to) {
    where.push('j.id IN (SELECT job_card_id FROM job_technicians WHERE user_id = ?)');
    params.push(assigned_to);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return db.prepare(`${BASE_SELECT} ${clause} ORDER BY j.id DESC`).all(...params);
}

function lastSequence(prefix) {
  const row = db
    .prepare(
      'SELECT MAX(CAST(SUBSTR(job_number, ?) AS INTEGER)) AS n FROM job_cards WHERE job_number LIKE ?',
    )
    .get(prefix.length + 1, `${prefix}%`);
  return row.n || 0;
}

function create({ job_number, vehicle_id, created_by, mileage, fuel_level, complaint }) {
  const result = db
    .prepare(
      `INSERT INTO job_cards (job_number, vehicle_id, created_by, mileage, fuel_level, complaint)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(job_number, vehicle_id, created_by, mileage, fuel_level, complaint);
  return Number(result.lastInsertRowid);
}

function updateStatus(id, status, completedAt) {
  db.prepare('UPDATE job_cards SET status = ?, completed_at = ? WHERE id = ?').run(
    status,
    completedAt,
    id,
  );
}

function updateNotes(id, { findings, notes, recommendations }) {
  db.prepare('UPDATE job_cards SET findings = ?, notes = ?, recommendations = ? WHERE id = ?').run(
    findings,
    notes,
    recommendations,
    id,
  );
}

function listTechnicians(jobId) {
  return db
    .prepare(
      `SELECT u.id, u.full_name, u.email
       FROM job_technicians jt JOIN users u ON u.id = jt.user_id
       WHERE jt.job_card_id = ? ORDER BY u.full_name`,
    )
    .all(jobId);
}

function isAssigned(jobId, userId) {
  return Boolean(
    db
      .prepare('SELECT 1 AS found FROM job_technicians WHERE job_card_id = ? AND user_id = ?')
      .get(jobId, userId),
  );
}

function addTechnician(jobId, userId) {
  db.prepare('INSERT INTO job_technicians (job_card_id, user_id) VALUES (?, ?)').run(jobId, userId);
}

module.exports = {
  findById,
  list,
  lastSequence,
  create,
  updateStatus,
  updateNotes,
  listTechnicians,
  isAssigned,
  addTechnician,
};
