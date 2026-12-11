const { as, ids, db } = require('./helpers');

const receptionist = as('receptionist');

beforeEach(() => {
  db.exec(
    'DELETE FROM job_technicians; DELETE FROM job_cards; DELETE FROM vehicles; DELETE FROM customers;',
  );
});

async function makeJob(plate) {
  const customer = await receptionist.post('/api/customers', {
    full_name: 'Jean Mbarga',
    phone: '670000000',
  });
  const vehicle = await receptionist.post('/api/vehicles', {
    customer_id: customer.body.id,
    registration_number: plate,
  });
  const job = await receptionist.post('/api/jobs', {
    vehicle_id: vehicle.body.id,
    complaint: 'Brake noise',
  });
  return job.body;
}

describe('Mechanic access (FR-040)', () => {
  test('a mechanic sees only the job cards assigned to them', async () => {
    const jobA = await makeJob('AA 111 AA');
    await makeJob('BB 222 BB');
    await receptionist.post(`/api/jobs/${jobA.id}/technicians`, { user_id: ids.mechanic });

    const mine = await as('mechanic').get('/api/jobs');
    const all = await receptionist.get('/api/jobs');

    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].job_number).toBe(jobA.job_number);
    expect(all.body).toHaveLength(2);
  });

  test('a mechanic with no assignments sees an empty list', async () => {
    await makeJob('AA 111 AA');
    const res = await as('mechanic2').get('/api/jobs');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  test('a mechanic cannot open a job card that is not assigned to them', async () => {
    const job = await makeJob('AA 111 AA');
    const res = await as('mechanic').get(`/api/jobs/${job.id}`);
    expect(res.status).toBe(403);
  });

  test('a mechanic opens an assigned job card and sees the customer phone', async () => {
    const job = await makeJob('AA 111 AA');
    await receptionist.post(`/api/jobs/${job.id}/technicians`, { user_id: ids.mechanic });
    const res = await as('mechanic').get(`/api/jobs/${job.id}`);
    expect(res.status).toBe(200);
    expect(res.body.customer_phone).toBe('670000000');
  });
});
