const { as, ids, customerIds, makeCustomerUser } = require('./helpers');

const receptionist = as('receptionist');
let jobA;
let jobB;

beforeAll(async () => {
  makeCustomerUser('customerA', 'Alice Nkeng', '670000001');
  makeCustomerUser('customerB', 'Bob Tabi', '670000002');

  const vehicleA = await receptionist.post('/api/vehicles', {
    customer_id: customerIds.customerA,
    registration_number: 'AA 111 AA',
  });
  const vehicleB = await receptionist.post('/api/vehicles', {
    customer_id: customerIds.customerB,
    registration_number: 'BB 222 BB',
  });
  jobA = (
    await receptionist.post('/api/jobs', {
      vehicle_id: vehicleA.body.id,
      complaint: 'Engine noise',
    })
  ).body;
  jobB = (
    await receptionist.post('/api/jobs', {
      vehicle_id: vehicleB.body.id,
      complaint: 'Flat battery',
    })
  ).body;

  await receptionist.post(`/api/jobs/${jobA.id}/technicians`, { user_id: ids.mechanic });
  await as('mechanic').patch(`/api/jobs/${jobA.id}/notes`, {
    findings: 'Loose belt',
    notes: 'Belt tightened',
    recommendations: 'Check again in 3 months',
  });
});

describe('Customer portal (FR-02, FR-041)', () => {
  test('a customer sees their own profile', async () => {
    const res = await as('customerA').get('/api/me');
    expect(res.status).toBe(200);
    expect(res.body.full_name).toBe('Alice Nkeng');
  });

  test('a customer sees only their own vehicles', async () => {
    const res = await as('customerA').get('/api/me/vehicles');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].registration_number).toBe('AA 111 AA');
  });

  test('a customer sees only their own job cards', async () => {
    const res = await as('customerA').get('/api/me/jobs');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].job_number).toBe(jobA.job_number);
  });

  test('a customer sees the diagnosis and repair notes', async () => {
    const res = await as('customerA').get(`/api/me/jobs/${jobA.id}`);
    expect(res.status).toBe(200);
    expect(res.body.findings).toBe('Loose belt');
    expect(res.body.recommendations).toBe('Check again in 3 months');
  });

  test('a customer does not see internal fields', async () => {
    const res = await as('customerA').get(`/api/me/jobs/${jobA.id}`);
    expect(res.body.created_by).toBeUndefined();
    expect(res.body.customer_phone).toBeUndefined();
  });

  test("a customer cannot open another customer's job card", async () => {
    const res = await as('customerA').get(`/api/me/jobs/${jobB.id}`);
    expect(res.status).toBe(404);
  });

  test('a customer cannot use the staff endpoints', async () => {
    const customers = await as('customerA').get('/api/customers');
    const jobs = await as('customerA').get('/api/jobs');
    const create = await as('customerA').post('/api/jobs', { vehicle_id: 1, complaint: 'Noise' });
    const users = await as('customerA').get('/api/users');
    expect(customers.status).toBe(403);
    expect(jobs.status).toBe(403);
    expect(create.status).toBe(403);
    expect(users.status).toBe(403);
  });

  test('staff cannot use the customer portal', async () => {
    const res = await receptionist.get('/api/me');
    expect(res.status).toBe(403);
  });
});
