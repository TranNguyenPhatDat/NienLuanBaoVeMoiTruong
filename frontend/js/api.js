/**
- API Service
- Giao tiếp trực tiếp với Express Backend.
 */

const BACKEND_ORIGIN = window.ECO_BACKEND_ORIGIN || '';
const API_BASE_URL = BACKEND_ORIGIN ? `${BACKEND_ORIGIN}/api/v1` : '';
window.API_CONFIG = window.API_CONFIG || { BASE_URL: API_BASE_URL };

class ApiService {
  constructor() {
    this.tokenKey = 'eco_auth_token';
    this.userKey = 'eco_auth_user';
    this.backendAvailable = false;
    this.hasCheckedHealth = false;
  }

  getToken() {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUser() {
    const raw = localStorage.getItem(this.userKey);
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  setSession(token, user) {
    if (token) localStorage.setItem(this.tokenKey, token);
    if (user) localStorage.setItem(this.userKey, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('auth:change', { detail: { user } }));
  }

  logout() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
    window.dispatchEvent(new CustomEvent('auth:change', { detail: { user: null } }));
  }

  async checkHealth() {
    if (!BACKEND_ORIGIN) {
      this.backendAvailable = false;
      this.hasCheckedHealth = true;
      window.dispatchEvent(new CustomEvent('backend:status', {
        detail: { available: false }
      }));
      return false;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${BACKEND_ORIGIN}/`, { signal: controller.signal });
      clearTimeout(timeoutId);
      this.backendAvailable = res.ok;
    } catch {
      this.backendAvailable = false;
    }
    this.hasCheckedHealth = true;
    window.dispatchEvent(new CustomEvent('backend:status', {
      detail: { available: this.backendAvailable }
    }));
    return this.backendAvailable;
  }

  async request(endpoint, options = {}) {
    if (!API_BASE_URL) {
      throw new Error('Chưa cấu hình backend HTTPS. Hãy mở Đăng nhập và nhập địa chỉ backend.');
    }

    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    try {
      const controller = new AbortController();
      const timeoutMs = Number(options.timeoutMs) || 3500;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const fetchOptions = { ...options };
      delete fetchOptions.timeoutMs;

      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      this.backendAvailable = true;

      const responseText = await res.text();
      let data;
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        if (!res.ok) {
          throw new Error(`Máy chủ phản hồi HTTP ${res.status} thay vì dữ liệu JSON. Hãy khởi động lại backend.`);
        }
        throw new Error('Máy chủ trả về dữ liệu không hợp lệ.');
      }
      if (!res.ok) {
        const message = data.message || 'Lỗi yêu cầu API';
        if (data.code === 'TOKEN_EXPIRED'
          || data.code === 'TOKEN_INVALID'
          || (res.status === 403 && message === 'Token không hợp lệ hoặc đã hết hạn!')) {
          this.logout();
          throw new Error(message);
        }
        throw new Error(message);
      }
      return data;
    } catch (err) {
      if (err.name === 'AbortError' || err.message.includes('Failed to fetch') || err.message.includes('NetworkError')) {
        this.backendAvailable = false;
        window.dispatchEvent(new CustomEvent('backend:status', { detail: { available: false } }));
      }
      throw err;
    }
  }

  // --- AUTHENTICATION (Bắt buộc gọi API Backend thật) ---
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setSession(data.token, data.user);
    return data;
  }

  async register(data) {
    return await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // --- REPORTS ---
  async getReports(filter = {}) {
    try {
      const params = new URLSearchParams();
      if (filter.status) params.append('status', filter.status);
      if (filter.pollution_type_id) params.append('pollution_type_id', filter.pollution_type_id);
      if (filter.severity_level) params.append('severity_level', filter.severity_level);
      if (filter.ward) params.append('ward', filter.ward);
      if (filter.search) params.append('search', filter.search);

      const qs = params.toString() ? `?${params.toString()}` : '';
      return await this.request(`/reports${qs}`);
    } catch {
      return window.localDataStore.getReports(filter);
    }
  }

  async getMyReports() {
    return await this.request('/reports/mine');
  }

  async getStats() {
    try {
      return await this.request('/reports/stats');
    } catch {
      return window.localDataStore.getStats();
    }
  }

  async getReportById(id) {
    try {
      return await this.request(`/reports/${id}`);
    } catch {
      const r = window.localDataStore.getReportById(id);
      if (!r) throw new Error('Không tìm thấy thông tin phản ánh!');
      return r;
    }
  }

  async createReport(data) {
    if (!this.getToken()) {
      throw new Error('Vui lòng đăng nhập tài khoản trước khi gửi phản ánh!');
    }
    return await this.request('/reports', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateReportStatus(id, updateData) {
    if (!this.getToken()) {
      throw new Error('Vui lòng đăng nhập tài khoản Cán bộ hoặc Quản lý để cập nhật!');
    }
    return await this.request(`/reports/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(updateData)
    });
  }

  async submitFeedback(data) {
    return await this.request('/feedback', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async chatWithAi(message, history = []) {
    return await this.request('/ai/chat', {
      method: 'POST',
      timeoutMs: 65000,
      body: JSON.stringify({ message, history })
    });
  }

  async getFeedbackInbox() {
    return await this.request('/feedback');
  }

  async updateFeedbackStatus(id, status, processNote = '') {
    return await this.request(`/feedback/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, processNote })
    });
  }

  // Xuất danh sách phản ánh ra file CSV (mở chuẩn UTF-8 trên Excel)
  async exportReportsCsv(filter = {}, filename = 'bao-cao-moi-truong-cao-lanh.csv') {
    const list = await this.getReports(filter);
    const headers = ['ID', 'Tieu de', 'Loai o nhiem', 'Muc do', 'Trang thai', 'Dia chi', 'Vi do', 'Kinh do', 'Ngay tao'];
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = (Array.isArray(list) ? list : []).map(r => [
      r.id,
      r.title,
      r.pollution_type_name || '',
      r.severity_level || '',
      r.status || '',
      r.address_text || '',
      r.latitude || '',
      r.longitude || '',
      r.created_at ? new Date(r.created_at).toLocaleString('vi-VN') : ''
    ].map(escapeCell).join(','));

    const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return list;
  }
}

window.apiService = new ApiService();