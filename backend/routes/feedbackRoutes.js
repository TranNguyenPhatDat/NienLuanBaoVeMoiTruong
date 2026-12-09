const express = require('express');
const { sql, poolPromise } = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

async function ensureFeedbackTable(pool) {
  await pool.request().query(`
    IF NOT EXISTS (
      SELECT 1 FROM sys.tables WHERE name = 'GopY'
    )
    BEGIN
      CREATE TABLE GopY (
        ma_gop_y INT IDENTITY(1,1) PRIMARY KEY,
        ho_ten NVARCHAR(100),
        email VARCHAR(100),
        chu_de NVARCHAR(200) NOT NULL,
        noi_dung NVARCHAR(MAX) NOT NULL,
        phan_loai NVARCHAR(50),
        muc_do NVARCHAR(20) DEFAULT N'Tiêu chuẩn',
        tom_tat_ai NVARCHAR(MAX),
        goi_y_phan_hoi NVARCHAR(MAX),
        trang_thai NVARCHAR(30) DEFAULT N'Mới',
        ghi_chu_xu_ly NVARCHAR(MAX),
        ma_nguoi_dung INT NULL REFERENCES NguoiDung(ma_nguoi_dung),
        ngay_tao DATETIME DEFAULT GETDATE(),
        ngay_cap_nhat DATETIME DEFAULT GETDATE()
      );
    END
  `);
}

function validateFeedback(body) {
  const name = typeof body.ho_ten === 'string' ? body.ho_ten.trim().slice(0, 100) : '';
  const email = typeof body.email === 'string' ? body.email.trim().slice(0, 100) : '';
  const subject = typeof body.chu_de === 'string' ? body.chu_de.trim().slice(0, 200) : '';
  const message = typeof body.noi_dung === 'string' ? body.noi_dung.trim().slice(0, 5000) : '';
  if (!subject || subject.length < 3) return { error: 'Vui lòng nhập chủ đề góp ý.' };
  if (!message || message.length < 10) return { error: 'Nội dung góp ý cần ít nhất 10 ký tự.' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Email không đúng định dạng.' };
  return { name, email, subject, message };
}

async function analyzeFeedback(subject, message) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;

  const prompt = [
    'Bạn là trợ lý góp ý của cổng thông tin môi trường Việt Nam.',
    'Phân tích ý kiến sau bằng tiếng Việt và trả JSON:',
    '{"category":"Giao diện|Nội dung|Kỹ thuật|Dịch vụ|Khác","sentiment":"Tích cực|Trung tính|Tiêu cực","severity":"Tiêu chuẩn|Ưu tiên|Khẩn cấp","summary":"tóm tắt 1 câu","suggestedReply":"câu trả lời lịch sự 2-3 câu"}',
    `Chủ đề: ${subject}`,
    `Nội dung: ${message}`
  ].join('\n');

  try {
    const response = await fetch(OPENROUTER_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
        'X-Title': 'MT Xanh'
      },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.2
      })
    });
    if (!response.ok) return null;
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string') return null;
    const jsonText = content.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(jsonText);
  } catch (error) {
    console.warn('[OpenRouter feedback] Phân tích AI thất bại:', error.message);
    return null;
  }
}

router.post('/', async (req, res) => {
  const valid = validateFeedback(req.body || {});
  if (valid.error) return res.status(400).json({ message: valid.error });

  try {
    const pool = await poolPromise;
    await ensureFeedbackTable(pool);
    const ai = await analyzeFeedback(valid.subject, valid.message);
    const userId = req.user?.id || null;

    const insert = await pool.request()
      .input('ho_ten', sql.NVarChar(100), valid.name || null)
      .input('email', sql.VarChar(100), valid.email || null)
      .input('chu_de', sql.NVarChar(200), valid.subject)
      .input('noi_dung', sql.NVarChar(sql.MAX), valid.message)
      .input('phan_loai', sql.NVarChar(50), ai?.category || 'Chưa phân loại')
      .input('muc_do', sql.NVarChar(20), ai?.severity || 'Tiêu chuẩn')
      .input('tom_tat_ai', sql.NVarChar(sql.MAX), ai?.summary || null)
      .input('goi_y_phan_hoi', sql.NVarChar(sql.MAX), ai?.suggestedReply || null)
      .input('ma_nguoi_dung', sql.Int, userId)
      .query(`
        INSERT INTO GopY (
          ho_ten, email, chu_de, noi_dung, phan_loai, muc_do,
          tom_tat_ai, goi_y_phan_hoi, ma_nguoi_dung
        )
        OUTPUT INSERTED.ma_gop_y
        VALUES (
          @ho_ten, @email, @chu_de, @noi_dung, @phan_loai, @muc_do,
          @tom_tat_ai, @goi_y_phan_hoi, @ma_nguoi_dung
        )
      `);

    res.status(201).json({
      success: true,
      id: insert.recordset[0].ma_gop_y,
      message: 'Đã gửi góp ý vào hòm thư. Cảm ơn bạn đã đồng hành cùng MT Xanh!',
      ai: ai ? {
        category: ai.category,
        sentiment: ai.sentiment,
        severity: ai.severity,
        summary: ai.summary,
        suggestedReply: ai.suggestedReply
      } : null
    });
  } catch (error) {
    console.error('[Feedback] Không thể lưu góp ý:', error);
    res.status(500).json({ message: 'Không thể lưu góp ý lúc này.' });
  }
});

router.get('/', verifyToken, async (req, res) => {
  if (!['Cán bộ', 'Quản lý'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Chức năng dành cho cán bộ và quản lý.' });
  }
  try {
    const pool = await poolPromise;
    await ensureFeedbackTable(pool);
    const result = await pool.request().query(`
      SELECT ma_gop_y AS id, ho_ten AS name, email, chu_de AS subject,
             noi_dung AS message, phan_loai AS category, muc_do AS severity,
             tom_tat_ai AS ai_summary, goi_y_phan_hoi AS suggested_reply,
             trang_thai AS status, ghi_chu_xu_ly AS process_note,
             ngay_tao AS created_at, ngay_cap_nhat AS updated_at
      FROM GopY
      ORDER BY ngay_tao DESC
    `);
    res.json(result.recordset);
  } catch (error) {
    console.error('[Feedback] Không thể lấy hòm thư:', error);
    res.status(500).json({ message: 'Không thể tải hòm thư góp ý.' });
  }
});

router.patch('/:id/status', verifyToken, async (req, res) => {
  if (!['Cán bộ', 'Quản lý'].includes(req.user.role)) {
    return res.status(403).json({ message: 'Chức năng dành cho cán bộ và quản lý.' });
  }
  const id = Number(req.params.id);
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  const processNote = typeof req.body?.processNote === 'string' ? req.body.processNote.trim().slice(0, 5000) : null;
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'Mã góp ý không hợp lệ.' });
  if (!['Mới', 'Đang xem', 'Đã phản hồi', 'Đã lưu trữ'].includes(status)) {
    return res.status(400).json({ message: 'Trạng thái góp ý không hợp lệ.' });
  }
  try {
    const pool = await poolPromise;
    await ensureFeedbackTable(pool);
    await pool.request()
      .input('id', sql.Int, id)
      .input('status', sql.NVarChar(30), status)
      .input('processNote', sql.NVarChar(sql.MAX), processNote)
      .query(`
        UPDATE GopY
        SET trang_thai = @status, ghi_chu_xu_ly = @processNote, ngay_cap_nhat = GETDATE()
        WHERE ma_gop_y = @id
      `);
    res.json({ success: true, message: 'Đã cập nhật trạng thái góp ý.' });
  } catch (error) {
    console.error('[Feedback] Không thể cập nhật góp ý:', error);
    res.status(500).json({ message: 'Không thể cập nhật góp ý.' });
  }
});

module.exports = router;
