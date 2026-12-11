const db = require('../config/db');

const PUBLIC_COLUMNS = 'id, full_name, email, role, customer_id, created_at';

function findById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

function findByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function findByCustomerId(customerId) {
  return db.prepare('SELECT * FROM users WHERE customer_id = ?').get(customerId);
}

function findAll() {
  return db.prepare(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY full_name`).all();
}

function create({ full_name, email, password_hash, role, customer_id }) {
  const result = db
    .prepare(
      'INSERT INTO users (full_name, email, password_hash, role, customer_id) VALUES (?, ?, ?, ?, ?)',
    )
    .run(full_name, email, password_hash, role, customer_id);
  return findById(Number(result.lastInsertRowid));
}

module.exports = { findById, findByEmail, findByCustomerId, findAll, create };
