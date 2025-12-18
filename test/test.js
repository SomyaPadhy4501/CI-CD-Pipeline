const request = require('supertest');
const app = require('../app');
const assert = require('assert');

describe('App basic tests', function () {
  it('GET / should return 200 and welcome text', async function () {
    const res = await request(app).get('/');
    assert.strictEqual(res.status, 200);
    assert.ok(res.text.includes('Hello'));
  });

  it('GET /health should return JSON status ok', async function () {
    const res = await request(app).get('/health');
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, { status: 'ok' });
  });
});
