import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Admin } from '../src/models/Admin.js';
import { Lead } from '../src/models/Lead.js';

const testUri = process.env.MONGODB_TEST_URI || '';

describe(
  'MongoDB Integration Suite (Isolated Test DB)',
  { skip: !testUri ? 'MONGODB_TEST_URI not configured' : false },
  () => {
    const app = createApp();
    let adminCookie = '';

    before(async () => {
      if (!env.jwtSecret) {
        env.jwtSecret = 'integration-test-jwt-secret-32-chars-min';
      }
      await connectDatabase(testUri);
    });

    beforeEach(async () => {
      await Promise.all([Admin.deleteMany({}), Lead.deleteMany({})]);

      const passwordHash = await Admin.hashPassword('IntegrationPass123!');
      await Admin.create({
        name: 'Integration Admin',
        email: 'admin@integration.test',
        passwordHash,
        role: 'admin',
      });

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@integration.test',
        password: 'IntegrationPass123!',
      });
      assert.equal(loginRes.status, 200);
      adminCookie = loginRes.headers['set-cookie'][0].split(';')[0];
    });

    after(async () => {
      await Promise.all([Admin.deleteMany({}), Lead.deleteMany({})]);
      await disconnectDatabase();
    });

    it('authenticates admin, verifies /me, and logs out', async () => {
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [adminCookie]);
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.admin.email, 'admin@integration.test');

      const logoutRes = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', [adminCookie]);
      assert.equal(logoutRes.status, 200);
    });

    it('handles public lead submission, filtering, pagination, status lifecycle, notes, follow-ups, and analytics', async () => {
      // 1. Public lead submissions
      const lead1Res = await request(app).post('/api/leads').send({
        name: 'Alice Johnson',
        email: 'alice@company.test',
        company: 'Alpha Corp',
        source: 'Contact Page',
        message: 'Need a quote',
      });
      assert.equal(lead1Res.status, 201);
      const lead1Id = lead1Res.body.lead._id;

      const lead2Res = await request(app).post('/api/leads').send({
        name: 'Bob Williams',
        email: 'bob@beta.test',
        company: 'Beta LLC',
        source: 'Referral',
      });
      assert.equal(lead2Res.status, 201);

      // 2. Filtering & pagination
      const listRes = await request(app)
        .get('/api/leads?q=Alice&status=New&page=1&limit=10')
        .set('Cookie', [adminCookie]);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.body.leads.length, 1);
      assert.equal(listRes.body.pagination.total, 1);

      // 3. Status transitions & lifecycle timestamps
      const contactedRes = await request(app)
        .patch(`/api/leads/${lead1Id}`)
        .set('Cookie', [adminCookie])
        .send({ status: 'Contacted' });
      assert.equal(contactedRes.status, 200);
      assert.ok(contactedRes.body.lead.lastContactedAt);
      assert.equal(contactedRes.body.lead.convertedAt, null);

      const convertedRes = await request(app)
        .patch(`/api/leads/${lead1Id}`)
        .set('Cookie', [adminCookie])
        .send({ status: 'Converted' });
      assert.equal(convertedRes.status, 200);
      assert.ok(convertedRes.body.lead.convertedAt);

      // 4. Notes & follow-ups
      const noteRes = await request(app)
        .post(`/api/leads/${lead1Id}/notes`)
        .set('Cookie', [adminCookie])
        .send({ content: 'Signed contract' });
      assert.equal(noteRes.status, 201);
      const noteId = noteRes.body.lead.notes[0]._id;

      const fuRes = await request(app)
        .post(`/api/leads/${lead1Id}/follow-ups`)
        .set('Cookie', [adminCookie])
        .send({
          title: 'Onboarding kickoff',
          dueDate: new Date(Date.now() + 86400000).toISOString(),
        });
      assert.equal(fuRes.status, 201);
      const fuId = fuRes.body.lead.followUps[0]._id;

      const fuToggleRes = await request(app)
        .patch(`/api/leads/${lead1Id}/follow-ups/${fuId}`)
        .set('Cookie', [adminCookie])
        .send({ completed: true });
      assert.equal(fuToggleRes.status, 200);
      assert.equal(fuToggleRes.body.lead.followUps[0].completed, true);

      const delNoteRes = await request(app)
        .delete(`/api/leads/${lead1Id}/notes/${noteId}`)
        .set('Cookie', [adminCookie]);
      assert.equal(delNoteRes.status, 200);
      assert.equal(delNoteRes.body.lead.notes.length, 0);

      // 5. Analytics summary
      const analyticsRes = await request(app)
        .get('/api/analytics/summary')
        .set('Cookie', [adminCookie]);
      assert.equal(analyticsRes.status, 200);
      assert.equal(analyticsRes.body.summary.totalLeads, 2);
      assert.equal(analyticsRes.body.summary.conversionRate, 50);
      assert.deepEqual(analyticsRes.body.summary.statusCounts, {
        New: 1,
        Contacted: 0,
        Converted: 1,
      });
    });
  }
);
