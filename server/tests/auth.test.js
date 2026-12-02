const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

describe('Auth API', () => {
  let app;

  before(async () => {
    app = await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  after(async () => {
    await teardownTestDB();
  });

  it('registers a user, returns JWT, and hides passwordHash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Dev',
        email: 'alice@bugtrace.dev',
        password: 'password123',
        jobTitle: 'Staff Engineer',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'alice@bugtrace.dev');
    assert.equal(res.body.user.passwordHash, undefined);
  });

  it('rejects duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@bugtrace.dev',
      password: 'password123',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@bugtrace.dev',
      password: 'password123',
    });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@bugtrace.dev',
      password: 'secret123',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'bob@bugtrace.dev',
      password: 'wrongpassword',
    });
    assert.equal(badRes.status, 401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'bob@bugtrace.dev',
      password: 'secret123',
    });
    assert.equal(goodRes.status, 200);
    assert.ok(goodRes.body.token);
    assert.equal(goodRes.body.user.passwordHash, undefined);
  });

  it('protects /me and updates profile + password', async () => {
    const unauth = await request(app).get('/api/auth/me');
    assert.equal(unauth.status, 401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Carol',
      email: 'carol@bugtrace.dev',
      password: 'password123',
    });
    const token = reg.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'carol@bugtrace.dev');

    const updateRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Carol Updated',
        bio: 'QA Lead',
        currentPassword: 'password123',
        newPassword: 'newpassword123',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.user.name, 'Carol Updated');
    assert.equal(updateRes.body.user.bio, 'QA Lead');

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'carol@bugtrace.dev',
      password: 'newpassword123',
    });
    assert.equal(loginNew.status, 200);
  });
});
