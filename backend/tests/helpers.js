process.env.DB_PATH = ':memory:';
process.env.JWT_SECRET = 'test-secret';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');
const authService = require('../src/services/authService');

db.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));

const PASSWORD = 'Password123';
const tokens = {};

for (const role of ['admin', 'advisor', 'technician']) {
  const email = `${role}@test.com`;
  authService.createUser({ full_name: `Test ${role}`, email, password: PASSWORD, role });
  tokens[role] = authService.login({ email, password: PASSWORD }).token;
}

function as(role) {
  const auth = `Bearer ${tokens[role]}`;
  return {
    get: (url) => request(app).get(url).set('Authorization', auth),
    post: (url, body) => request(app).post(url).set('Authorization', auth).send(body),
  };
}

module.exports = { app, db, request, as, PASSWORD };
