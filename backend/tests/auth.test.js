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
  test('a technician cannot create a customer', async () => {
    const res = await as('technician').post('/api/customers', {
      full_name: 'Ada Nkeng',
      phone: '670000000',
    });
    expect(res.status).toBe(403);
  });

  test('a technician can read customers', async () => {
    const res = await as('technician').get('/api/customers');
    expect(res.status).toBe(200);
  });

  test('an advisor cannot create users', async () => {
    const res = await as('advisor').post('/api/users', {
      full_name: 'New Person',
      email: 'new1@test.com',
      password: PASSWORD,
      role: 'technician',
    });
    expect(res.status).toBe(403);
  });

  test('an admin can create a user and the password is not returned', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'New Person',
      email: 'new2@test.com',
      password: PASSWORD,
      role: 'technician',
    });
    expect(res.status).toBe(201);
    expect(res.body.password_hash).toBeUndefined();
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
      role: 'advisor',
    });
    await as('admin').post('/api/users', {
      full_name: 'Twin Two',
      email: 'twin2@test.com',
      password: PASSWORD,
      role: 'advisor',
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
      role: 'advisor',
    });
    const ok = await as('admin').post('/api/users', {
      full_name: 'Ok Pass',
      email: 'okpass@test.com',
      password: '12345678',
      role: 'advisor',
    });
    expect(short.status).toBe(400);
    expect(ok.status).toBe(201);
  });

  test('a duplicate email is refused', async () => {
    const res = await as('admin').post('/api/users', {
      full_name: 'Copy Cat',
      email: 'admin@test.com',
      password: PASSWORD,
      role: 'advisor',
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
