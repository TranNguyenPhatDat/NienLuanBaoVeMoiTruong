const http = require('node:http');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const aiRouter = require('./aiRoutes');

test('AI route rejects unrelated images and only returns validated pollution analysis', async (t) => {
  const originalFetch = global.fetch;
  const originalApiKey = process.env.OPENROUTER_API_KEY;
  let upstreamResult;
  let upstreamMessages;

  process.env.OPENROUTER_API_KEY = 'test-key';
  global.fetch = async (_url, options) => {
    upstreamMessages = JSON.parse(options.body).messages;
    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify(upstreamResult) } }]
    }), { status: 200 });
  };

  const app = express();
  app.use(express.json());
  app.use('/api/v1/ai', aiRouter);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();

  t.after(async () => {
    global.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalApiKey;
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  });

  const postAnalysis = (body) => new Promise((resolve, reject) => {
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/ai/analyze-scene',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, (response) => {
      let responseBody = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { responseBody += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode,
        body: JSON.parse(responseBody)
      }));
    });
    request.on('error', reject);
    request.end(JSON.stringify(body));
  });

  const requestBody = {
    prompt: 'Phân tích ảnh hiện trường.',
    imageBase64: 'aGVsbG8=',
    mimeType: 'image/jpeg'
  };

  await t.test('rejects a photo without environmental pollution', async () => {
    upstreamResult = { isValidPollutionImage: false, message: 'Ảnh không liên quan.' };
    const response = await postAnalysis(requestBody);

    assert.equal(response.status, 422);
    assert.equal(response.body.code, 'INVALID_POLLUTION_IMAGE');
    assert.match(response.body.message, /Ảnh không hợp lệ/);
    assert.equal(upstreamMessages[0].role, 'system');
  });

  await t.test('returns analysis only after a positive image validation', async () => {
    upstreamResult = { isValidPollutionImage: true, category: 'Ô nhiễm rác thải' };
    const response = await postAnalysis(requestBody);

    assert.equal(response.status, 200);
    assert.equal(response.body.isValidPollutionImage, true);
    assert.equal(response.body.category, 'Ô nhiễm rác thải');
  });

  await t.test('rejects model responses without an explicit validation result', async () => {
    upstreamResult = { category: 'Ô nhiễm rác thải' };
    const response = await postAnalysis(requestBody);

    assert.equal(response.status, 502);
    assert.match(response.body.message, /không xác nhận được ảnh/);
  });
});
