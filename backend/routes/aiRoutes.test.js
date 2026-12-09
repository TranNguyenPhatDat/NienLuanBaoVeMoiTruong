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
  global.fetch = async (url, options = {}) => {
    if (String(url).includes('open-meteo.com')) {
      return new Response(JSON.stringify({
        current: {
          time: '2026-12-09T18:00',
          temperature_2m: 29,
          apparent_temperature: 32,
          relative_humidity_2m: 82,
          precipitation: 0,
          weather_code: 2,
          wind_speed_10m: 12
        },
        daily: {
          temperature_2m_min: [24],
          temperature_2m_max: [31],
          precipitation_probability_max: [60]
        }
      }), { status: 200 });
    }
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

  const postChat = (body) => new Promise((resolve, reject) => {
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/api/v1/ai/chat',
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

  await t.test('chat route adds live Cao Lanh weather context to the AI request', async () => {
    upstreamResult = { answer: 'Hôm nay Cao Lãnh 29°C, có mây rải rác.' };
    const response = await postChat({
      message: 'Hôm nay thời tiết Cao Lãnh thế nào?',
      history: []
    });

    assert.equal(response.status, 200);
    assert.equal(upstreamMessages[0].role, 'system');
    assert.match(upstreamMessages[0].content, /29°C/);
    assert.match(upstreamMessages[0].content, /Cao Lãnh/);
  });
});
