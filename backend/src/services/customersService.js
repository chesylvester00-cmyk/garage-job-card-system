const customers = require('../repositories/customersRepository');
const httpError = require('../middleware/httpError');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+ ]{6,20}$/;

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function createCustomer(input) {
  const full_name = clean(input.full_name);
  const phone = clean(input.phone);
  const email = clean(input.email) || null;

  if (full_name.length < 2) throw httpError(400, 'full_name is required (at least 2 characters)');
  if (!PHONE.test(phone)) throw httpError(400, 'phone is required (6 to 20 digits)');
  if (email && !EMAIL.test(email)) throw httpError(400, 'email is not valid');

  return customers.create({ full_name, phone, email });
}

function listCustomers(search) {
  return customers.findAll(clean(search));
}

function getCustomer(id) {
  const customer = customers.findById(id);
  if (!customer) throw httpError(404, 'Customer not found');
  return customer;
}

module.exports = { createCustomer, listCustomers, getCustomer };
