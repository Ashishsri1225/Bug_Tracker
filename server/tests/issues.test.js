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

describe('Issues, Comments, Activity, Search, Dashboard & Analytics API', () => {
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

  it('supports full issue lifecycle, comments, activity logs, search, dashboard, and analytics', async () => {
    const admin = await createUser(app, 'Lead Admin', 'lead@bugtrace.dev');
    const dev = await createUser(app, 'Senior Dev', 'senior@bugtrace.dev');
    const reporter = await createUser(app, 'QA Reporter', 'qa@bugtrace.dev');

    // Create project
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'BugTrace Web', key: 'BT' });
    const projectId = projRes.body.project._id;

    // Add Developer & Reporter
    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'senior@bugtrace.dev', role: 'Developer' });

    await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ email: 'qa@bugtrace.dev', role: 'Reporter' });

    // Reporter creates an issue
    const issue1Res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({
        project: projectId,
        title: 'Login button unresponsive on Safari',
        description: 'Clicking sign in does nothing on Safari 18.',
        priority: 'Critical',
        severity: 'Blocker',
        reproductionSteps: '1. Open login\n2. Click Sign In',
        expectedResult: 'User logs in',
        actualResult: 'Nothing happens',
        environment: 'macOS 15 / Safari 18',
        labels: ['auth', 'safari'],
      });

    assert.equal(issue1Res.status, 201);
    assert.equal(issue1Res.body.issue.issueKey, 'BT-1');
    const issue1Id = issue1Res.body.issue._id;

    // Reporter cannot change status directly
    const reporterStatusRes = await request(app)
      .patch(`/api/issues/${issue1Id}`)
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({ status: 'In Progress' });
    assert.equal(reporterStatusRes.status, 403);

    // Developer assigns and moves issue to In Progress -> Resolved
    const devAssignRes = await request(app)
      .patch(`/api/issues/${issue1Id}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({
        assignee: dev.user._id,
        status: 'In Progress',
      });
    assert.equal(devAssignRes.status, 200);
    assert.equal(devAssignRes.body.issue.status, 'In Progress');

    const devResolveRes = await request(app)
      .patch(`/api/issues/${issue1Id}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ status: 'Resolved' });
    assert.equal(devResolveRes.status, 200);
    assert.ok(devResolveRes.body.issue.resolvedAt);

    // Create a second issue for search/filtering
    const issue2Res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        project: projectId,
        title: 'Sidebar alignment glitch on mobile',
        description: 'Sidebar overlaps header at 375px.',
        priority: 'Low',
        severity: 'Minor',
      });
    assert.equal(issue2Res.status, 201);
    assert.equal(issue2Res.body.issue.issueKey, 'BT-2');

    // Comments: Reporter adds comment, Dev cannot edit Reporter's comment, Reporter edits own
    const commentRes = await request(app)
      .post(`/api/comments/issue/${issue1Id}`)
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({ body: 'Confirmed on iOS Safari as well.' });
    assert.equal(commentRes.status, 201);
    const commentId = commentRes.body.comment._id;

    const devEditOther = await request(app)
      .put(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${dev.token}`)
      .send({ body: 'Tampered' });
    assert.equal(devEditOther.status, 403);

    const reporterEditOwn = await request(app)
      .put(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${reporter.token}`)
      .send({ body: 'Confirmed on iOS 18 Safari as well.' });
    assert.equal(reporterEditOwn.status, 200);
    assert.equal(reporterEditOwn.body.comment.isEdited, true);

    // Search & filter issues
    const searchRes = await request(app)
      .get('/api/issues?search=Safari&priority=Critical')
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.body.issues.length, 1);
    assert.equal(searchRes.body.issues[0].issueKey, 'BT-1');

    // Dashboard summary
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.dashboard.summary.totalProjects, 1);
    assert.equal(dashRes.body.dashboard.summary.totalIssues, 2);
    assert.equal(dashRes.body.dashboard.summary.resolvedIssues, 1);
    assert.equal(dashRes.body.dashboard.summary.openIssues, 1);

    // Analytics
    const analyticsRes = await request(app)
      .get('/api/analytics')
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(analyticsRes.status, 200);
    assert.ok(analyticsRes.body.analytics.byStatus.length >= 2);
    assert.ok(analyticsRes.body.analytics.developerWorkload.length >= 1);

    // Activities
    const activityRes = await request(app)
      .get(`/api/activities?projectId=${projectId}`)
      .set('Authorization', `Bearer ${admin.token}`);
    assert.equal(activityRes.status, 200);
    assert.ok(activityRes.body.activities.length >= 5);

    // Notifications for dev (assigned)
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${dev.token}`);
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.body.unreadCount >= 1);
  });
});
