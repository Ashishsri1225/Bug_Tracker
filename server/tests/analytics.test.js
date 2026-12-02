const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { setupTestDB, clearTestDB, teardownTestDB } = require('./setup');

describe('Search, Filtering, Dashboard & Analytics API', () => {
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

  it('returns real MongoDB dashboard KPIs, analytics aggregations, and filtered issues', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Lead Dev',
      email: 'lead@bugtrace.dev',
      password: 'password123',
    });
    const token = reg.body.token;
    const userId = reg.body.user._id;

    const proj = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Analytics App', key: 'ANL' });
    const projectId = proj.body.project._id;

    const i1 = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        project: projectId,
        title: 'Critical memory leak in worker',
        description: 'RSS grows unbounded',
        priority: 'Critical',
        severity: 'Blocker',
        assignee: userId,
      });

    const i2 = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${token}`)
      .send({
        project: projectId,
        title: 'Minor typo in footer',
        description: 'Fix copyright year',
        priority: 'Low',
        severity: 'Trivial',
        assignee: userId,
      });

    await request(app)
      .patch(`/api/issues/${i2.body.issue._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Resolved' });

    // Search & filter
    const searchRes = await request(app)
      .get('/api/issues?priority=Critical&search=memory')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.issues.length, 1);
    assert.equal(searchRes.body.issues[0].issueKey, i1.body.issue.issueKey);

    // Dashboard
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.dashboard.summary.totalProjects, 1);
    assert.equal(dashRes.body.dashboard.summary.totalIssues, 2);
    assert.equal(dashRes.body.dashboard.summary.openIssues, 1);
    assert.equal(dashRes.body.dashboard.summary.resolvedIssues, 1);
    assert.equal(dashRes.body.dashboard.summary.criticalIssues, 1);

    // Analytics
    const analyticsRes = await request(app)
      .get('/api/analytics')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.body.analytics.byStatus.length >= 2);
    assert.ok(analyticsRes.body.analytics.developerWorkload.length === 1);
    assert.equal(analyticsRes.body.analytics.projectResolutionProgress[0].progress, 50);
  });
});
