const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const users = require('../repositories/usersRepository');
const customers = require('../repositories/customersRepository');
const httpError = require('../middleware/httpError');

const STAFF_ROLES = ['admin', 'receptionist', 'mechanic'];
const ROLES = [...STAFF_ROLES, 'customer'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

function publicUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    customer_id: user.customer_id,
    created_at: user.created_at,
  };
}

function resolveCustomerId(role, input) {
  const given =
    input.customer_id !== undefined && input.customer_id !== null && input.customer_id !== '';

  if (role !== 'customer') {
    if (given) throw httpError(400, 'customer_id is only for customer accounts');
    return null;
  }

  const customer_id = Number(input.customer_id);
  if (!given || !Number.isInteger(customer_id) || customer_id < 1) {
    throw httpError(400, 'customer_id is required for a customer account');
  }
  if (!customers.findById(customer_id)) throw httpError(404, 'Customer not found');
  if (users.findByCustomerId(customer_id)) {
    throw httpError(409, 'This customer already has an account');
  }
  return customer_id;
}

function createUser(input) {
  const full_name = clean(input.full_name);
  const email = clean(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const role = clean(input.role);

  if (full_name.length < 2) throw httpError(400, 'full_name is required (at least 2 characters)');
  if (!EMAIL.test(email)) throw httpError(400, 'email is not valid');
  if (password.length < 8) throw httpError(400, 'password must have at least 8 characters');
  if (!ROLES.includes(role)) throw httpError(400, `role must be one of: ${ROLES.join(', ')}`);

  const customer_id = resolveCustomerId(role, input);
  if (users.findByEmail(email)) throw httpError(409, 'A user with this email already exists');

  const user = users.create({
    full_name,
    email,
    password_hash: hashPassword(password),
    role,
    customer_id,
  });
  return publicUser(user);
}

function login(input) {
  const email = clean(input.email).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const user = email ? users.findByEmail(email) : undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    throw httpError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role, customer_id: user.customer_id },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );
  return { token, user: publicUser(user) };
}

function listUsers() {
  return users.findAll();
}

module.exports = { createUser, login, listUsers, ROLES, STAFF_ROLES };
