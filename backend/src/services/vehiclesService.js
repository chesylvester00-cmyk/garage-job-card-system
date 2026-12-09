const vehicles = require('../repositories/vehiclesRepository');
const customers = require('../repositories/customersRepository');
const httpError = require('../middleware/httpError');

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function parseYear(value) {
  if (value === undefined || value === null || value === '') return null;
  const year = Number(value);
  const maxYear = new Date().getFullYear() + 1;
  if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
    throw httpError(400, `year must be a whole number between 1950 and ${maxYear}`);
  }
  return year;
}

function createVehicle(input) {
  const customer_id = Number(input.customer_id);
  const registration_number = clean(input.registration_number).toUpperCase();

  if (!Number.isInteger(customer_id) || customer_id < 1)
    throw httpError(400, 'customer_id is required');
  if (registration_number.length < 3)
    throw httpError(400, 'registration_number is required (at least 3 characters)');

  const year = parseYear(input.year);

  if (!customers.findById(customer_id)) throw httpError(404, 'Customer not found');
  if (vehicles.findByRegistration(registration_number)) {
    throw httpError(409, 'A vehicle with this registration number already exists');
  }

  return vehicles.create({
    customer_id,
    registration_number,
    chassis_number: clean(input.chassis_number) || null,
    engine_number: clean(input.engine_number) || null,
    brand: clean(input.brand) || null,
    model: clean(input.model) || null,
    year,
  });
}

function listVehicles(registration) {
  return vehicles.search(clean(registration).toUpperCase());
}

function listCustomerVehicles(customerId) {
  if (!customers.findById(customerId)) throw httpError(404, 'Customer not found');
  return vehicles.findByCustomer(customerId);
}

module.exports = { createVehicle, listVehicles, listCustomerVehicles };
