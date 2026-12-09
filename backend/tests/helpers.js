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
const ids = {};

const USERS = [
  ['admin', 'admin'],
  ['advisor', 'advisor'],
  ['technician', 'technician'],
  ['technician2', 'technician'],
];

for (const [key, role] of USERS) {
  const email = `${key}@test.com`;
  const user = authService.createUser({
    full_name: `Test ${key}`,
    email,
    password: PASSWORD,
    role,
  });
  ids[key] = user.id;
  tokens[key] = authService.login({ email, password: PASSWORD }).token;
}

function as(key) {
  const auth = `Bearer ${tokens[key]}`;
  return {
    get: (url) => request(app).get(url).set('Authorization', auth),
    post: (url, body) => request(app).post(url).set('Authorization', auth).send(body),
    patch: (url, body) => request(app).patch(url).set('Authorization', auth).send(body),
  };
}

module.exports = { app, db, request, as, ids, PASSWORD };
