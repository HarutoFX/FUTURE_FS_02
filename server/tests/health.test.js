import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { getSanitizedMongoTarget } from '../src/config/db.js';
import { env } from '../src/config/env.js';

describe('Backend Foundation Health & Error Handling', () => {
  const originalIsProduction = env.isProduction;

  afterEach(() => {
    env.isProduction = originalIsProduction;
  });

  it('GET /api/health returns 200 with ok status and database state', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.equal(typeof res.body.database, 'string');
    assert.ok(res.body.timestamp);
  });

  it('GET /api/unknown-route returns normalized 404 JSON error', async () => {
    const app = createApp();
    const res = await request(app).get('/api/unknown-route');

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /Route not found/);
  });

  it('serves built SPA index.html for client routes in production while keeping /api 404 JSON', async () => {
    const distIndex = path.resolve(process.cwd(), '../client/dist/index.html');
    if (!fs.existsSync(distIndex)) return;

    env.isProduction = true;
    const prodApp = createApp();

    const spaRes = await request(prodApp).get('/leads');
    assert.equal(spaRes.status, 200);
    assert.match(spaRes.headers['content-type'], /text\/html/);

    const api404Res = await request(prodApp).get('/api/does-not-exist');
    assert.equal(api404Res.status, 404);
    assert.equal(api404Res.body.success, false);
  });

  it('getSanitizedMongoTarget extracts host and database without exposing credentials', () => {
    const target = getSanitizedMongoTarget(
      'mongodb+srv://secret_user:SuperSecretPass!@cluster0.example.mongodb.net/mini_crm?retryWrites=true'
    );
    const serialized = JSON.stringify(target);

    assert.equal(target.configured, true);
    assert.equal(target.host, 'cluster0.example.mongodb.net');
    assert.equal(target.database, 'mini_crm');
    assert.equal(target.hasCredentials, true);
    assert.doesNotMatch(serialized, /secret_user/);
    assert.doesNotMatch(serialized, /SuperSecretPass/);
  });
});
