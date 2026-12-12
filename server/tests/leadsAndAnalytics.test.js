import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Admin } from '../src/models/Admin.js';
import { Lead } from '../src/models/Lead.js';

describe('Leads, Notes, Follow-ups & Analytics API', () => {
  const app = createApp();
  const originalSecret = env.jwtSecret;
  const adminId = new mongoose.Types.ObjectId();
  let authCookie;

  beforeEach(() => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const token = jwt.sign({ id: adminId.toString() }, env.jwtSecret, {
      expiresIn: '1h',
    });
    authCookie = `${env.cookieName}=${token}`;

    mock.method(Admin, 'findById', () => ({
      select: async () => ({
        _id: adminId,
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'admin',
      }),
    }));
  });

  afterEach(() => {
    mock.restoreAll();
    env.jwtSecret = originalSecret;
  });

  it('POST /api/leads validates public contact form input', async () => {
    const res = await request(app).post('/api/leads').send({
      name: 'A',
      email: 'invalid-email',
      source: 'InvalidSource',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Validation failed');
  });

  it('POST /api/leads creates a new lead with status New', async () => {
    const createdLead = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Jane Doe',
      email: 'jane@acme.com',
      phone: '555-0100',
      company: 'Acme Inc',
      source: 'Contact Page',
      message: 'Interested in pricing',
      status: 'New',
      notes: [],
      followUps: [],
    };

    const createMock = mock.method(Lead, 'create', async (payload) => ({
      ...createdLead,
      ...payload,
    }));

    const res = await request(app).post('/api/leads').send({
      name: 'Jane Doe',
      email: 'jane@acme.com',
      phone: '555-0100',
      company: 'Acme Inc',
      source: 'Contact Page',
      message: 'Interested in pricing',
      status: 'Converted', // Should be ignored on public endpoint
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.lead.status, 'New');
    assert.equal(createMock.mock.calls.length, 1);
  });

  it('GET /api/leads returns filtered leads with pagination', async () => {
    const sampleLeads = [
      {
        _id: new mongoose.Types.ObjectId(),
        name: 'Alice',
        email: 'alice@example.com',
        source: 'Website Form',
        status: 'New',
      },
    ];

    mock.method(Lead, 'find', () => ({
      sort: () => ({
        skip: () => ({
          limit: async () => sampleLeads,
        }),
      }),
    }));
    mock.method(Lead, 'countDocuments', async () => 1);

    const res = await request(app)
      .get('/api/leads?q=Alice&status=New&page=1&limit=10')
      .set('Cookie', [authCookie]);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.leads.length, 1);
    assert.equal(res.body.pagination.total, 1);
  });

  it('PATCH /api/leads/:id updates status and sets lifecycle timestamps', async () => {
    const leadDoc = new Lead({
      name: 'Bob Smith',
      email: 'bob@example.com',
      source: 'Website Form',
      status: 'New',
    });
    leadDoc.save = async () => leadDoc;

    mock.method(Lead, 'findById', async () => leadDoc);

    const contactedRes = await request(app)
      .patch(`/api/leads/${leadDoc._id}`)
      .set('Cookie', [authCookie])
      .send({ status: 'Contacted' });

    assert.equal(contactedRes.status, 200);
    assert.equal(contactedRes.body.lead.status, 'Contacted');
    assert.ok(contactedRes.body.lead.lastContactedAt);
    assert.equal(contactedRes.body.lead.convertedAt, null);

    const convertedRes = await request(app)
      .patch(`/api/leads/${leadDoc._id}`)
      .set('Cookie', [authCookie])
      .send({ status: 'Converted' });

    assert.equal(convertedRes.status, 200);
    assert.equal(convertedRes.body.lead.status, 'Converted');
    assert.ok(convertedRes.body.lead.convertedAt);
  });

  it('manages notes and follow-ups on a lead', async () => {
    const leadDoc = new Lead({
      name: 'Carol',
      email: 'carol@example.com',
      source: 'Referral',
      status: 'New',
    });
    leadDoc.save = async () => leadDoc;

    mock.method(Lead, 'findById', async () => leadDoc);

    const addNoteRes = await request(app)
      .post(`/api/leads/${leadDoc._id}/notes`)
      .set('Cookie', [authCookie])
      .send({ content: 'Sent intro deck' });

    assert.equal(addNoteRes.status, 201);
    assert.equal(addNoteRes.body.lead.notes.length, 1);
    const noteId = addNoteRes.body.lead.notes[0]._id;

    const addFollowUpRes = await request(app)
      .post(`/api/leads/${leadDoc._id}/follow-ups`)
      .set('Cookie', [authCookie])
      .send({
        title: 'Discovery call',
        dueDate: '2026-12-20T10:00:00.000Z',
      });

    assert.equal(addFollowUpRes.status, 201);
    assert.equal(addFollowUpRes.body.lead.followUps.length, 1);
    const followUpId = addFollowUpRes.body.lead.followUps[0]._id;

    const completeFollowUpRes = await request(app)
      .patch(`/api/leads/${leadDoc._id}/follow-ups/${followUpId}`)
      .set('Cookie', [authCookie])
      .send({ completed: true });

    assert.equal(completeFollowUpRes.status, 200);
    assert.equal(completeFollowUpRes.body.lead.followUps[0].completed, true);
    assert.ok(completeFollowUpRes.body.lead.followUps[0].completedAt);

    const deleteNoteRes = await request(app)
      .delete(`/api/leads/${leadDoc._id}/notes/${noteId}`)
      .set('Cookie', [authCookie]);

    assert.equal(deleteNoteRes.status, 200);
    assert.equal(deleteNoteRes.body.lead.notes.length, 0);
  });

  it('DELETE /api/leads/:id returns 404 when lead does not exist', async () => {
    mock.method(Lead, 'findByIdAndDelete', async () => null);

    const res = await request(app)
      .delete(`/api/leads/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', [authCookie]);

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it('GET /api/analytics/summary returns totals, conversion rate, and upcoming follow-ups', async () => {
    let aggCall = 0;
    mock.method(Lead, 'aggregate', async () => {
      aggCall += 1;
      if (aggCall === 1) {
        return [
          { _id: 'New', count: 2 },
          { _id: 'Contacted', count: 1 },
          { _id: 'Converted', count: 1 },
        ];
      }
      return [
        { _id: 'Website Form', count: 3 },
        { _id: 'Referral', count: 1 },
      ];
    });

    mock.method(Lead, 'find', () => ({
      select: () => ({
        lean: async () => [
          {
            _id: new mongoose.Types.ObjectId(),
            name: 'Jane Doe',
            email: 'jane@acme.com',
            followUps: [
              {
                _id: new mongoose.Types.ObjectId(),
                title: 'Send proposal',
                dueDate: '2026-12-25T12:00:00.000Z',
                completed: false,
              },
            ],
          },
        ],
      }),
    }));

    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', [authCookie]);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.summary.totalLeads, 4);
    assert.equal(res.body.summary.conversionRate, 25);
    assert.deepEqual(res.body.summary.statusCounts, {
      New: 2,
      Contacted: 1,
      Converted: 1,
    });
    assert.equal(res.body.summary.upcomingFollowUps.length, 1);
  });
});
