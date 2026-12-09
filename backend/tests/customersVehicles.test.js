process.env.DB_PATH = ':memory:';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const db = require('../src/config/db');
const app = require('../src/app');

beforeAll(() => {
  db.exec(fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8'));
});

beforeEach(() => {
  db.exec('DELETE FROM vehicles; DELETE FROM customers;');
});

async function addCustomer(body = { full_name: 'Jean Mbarga', phone: '670000000' }) {
  const res = await request(app).post('/api/customers').send(body);
  return res.body;
}

describe('Customers API (FR-03)', () => {
  test('creates a customer', async () => {
    const res = await request(app)
      .post('/api/customers')
      .send({ full_name: 'Jean Mbarga', phone: '670000000', email: 'jean@example.com' });
    expect(res.status).toBe(201);
    expect(res.body.full_name).toBe('Jean Mbarga');
  });

  test('rejects a missing name', async () => {
    const res = await request(app).post('/api/customers').send({ phone: '670000000' });
    expect(res.status).toBe(400);
  });

  test('phone boundary: 5 digits refused, 6 digits accepted', async () => {
    const short = await request(app)
      .post('/api/customers')
      .send({ full_name: 'Ada', phone: '12345' });
    const ok = await request(app)
      .post('/api/customers')
      .send({ full_name: 'Ada', phone: '123456' });
    expect(short.status).toBe(400);
    expect(ok.status).toBe(201);
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/customers')
      .send({ full_name: 'Ada', phone: '670000000', email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  test('returns 404 for an unknown customer', async () => {
    const res = await request(app).get('/api/customers/9999');
    expect(res.status).toBe(404);
  });

  test('searches customers by name', async () => {
    await addCustomer();
    const res = await request(app).get('/api/customers?search=mbar');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });
});

describe('Vehicles API (FR-04, FR-05)', () => {
  test('registers a vehicle with the registration in capitals', async () => {
    const customer = await addCustomer();
    const res = await request(app)
      .post('/api/vehicles')
      .send({ customer_id: customer.id, registration_number: 'lt 123 ab', brand: 'Toyota' });
    expect(res.status).toBe(201);
    expect(res.body.registration_number).toBe('LT 123 AB');
  });

  test('returns 404 when the customer does not exist', async () => {
    const res = await request(app)
      .post('/api/vehicles')
      .send({ customer_id: 9999, registration_number: 'XX 999 ZZ' });
    expect(res.status).toBe(404);
  });

  test('returns 409 for a duplicate registration', async () => {
    const customer = await addCustomer();
    const body = { customer_id: customer.id, registration_number: 'LT 123 AB' };
    await request(app).post('/api/vehicles').send(body);
    const res = await request(app).post('/api/vehicles').send(body);
    expect(res.status).toBe(409);
  });

  test('year boundary: 1949 refused, 1950 accepted', async () => {
    const customer = await addCustomer();
    const old = await request(app)
      .post('/api/vehicles')
      .send({ customer_id: customer.id, registration_number: 'AA 111 AA', year: 1949 });
    const ok = await request(app)
      .post('/api/vehicles')
      .send({ customer_id: customer.id, registration_number: 'BB 222 BB', year: 1950 });
    expect(old.status).toBe(400);
    expect(ok.status).toBe(201);
  });

  test('one customer can own several vehicles', async () => {
    const customer = await addCustomer();
    await request(app)
      .post('/api/vehicles')
      .send({ customer_id: customer.id, registration_number: 'AA 111 AA' });
    await request(app)
      .post('/api/vehicles')
      .send({ customer_id: customer.id, registration_number: 'BB 222 BB' });
    const res = await request(app).get(`/api/customers/${customer.id}/vehicles`);
    expect(res.body).toHaveLength(2);
  });
});
