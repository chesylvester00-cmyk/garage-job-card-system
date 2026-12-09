const db = require('../config/db');

function findById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

function findByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function findAll() {
  return db
    .prepare('SELECT id, full_name, email, role, created_at FROM users ORDER BY full_name')
    .all();
}

function create({ full_name, email, password_hash, role }) {
  const result = db
    .prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(full_name, email, password_hash, role);
  return findById(Number(result.lastInsertRowid));
}

module.exports = { findById, findByEmail, findAll, create };
