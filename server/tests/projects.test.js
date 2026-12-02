const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

async function createUser(app, name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'password123',
  });
  return { token: res.body.token, user: res.body.user };
}

describe('Projects & RBAC API', () => {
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

  it('creates a project, prevents duplicate keys, and enforces membership RBAC', async () => {
    const admin = await createUser(app, 'Admin User', 'admin@bugtrace.dev');
    const dev = await createUser(app, 'Dev User', 'dev@bugtrace.dev');
    const outsider = await createUser(app, 'Outsider', 'outsider@bugtrace.dev');

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        name: 'Core Platform',
        key: 'core',
        description: 'Main backend services',
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.project.key, 'CORE');
    assert.equal(createRes.body.project.currentUserRole, 'Admin');
    const projectId = createRes.body.project._id;

    // Duplicate key rejected
    const dupRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Another', key: 'CORE' });
    assert.equal(dupRes.status, 409);

    // Outsider cannot read project
    const outsiderGet = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsider.token}`);
    assert.equal(outsiderGet.status, 403);

    // Admin adds Developer
    const addMemberRes = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'dev@bugtrace.dev', role: 'Developer' });
    assert.equal(addMemberRes.status, 201);
    assert.equal(addMemberRes.body.members.length, 2);

    // Developer can read project, but cannot edit or delete project
    const devGet = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${dev.token}`);
    assert.equal(devGet.status, 200);
    assert.equal(devGet.body.project.currentUserRole, 'Developer');

    const devUpdate = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ name: 'Hacked' });
    assert.equal(devUpdate.status, 403);

    const devDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${dev.token}`);
    assert.equal(devDelete.status, 403);

    // Admin promotes Developer to Project Manager -> can edit project
    const roleRes = await request(app)
      .patch(`/api/projects/${projectId}/members/${dev.user._id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ role: 'Project Manager' });
    assert.equal(roleRes.status, 200);

    const pmUpdate = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'Archived' });
    assert.equal(pmUpdate.status, 200);
    assert.equal(pmUpdate.body.project.status, 'Archived');

    // Admin deletes project
    const adminDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(adminDelete.status, 200);
  });
});
