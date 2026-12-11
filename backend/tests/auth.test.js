const { app, db, request, as, PASSWORD } = require('./helpers');

describe('Authentication (FR-01)', () => {
  test('logs in with correct credentials and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.password_hash).toBeUndefined();
  });

  test('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'WrongPassword1' });
    expect(res.status).toBe(401);
  });

  test('rejects an unknown email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: PASSWORD });
    expect(res.status).toBe(401);
  });

  test('rejects a request without a token', async () => {
    const res = await request(app).get('/api/customers');
    expect(res.status).toBe(401);
  });

  test('rejects an invalid token', async () => {
    const res = await request(app).get('/api/customers').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });
});

describe('Roles (FR-02, NFR-04)', () => {
  test('a mechanic cannot create a customer', async () => {
    const res = await as('mechanic').post('/api/customers', {
      full_name: 'Ada Nkeng',
      phone: '670000000',
    });
    expect(res.status).toBe(403);
  });

  test('a mechanic cannot read the customer list', async () => {
    const res = await as('mechanic').get('/api/customers');
    expect(res.status).toBe(403);
  });

  test('a receptionist cannot create users', async () => {
    const res = await as('receptionist').post('/api/users', {
      full_name: 'New Person',
      email: 'new1@test.com',
      password: PASSWORD,
      role: 'mechanic',
    });
    expect(res.status).toBe(403);
  });

  test('an admin can create a user and the password is not returned', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'New Person',
      email: 'new2@test.com',
      password: PASSWORD,
      role: 'mechanic',
    });
    expect(res.status).toBe(201);
    expect(res.body.password_hash).toBeUndefined();
  });
});

describe('Customer accounts (FR-02)', () => {
  test('an admin creates a customer account linked to a customer record', async () => {
    const customer = await as('admin').post('/api/customers', {
      full_name: 'Alice Account',
      phone: '670000010',
    });
    const res = await as('admin').post('/api/users', {
      full_name: 'Alice Account',
      email: 'alice.account@test.com',
      password: PASSWORD,
      role: 'customer',
      customer_id: customer.body.id,
    });
    expect(res.status).toBe(201);
    expect(res.body.customer_id).toBe(customer.body.id);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice.account@test.com', password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('customer');
  });

  test('a customer account needs a customer_id', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'No Link',
      email: 'nolink@test.com',
      password: PASSWORD,
      role: 'customer',
    });
    expect(res.status).toBe(400);
  });

  test('a customer account refuses an unknown customer', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'Ghost Customer',
      email: 'ghost@test.com',
      password: PASSWORD,
      role: 'customer',
      customer_id: 9999,
    });
    expect(res.status).toBe(404);
  });

  test('one customer cannot have two accounts', async () => {
    const customer = await as('admin').post('/api/customers', {
      full_name: 'Double Account',
      phone: '670000011',
    });
    const body = {
      full_name: 'Double Account',
      password: PASSWORD,
      role: 'customer',
      customer_id: customer.body.id,
    };
    const first = await as('admin').post('/api/users', { ...body, email: 'double1@test.com' });
    const second = await as('admin').post('/api/users', { ...body, email: 'double2@test.com' });
    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
  });

  test('a staff account refuses a customer_id', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'Staff Link',
      email: 'stafflink@test.com',
      password: PASSWORD,
      role: 'mechanic',
      customer_id: 1,
    });
    expect(res.status).toBe(400);
  });
});

describe('Password storage (NFR-03)', () => {
  test('the stored value is a salted hash, not the password', () => {
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('admin@test.com');
    expect(row.password_hash).not.toContain(PASSWORD);
    expect(row.password_hash).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });

  test('the same password gives different hashes for different users', async () => {
    await as('admin').post('/api/users', {
      full_name: 'Twin One',
      email: 'twin1@test.com',
      password: PASSWORD,
      role: 'receptionist',
    });
    await as('admin').post('/api/users', {
      full_name: 'Twin Two',
      email: 'twin2@test.com',
      password: PASSWORD,
      role: 'receptionist',
    });
    const a = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('twin1@test.com');
    const b = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('twin2@test.com');
    expect(a.password_hash).not.toBe(b.password_hash);
  });
});

describe('User validation', () => {
  test('password boundary: 7 characters refused, 8 accepted', async () => {
    const short = await as('admin').post('/api/users', {
      full_name: 'Short Pass',
      email: 'short@test.com',
      password: '1234567',
      role: 'receptionist',
    });
    const ok = await as('admin').post('/api/users', {
      full_name: 'Ok Pass',
      email: 'okpass@test.com',
      password: '12345678',
      role: 'receptionist',
    });
    expect(short.status).toBe(400);
    expect(ok.status).toBe(201);
  });

  test('a duplicate email is refused', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'Copy Cat',
      email: 'admin@test.com',
      password: PASSWORD,
      role: 'receptionist',
    });
    expect(res.status).toBe(409);
  });

  test('an unknown role is refused', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'Bad Role',
      email: 'badrole@test.com',
      password: PASSWORD,
      role: 'superuser',
    });
    expect(res.status).toBe(400);
  });
});
