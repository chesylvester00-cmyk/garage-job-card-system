const db = require('../config/db');

function findById(id) {
  return db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
}

function findAll(search) {
  const like = `%${search}%`;
  return db
    .prepare('SELECT * FROM customers WHERE full_name LIKE ? OR phone LIKE ? ORDER BY full_name')
    .all(like, like);
}

function create({ full_name, phone, email }) {
  const result = db
    .prepare('INSERT INTO customers (full_name, phone, email) VALUES (?, ?, ?)')
    .run(full_name, phone, email);
  return findById(Number(result.lastInsertRowid));
}

module.exports = { findById, findAll, create };
