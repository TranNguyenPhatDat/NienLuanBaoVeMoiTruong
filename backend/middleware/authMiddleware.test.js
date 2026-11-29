const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const test = require('node:test');
const { verifyToken } = require('./authMiddleware');

const testSecret = 'auth-middleware-test-secret';
const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = testSecret;

test.after(() => {
  if (originalSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = originalSecret;
  }
});

function runMiddleware(token) {
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
  let nextCalled = false;

  verifyToken(req, res, () => {
    nextCalled = true;
  });

  return { req, res, nextCalled };
}

test('accepts a valid token', () => {
  const token = jwt.sign({ id: 1 }, testSecret);
  const result = runMiddleware(token);

  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user.id, 1);
});

test('reports an expired token separately', () => {
  const token = jwt.sign({ id: 1, exp: Math.floor(Date.now() / 1000) - 10 }, testSecret);
  const result = runMiddleware(token);

  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.code, 'TOKEN_EXPIRED');
});

test('reports a token with an invalid signature separately', () => {
  const token = jwt.sign({ id: 1 }, 'different-test-secret');
  const result = runMiddleware(token);

  assert.equal(result.res.statusCode, 403);
  assert.equal(result.res.body.code, 'TOKEN_INVALID');
});
