import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('Backend Foundation Health & Error Handling', () => {
  const app = createApp();

  it('GET /api/health returns 200 with ok status and database state', async () => {
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.equal(typeof res.body.database, 'string');
    assert.ok(res.body.timestamp);
  });

  it('GET /api/unknown-route returns normalized 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown-route');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Route not found/);
  });
});
