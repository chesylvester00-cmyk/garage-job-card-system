const { DatabaseSync } = require('node:sqlite');
const path = require('path');
require('dotenv').config({ quiet: true });

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', '..', 'db', 'garage.db');

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');

module.exports = db;
