const db = require('../config/db');

function findById(id) {
  return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
}

function findByRegistration(registration) {
  return db.prepare('SELECT * FROM vehicles WHERE registration_number = ?').get(registration);
}

function findByCustomer(customerId) {
  return db
    .prepare('SELECT * FROM vehicles WHERE customer_id = ? ORDER BY registration_number')
    .all(customerId);
}

function search(registration) {
  return db
    .prepare('SELECT * FROM vehicles WHERE registration_number LIKE ? ORDER BY registration_number')
    .all(`%${registration}%`);
}

function create(v) {
  const result = db
    .prepare(
      `INSERT INTO vehicles
        (customer_id, registration_number, chassis_number, engine_number, brand, model, year)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      v.customer_id,
      v.registration_number,
      v.chassis_number,
      v.engine_number,
      v.brand,
      v.model,
      v.year,
    );
  return findById(Number(result.lastInsertRowid));
}

module.exports = { findById, findByRegistration, findByCustomer, search, create };
