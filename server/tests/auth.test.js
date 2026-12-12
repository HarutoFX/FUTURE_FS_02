import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Admin } from '../src/models/Admin.js';

describe('Authentication & Authorization API', () => {
  const app = createApp();
  const originalSecret = env.jwtSecret;
  const adminId = new mongoose.Types.ObjectId();

  afterEach(() => {
    mock.restoreAll();
    env.jwtSecret = originalSecret;
  });

  it('rejects unauthenticated requests to protected routes with 401', async () => {
    const protectedRequests = [
      request(app).get('/api/auth/me'),
      request(app).post('/api/auth/logout'),
      request(app).get('/api/leads'),
      request(app).get(`/api/leads/${adminId}`),
      request(app).patch(`/api/leads/${adminId}`).send({ status: 'Contacted' }),
      request(app).delete(`/api/leads/${adminId}`),
      request(app).post(`/api/leads/${adminId}/notes`).send({ content: 'Hi' }),
      request(app)
        .post(`/api/leads/${adminId}/follow-ups`)
        .send({ title: 'Call', dueDate: new Date().toISOString() }),
      request(app).get('/api/analytics/summary'),
    ];

    const responses = await Promise.all(protectedRequests);
    for (const res of responses) {
      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    }
  });

  it('rejects tampered JWT cookie with 401', async () => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.cookieName}=invalid.jwt.token`]);

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('validates login payload and returns 400 on invalid input', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: '',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Validation failed');
    assert.ok(Array.isArray(res.body.details));
  });

  it('logs in valid admin and sets HttpOnly cookie', async () => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const passwordHash = await Admin.hashPassword('StrongPass123!');

    mock.method(Admin, 'findOne', () => ({
      select: async () => ({
        _id: adminId,
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'admin',
        passwordHash,
        comparePassword: Admin.schema.methods.comparePassword,
      }),
    }));

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'StrongPass123!',
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.admin.email, 'admin@example.com');
    assert.equal(res.body.admin.passwordHash, undefined);

    const setCookie = res.headers['set-cookie']?.[0] || '';
    assert.match(setCookie, new RegExp(`^${env.cookieName}=`));
    assert.match(setCookie, /HttpOnly/i);
  });

  it('returns 401 when password is incorrect', async () => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const passwordHash = await Admin.hashPassword('StrongPass123!');

    mock.method(Admin, 'findOne', () => ({
      select: async () => ({
        _id: adminId,
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'admin',
        passwordHash,
        comparePassword: Admin.schema.methods.comparePassword,
      }),
    }));

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@example.com',
      password: 'WrongPassword!',
    });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/auth/me returns admin profile and POST /api/auth/logout clears cookie', async () => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const token = jwt.sign({ id: adminId.toString() }, env.jwtSecret, {
      expiresIn: '1h',
    });

    mock.method(Admin, 'findById', () => ({
      select: async () => ({
        _id: adminId,
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'admin',
      }),
    }));

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`${env.cookieName}=${token}`]);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.admin.email, 'admin@example.com');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', [`${env.cookieName}=${token}`]);

    assert.equal(logoutRes.status, 200);
    assert.equal(logoutRes.body.success, true);
    const clearedCookie = logoutRes.headers['set-cookie']?.[0] || '';
    assert.match(clearedCookie, new RegExp(`^${env.cookieName}=;`));
  });

  it('rejects state-changing requests with mismatched, malformed, or cross-site Origin/Referer', async () => {
    env.jwtSecret = 'test-secret-for-unit-tests-only-12345';
    const token = jwt.sign({ id: adminId.toString() }, env.jwtSecret, {
      expiresIn: '1h',
    });

    mock.method(Admin, 'findById', () => ({
      select: async () => ({
        _id: adminId,
        name: 'Test Admin',
        email: 'admin@example.com',
        role: 'admin',
      }),
    }));

    const mismatchedOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://evil.example.com')
      .set('Cookie', [`${env.cookieName}=${token}`]);
    assert.equal(mismatchedOrigin.status, 403);

    const malformedOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'null')
      .set('Cookie', [`${env.cookieName}=${token}`]);
    assert.equal(malformedOrigin.status, 403);

    const malformedReferer = await request(app)
      .post('/api/auth/logout')
      .set('Referer', 'not-a-valid-url')
      .set('Cookie', [`${env.cookieName}=${token}`]);
    assert.equal(malformedReferer.status, 403);

    const crossSite = await request(app)
      .post('/api/auth/logout')
      .set('Sec-Fetch-Site', 'cross-site')
      .set('Cookie', [`${env.cookieName}=${token}`]);
    assert.equal(crossSite.status, 403);

    const validOrigin = await request(app)
      .post('/api/auth/logout')
      .set('Origin', env.clientOrigin)
      .set('Cookie', [`${env.cookieName}=${token}`]);
    assert.equal(validOrigin.status, 200);
  });
});
