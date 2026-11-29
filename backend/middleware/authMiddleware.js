const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để thực hiện chức năng này!' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Lưu thông tin user (id, role, full_name) vào request
    next();
  } catch (error) {
    const expired = error.name === 'TokenExpiredError';
    const code = expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID';
    const message = expired
      ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : 'Token không hợp lệ (chữ ký hoặc định dạng). Vui lòng đăng nhập lại.';
    console.warn(`[auth] Bearer token rejected: ${code}`);
    return res.status(403).json({ code, message });
  }
};