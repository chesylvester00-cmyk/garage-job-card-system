const { as, ids, db } = require('./helpers');

const receptionist = as('receptionist');
const year = new Date().getFullYear();

const WALK = [
  'diagnosing',
  'waiting_for_approval',
  'in_progress',
  'waiting_for_parts',
  'in_progress',
  'quality_check',
  'completed',
];

beforeEach(() => {
  db.exec(
    'DELETE FROM job_technicians; DELETE FROM job_cards; DELETE FROM vehicles; DELETE FROM customers;',
  );
});

async function makeVehicle(registration = 'LT 123 AB') {
  const customer = await receptionist.post('/api/customers', {
    full_name: 'Jean Mbarga',
    phone: '670000000',
  });
  const vehicle = await receptionist.post('/api/vehicles', {
    customer_id: customer.body.id,
    registration_number: registration,
  });
  return vehicle.body;
}

async function makeJob(vehicleId, extra = {}) {
  const vehicle_id = vehicleId || (await makeVehicle()).id;
  const res = await receptionist.post('/api/jobs', {
    vehicle_id,
    complaint: 'Brake noise when stopping',
    ...extra,
  });
  return res.body;
}

async function walkToCompleted(jobId) {
  let last;
  for (const status of WALK) {
    last = await receptionist.patch(`/api/jobs/${jobId}/status`, { status });
    expect(last.status).toBe(200);
  }
  return last;
}

describe('Job cards: creation (FR-06, FR-07)', () => {
  test('creates a job card with an automatic number', async () => {
    const vehicle = await makeVehicle();
    const res = await receptionist.post('/api/jobs', {
      vehicle_id: vehicle.id,
      mileage: 85200,
      fuel_level: 'half',
      complaint: 'Brake noise when stopping',
    });
    expect(res.status).toBe(201);
    expect(res.body.job_number).toBe(`JC-${year}-0001`);
    expect(res.body.status).toBe('pending');
    expect(res.body.created_by).toBe(ids.receptionist);
    expect(res.body.registration_number).toBe('LT 123 AB');
  });

  test('job numbers increase one by one', async () => {
    const vehicle = await makeVehicle();
    const first = await makeJob(vehicle.id);
    const second = await makeJob(vehicle.id);
    expect(first.job_number).toBe(`JC-${year}-0001`);
    expect(second.job_number).toBe(`JC-${year}-0002`);
  });

  test('requires a complaint', async () => {
    const vehicle = await makeVehicle();
    const res = await receptionist.post('/api/jobs', { vehicle_id: vehicle.id });
    expect(res.status).toBe(400);
  });

  test('returns 404 for an unknown vehicle', async () => {
    const res = await receptionist.post('/api/jobs', { vehicle_id: 9999, complaint: 'Noise' });
    expect(res.status).toBe(404);
  });

  test('mileage boundary: -1 refused, 0 accepted', async () => {
    const vehicle = await makeVehicle();
    const bad = await receptionist.post('/api/jobs', {
      vehicle_id: vehicle.id,
      mileage: -1,
      complaint: 'Noise',
    });
    const ok = await receptionist.post('/api/jobs', {
      vehicle_id: vehicle.id,
      mileage: 0,
      complaint: 'Noise',
    });
    expect(bad.status).toBe(400);
    expect(ok.status).toBe(201);
  });

  test('refuses an invalid fuel level', async () => {
    const vehicle = await makeVehicle();
    const res = await receptionist.post('/api/jobs', {
      vehicle_id: vehicle.id,
      fuel_level: 'overflowing',
      complaint: 'Noise',
    });
    expect(res.status).toBe(400);
  });

  test('a mechanic cannot create a job card', async () => {
    const vehicle = await makeVehicle();
    const res = await as('mechanic').post('/api/jobs', {
      vehicle_id: vehicle.id,
      complaint: 'Noise',
    });
    expect(res.status).toBe(403);
  });
});

describe('Job cards: technicians (FR-08)', () => {
  test('assigns several technicians to one job card', async () => {
    const job = await makeJob();
    const a = await receptionist.post(`/api/jobs/${job.id}/technicians`, { user_id: ids.mechanic });
    const b = await receptionist.post(`/api/jobs/${job.id}/technicians`, {
      user_id: ids.mechanic2,
    });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);
    const res = await receptionist.get(`/api/jobs/${job.id}`);
    expect(res.body.technicians).toHaveLength(2);
  });

  test('refuses a user who is not a mechanic', async () => {
    const job = await makeJob();
    const res = await receptionist.post(`/api/jobs/${job.id}/technicians`, {
      user_id: ids.receptionist,
    });
    expect(res.status).toBe(400);
  });

  test('refuses to assign the same mechanic twice', async () => {
    const job = await makeJob();
    await receptionist.post(`/api/jobs/${job.id}/technicians`, { user_id: ids.mechanic });
    const res = await receptionist.post(`/api/jobs/${job.id}/technicians`, {
      user_id: ids.mechanic,
    });
    expect(res.status).toBe(409);
  });
});

describe('Job cards: status workflow (FR-09)', () => {
  test('refuses to skip a step', async () => {
    const job = await makeJob();
    const skip = await receptionist.patch(`/api/jobs/${job.id}/status`, { status: 'completed' });
    const ok = await receptionist.patch(`/api/jobs/${job.id}/status`, { status: 'diagnosing' });
    expect(skip.status).toBe(409);
    expect(ok.status).toBe(200);
  });

  test('walks through all seven statuses and then locks the job', async () => {
    const job = await makeJob();
    const last = await walkToCompleted(job.id);
    expect(last.body.status).toBe('completed');
    expect(last.body.completed_at).toBeTruthy();
    const again = await receptionist.patch(`/api/jobs/${job.id}/status`, { status: 'in_progress' });
    expect(again.status).toBe(409);
  });

  test('a mechanic who is not assigned cannot change the status', async () => {
    const job = await makeJob();
    const res = await as('mechanic').patch(`/api/jobs/${job.id}/status`, {
      status: 'diagnosing',
    });
    expect(res.status).toBe(403);
  });

  test('an assigned mechanic can change the status', async () => {
    const job = await makeJob();
    await receptionist.post(`/api/jobs/${job.id}/technicians`, { user_id: ids.mechanic2 });
    const res = await as('mechanic2').patch(`/api/jobs/${job.id}/status`, {
      status: 'diagnosing',
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('diagnosing');
  });

  test('refuses an unknown status value', async () => {
    const job = await makeJob();
    const res = await receptionist.patch(`/api/jobs/${job.id}/status`, { status: 'flying' });
    expect(res.status).toBe(400);
  });
});

describe('Job cards: mechanic notes (FR-10)', () => {
  test('an assigned mechanic records findings, notes and recommendations', async () => {
    const job = await makeJob();
    await receptionist.post(`/api/jobs/${job.id}/technicians`, { user_id: ids.mechanic2 });
    const res = await as('mechanic2').patch(`/api/jobs/${job.id}/notes`, {
      findings: 'Worn brake pads',
      notes: 'Disc slightly scored',
      recommendations: 'Replace pads and skim discs',
    });
    expect(res.status).toBe(200);
    expect(res.body.findings).toBe('Worn brake pads');
    expect(res.body.recommendations).toBe('Replace pads and skim discs');
  });

  test('a mechanic who is not assigned cannot add notes', async () => {
    const job = await makeJob();
    const res = await as('mechanic').patch(`/api/jobs/${job.id}/notes`, { notes: 'Hello' });
    expect(res.status).toBe(403);
  });

  test('a completed job card refuses new notes', async () => {
    const job = await makeJob();
    await walkToCompleted(job.id);
    const res = await receptionist.patch(`/api/jobs/${job.id}/notes`, { notes: 'Too late' });
    expect(res.status).toBe(409);
  });
});

describe('Job cards: search and history (FR-11, FR-12)', () => {
  test('filters by registration, status and vehicle', async () => {
    const v1 = await makeVehicle('LT 123 AB');
    const v2 = await makeVehicle('CE 456 CD');
    const a = await makeJob(v1.id);
    const b = await makeJob(v2.id);
    await receptionist.patch(`/api/jobs/${b.id}/status`, { status: 'diagnosing' });

    const all = await receptionist.get('/api/jobs');
    const byPlate = await receptionist.get('/api/jobs?registration=lt');
    const byStatus = await receptionist.get('/api/jobs?status=diagnosing');
    const byVehicle = await receptionist.get(`/api/jobs?vehicle_id=${v2.id}`);

    expect(all.body).toHaveLength(2);
    expect(byPlate.body).toHaveLength(1);
    expect(byPlate.body[0].job_number).toBe(a.job_number);
    expect(byStatus.body).toHaveLength(1);
    expect(byVehicle.body).toHaveLength(1);
  });

  test('refuses an invalid status filter', async () => {
    const res = await receptionist.get('/api/jobs?status=flying');
    expect(res.status).toBe(400);
  });

  test('returns 404 for an unknown job card', async () => {
    const res = await receptionist.get('/api/jobs/9999');
    expect(res.status).toBe(404);
  });
});
