const express = require('express');

const router = express.Router();
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

router.post('/analyze-scene', async (req, res) => {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: 'Thiếu OPENROUTER_API_KEY trong backend/.env.' });
  }

  const { prompt, imageBase64, mimeType } = req.body || {};
  if (typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.length > 12000) {
    return res.status(400).json({ message: 'Nội dung yêu cầu phân tích không hợp lệ.' });
  }
  if (typeof imageBase64 !== 'string' || imageBase64.length > 8000000
    || !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64)) {
    return res.status(400).json({ message: 'Ảnh gửi lên không hợp lệ hoặc quá lớn.' });
  }
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
    return res.status(400).json({ message: 'Định dạng ảnh không được hỗ trợ.' });
  }

  try {
    const upstreamResponse = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
        'X-Title': 'MT Xanh'
      },
      signal: AbortSignal.timeout(60000),
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}` } }
          ]
        }],
        response_format: { type: 'json_object' },
        temperature: 0.7
      })
    });

    const responseText = await upstreamResponse.text();
    let responseData;
    try {
      responseData = JSON.parse(responseText);
    } catch {
      return res.status(502).json({ message: 'OpenRouter trả về dữ liệu không hợp lệ.' });
    }

    if (!upstreamResponse.ok) {
      const retryAfter = upstreamResponse.headers.get('retry-after');
      if (retryAfter) res.set('Retry-After', retryAfter);
      const status = RETRYABLE_STATUSES.has(upstreamResponse.status)
        ? upstreamResponse.status
        : (upstreamResponse.status >= 400 && upstreamResponse.status < 500 ? upstreamResponse.status : 502);
      return res.status(status).json({
        message: responseData.error?.message || `OpenRouter trả về HTTP ${upstreamResponse.status}.`
      });
    }

    const content = responseData.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      return res.status(502).json({ message: 'OpenRouter không trả về nội dung phân tích.' });
    }

    const jsonText = content.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    try {
      return res.json(JSON.parse(jsonText));
    } catch {
      return res.status(502).json({ message: 'AI trả về nội dung không đúng định dạng JSON.' });
    }
  } catch (error) {
    console.error('[OpenRouter AI] Request failed:', error);
    return res.status(502).json({ message: 'Không thể kết nối tới OpenRouter.' });
  }
});

module.exports = router;
