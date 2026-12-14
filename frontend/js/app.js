/**
- Bộ điều khiển chính của ứng dụng EcoAlert (app.js)
- Xử lý giao diện, phân quyền người dùng thực tế, bộ lọc, bản đồ và cập nhật tiến độ
 */

class EcoApp {
  constructor() {
    this.currentTab = 'map';
    this.reports = [];
    this.myReports = [];
    this.myReportsRefreshTimer = null;
    this.myReportsLoaded = false;
    this.currentReportDetail = null;
    this.currentUser = window.apiService.getCurrentUser();
    this.filters = {
      status: '',
      pollution_type_id: '',
      severity_level: '',
      search: ''
    };
    this.debounceTimer = null;
  }

  async init() {
    this.setupAuthUI();
    this.setupEventListeners();
    this.renderFilterPollutionTypes();

    // Khởi tạo bản đồ Cao Lãnh
    window.mapController.initMainMap('mainMap');

    // Kiểm tra kết nối Backend SQL Server
    window.apiService.checkHealth().then(available => {
      this.updateBackendStatusBadge(available);
    });

    // Tải dữ liệu ban đầu từ SQL Server
    await this.refreshData();
    this.updateMyReportsPolling();

    // Kiểm tra tab trên URL hash
    const hash = window.location.hash.replace('#', '');
    if (['map', 'list', 'stats', 'about'].includes(hash)) {
      this.switchTab(hash);
    }
  }

  setupEventListeners() {
    // Chuyển đổi giữa các tab điều hướng
    document.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Lắng nghe sự kiện đăng nhập / đăng xuất
    window.addEventListener('auth:change', (e) => {
      const previousUserId = this.currentUser && this.currentUser.id;
      this.currentUser = e.detail.user;
      if (String(previousUserId || '') !== String(this.currentUser?.id || '')) {
        this.myReports = [];
        this.myReportsLoaded = false;
      }
      this.setupAuthUI();
      this.updateMyReportsPolling();
      if (this.currentReportDetail) {
        this.renderOfficerControlPanel(this.currentReportDetail);
      }
    });

    const myReportsButton = document.getElementById('myReportsButton');
    if (myReportsButton) {
      myReportsButton.addEventListener('click', () => this.openMyReports());
    }

    const myReportsList = document.getElementById('myReportsList');
    if (myReportsList) {
      myReportsList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-report-id]');
        if (!button) return;
        const reportId = Number(button.dataset.reportId);
        if (!Number.isSafeInteger(reportId) || reportId < 1) return;
        this.closeMyReports();
        this.openReportDetail(reportId);
      });
    }

    window.addEventListener('backend:status', (e) => {
      this.updateBackendStatusBadge(e.detail.available);
    });

    // Tìm kiếm từ khóa có độ trễ (debounce)
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.filters.search = e.target.value;
          this.applyFilters();
        }, 300);
      });
    }

    // Lắng nghe thay đổi ở 3 bộ lọc select
    ['filterStatus', 'filterType', 'filterSeverity'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => {
          this.filters.status = document.getElementById('filterStatus')?.value || '';
          this.filters.pollution_type_id = document.getElementById('filterType')?.value || '';
          this.filters.severity_level = document.getElementById('filterSeverity')?.value || '';
          this.applyFilters();
        });
      }
    });
  }

  updateBackendStatusBadge(isOnline) {
    const el = document.getElementById('backendStatusBadge');
    if (!el) return;
    const dot = document.getElementById('backendStatusDot');
    const statusText = document.getElementById('backendStatusText');
    const statusLabel = isOnline ? 'Máy chủ đang kết nối' : 'Máy chủ đang ngoại tuyến';
    if (dot) {
      dot.className = `h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500'}`;
    }
    if (statusText) statusText.textContent = statusLabel;
    el.setAttribute('aria-label', statusLabel);
    el.title = statusLabel;
  }

  setupAuthUI() {
    const userContainer = document.getElementById('userNavContainer');
    const guestContainer = document.getElementById('guestNavContainer');
    const currentRoleBadge = document.getElementById('currentRoleBadge');
    const myReportsButton = document.getElementById('myReportsButton');
    const isCitizen = this.currentUser && this.currentUser.role === 'Người dân';

    if (myReportsButton) myReportsButton.classList.toggle('hidden', !isCitizen);

    if (this.currentUser) {
      if (userContainer) userContainer.classList.remove('hidden');
      if (guestContainer) guestContainer.classList.add('hidden');

      const nameEl = document.getElementById('userNavName');
      const roleEl = document.getElementById('userNavRole');
      if (nameEl) nameEl.textContent = this.currentUser.full_name;
      if (roleEl) {
        const roleDescriptions = {
          'Người dân': 'Công dân phản ánh',
          'Cán bộ': 'Cán bộ Môi trường / Đô thị',
          'Quản lý': 'Lãnh đạo / Quản lý TNMT'
        };
        roleEl.textContent = roleDescriptions[this.currentUser.role] || this.currentUser.role;
      }

      if (currentRoleBadge) {
        currentRoleBadge.textContent = this.currentUser.role.toUpperCase();
        currentRoleBadge.className = `px-2 py-0.5 rounded text-xs font-bold ${
          this.currentUser.role === 'Quản lý' ? 'bg-purple-100 text-purple-700' :
          this.currentUser.role === 'Cán bộ' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
        }`;
      }
    } else {
      if (userContainer) userContainer.classList.add('hidden');
      if (guestContainer) guestContainer.classList.remove('hidden');
      if (currentRoleBadge) {
        currentRoleBadge.textContent = 'KHÁCH';
        currentRoleBadge.className = 'px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600';
      }
    }
  }

  getMyReportsSeenState() {
    const key = `eco_my_reports_seen_${this.currentUser.id}`;
    try {
      const state = JSON.parse(localStorage.getItem(key) || '{}');
      return state && typeof state === 'object' && !Array.isArray(state) ? state : {};
    } catch (error) {
      console.error('Không đọc được trạng thái đã xem phản ánh.', error);
      return {};
    }
  }

  updateMyReportsBadge() {
    const badge = document.getElementById('myReportsUnreadBadge');
    const button = document.getElementById('myReportsButton');
    if (!badge || !button || !this.currentUser || this.currentUser.role !== 'Người dân') return;

    const seen = this.getMyReportsSeenState();
    const unreadCount = this.myReports.filter(report =>
      Number(report.latest_log_id || 0) > Number(seen[report.id] || 0)
    ).length;

    badge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
    badge.classList.toggle('hidden', unreadCount === 0);
    button.setAttribute('aria-label', unreadCount
      ? `Phản ánh của tôi, ${unreadCount} cập nhật chưa xem`
      : 'Phản ánh của tôi');
  }

  updateMyReportsPolling() {
    if (this.myReportsRefreshTimer) {
      clearInterval(this.myReportsRefreshTimer);
      this.myReportsRefreshTimer = null;
    }

    if (!this.currentUser || this.currentUser.role !== 'Người dân') {
      this.myReports = [];
      this.myReportsLoaded = false;
      this.updateMyReportsBadge();
      return;
    }

    this.refreshMyReports().catch(error => {
      console.error('Không tải được phản ánh của người dân.', error);
    });
    this.myReportsRefreshTimer = setInterval(() => {
      this.refreshMyReports({ notify: true }).catch(error => {
        console.error('Không làm mới được thông báo phản ánh.', error);
      });
    }, 60000);
  }

  async refreshMyReports({ notify = false } = {}) {
    if (!this.currentUser || this.currentUser.role !== 'Người dân') return;

    const previousLogIds = new Map(this.myReports.map(report => [
      Number(report.id),
      Number(report.latest_log_id || 0)
    ]));
    const reports = await window.apiService.getMyReports();
    const newUpdates = this.myReportsLoaded
      ? reports.filter(report => Number(report.latest_log_id || 0) > (previousLogIds.get(Number(report.id)) || 0))
      : [];

    this.myReports = reports;
    this.myReportsLoaded = true;
    this.updateMyReportsBadge();

    if (notify && newUpdates.length > 0) {
      this.showToast(
        newUpdates.length === 1
          ? `Cán bộ vừa cập nhật phản ánh #${newUpdates[0].id} của bạn`
          : `Có ${newUpdates.length} phản ánh của bạn vừa được cập nhật`,
        'info'
      );
    }

    const modal = document.getElementById('myReportsModal');
    if (modal && !modal.classList.contains('hidden')) this.renderMyReportsList();
  }

  renderMyReportsList() {
    const container = document.getElementById('myReportsList');
    if (!container) return;

    if (this.myReports.length === 0) {
      container.innerHTML = `
        <div class="p-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
          <p class="font-semibold text-slate-700">Bạn chưa gửi phản ánh nào</p>
          <p class="mt-1 text-xs text-slate-500">Các phản ánh bạn gửi sẽ xuất hiện tại đây để theo dõi.</p>
        </div>
      `;
      return;
    }

    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);
    const formatDate = value => {
      if (!value) return 'Chưa ghi nhận';
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? 'Không xác định' : date.toLocaleString('vi-VN');
    };
    const seen = this.getMyReportsSeenState();

    container.innerHTML = this.myReports.map(report => {
      const reportId = Number(report.id);
      const status = window.mapController.getStatusText(report.status);
      const statusClass = window.mapController.getStatusBadgeClass(report.status);
      const unread = Number(report.latest_log_id || 0) > Number(seen[report.id] || 0);
      return `
        <article class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-[11px] font-bold text-slate-500">#${reportId}</span>
                <span class="rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass}">${escapeHtml(status)}</span>
                ${unread ? '<span class="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800">Cập nhật mới</span>' : ''}
              </div>
              <h3 class="mt-2 font-bold text-slate-900">${escapeHtml(report.title)}</h3>
              <p class="mt-1 text-xs text-slate-500">${escapeHtml(report.pollution_type_name || 'Khác')} · ${escapeHtml(report.address_text || 'Chưa có địa chỉ')}</p>
            </div>
            <button type="button" data-report-id="${reportId}" class="shrink-0 rounded-lg border border-eco-200 bg-eco-50 px-3 py-2 text-xs font-bold text-eco-800 hover:bg-eco-100">
              Xem chi tiết
            </button>
          </div>
          <div class="mt-3 grid gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
            <p class="text-slate-600"><strong class="text-slate-800">Đã gửi:</strong> ${escapeHtml(formatDate(report.created_at))}</p>
            <p class="text-slate-600"><strong class="text-slate-800">Tiếp nhận:</strong> ${report.accepted_at
              ? escapeHtml(formatDate(report.accepted_at))
              : 'Đang chờ cán bộ tiếp nhận'}</p>
          </div>
          ${report.latest_log_id ? `
            <div class="mt-3 rounded-lg bg-emerald-50/70 p-3 text-xs text-slate-700">
              <p><strong>Cập nhật gần nhất:</strong> ${escapeHtml(formatDate(report.latest_update_at))}${report.latest_updated_by ? ` · ${escapeHtml(report.latest_updated_by)}` : ''}</p>
              ${report.latest_note ? `<p class="mt-1 leading-relaxed">${escapeHtml(report.latest_note)}</p>` : ''}
            </div>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  async openMyReports() {
    if (!this.currentUser || this.currentUser.role !== 'Người dân') {
      this.showToast('Đăng nhập bằng tài khoản người dân để xem phản ánh của bạn.', 'warning');
      return;
    }

    const modal = document.getElementById('myReportsModal');
    const container = document.getElementById('myReportsList');
    if (!modal || !container) return;
    modal.classList.remove('hidden');
    container.innerHTML = '<p class="p-6 text-center text-sm text-slate-500">Đang tải phản ánh...</p>';

    try {
      await this.refreshMyReports();
      const seen = this.getMyReportsSeenState();
      this.myReports.forEach(report => {
        if (report.latest_log_id) seen[report.id] = Number(report.latest_log_id);
      });
      try {
        localStorage.setItem(`eco_my_reports_seen_${this.currentUser.id}`, JSON.stringify(seen));
      } catch (error) {
        console.error('Không lưu được trạng thái đã xem phản ánh.', error);
        this.showToast('Không thể lưu trạng thái thông báo đã xem trên thiết bị này.', 'warning');
      }
      this.updateMyReportsBadge();
      this.renderMyReportsList();
    } catch (error) {
      container.textContent = 'Không thể tải phản ánh của bạn. Vui lòng thử lại.';
      this.showToast(error.message || 'Không thể tải phản ánh của bạn', 'error');
    }
  }

  closeMyReports() {
    const modal = document.getElementById('myReportsModal');
    if (modal) modal.classList.add('hidden');
  }

  renderFilterPollutionTypes() {
    const select = document.getElementById('filterType');
    if (!select) return;
    select.innerHTML = '<option value="">Tất cả loại ô nhiễm</option>';
    window.INITIAL_POLLUTION_TYPES.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.name;
      select.appendChild(opt);
    });

    const createFormSelect = document.getElementById('createPollutionType');
    if (createFormSelect) {
      createFormSelect.innerHTML = '';
      window.INITIAL_POLLUTION_TYPES.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = `${t.name} - ${t.description}`;
        createFormSelect.appendChild(opt);
      });
    }
  }

  async refreshData() {
    try {
      this.reports = await window.apiService.getReports(this.filters);
      this.renderReportsList();
      window.mapController.renderMarkers(this.reports);
      await this.loadStats();
    } catch (err) {
      this.showToast('Không thể tải danh sách phản ánh từ máy chủ', 'error');
    }
  }

  async loadStats() {
    try {
      const stats = await window.apiService.getStats();

      // Tính toán số liệu tổng quan từ mảng byStatus trả về từ SQL Server
      const byStatus = stats.byStatus || [];
      let total = 0;
      let pending = 0;
      let processing = 0;
      let completed = 0;

      byStatus.forEach(item => {
        const count = Number(item.count) || 0;
        total += count;
        if (item.status === 'Chờ tiếp nhận') pending += count;
        if (['Đã tiếp nhận', 'Đã xác minh', 'Đang xử lý'].includes(item.status)) processing += count;
        if (item.status === 'Hoàn thành') completed += count;
      });

      document.getElementById('statTotal')?.replaceChildren(document.createTextNode(total));
      document.getElementById('statPending')?.replaceChildren(document.createTextNode(pending));
      document.getElementById('statProcessing')?.replaceChildren(document.createTextNode(processing));
      document.getElementById('statCompleted')?.replaceChildren(document.createTextNode(completed));
      document.getElementById('statAvgTime')?.replaceChildren(document.createTextNode(`${stats.avgResolutionHours || 0}h`));

      window.chartController.renderDashboardCharts(stats);
    } catch (err) {
      console.warn('Lỗi tải thống kê:', err);
    }
  }

  applyFilters() {
    this.refreshData();
  }

  resetFilters() {
    this.filters = { status: '', pollution_type_id: '', severity_level: '', search: '' };
    if (document.getElementById('filterStatus')) document.getElementById('filterStatus').value = '';
    if (document.getElementById('filterType')) document.getElementById('filterType').value = '';
    if (document.getElementById('filterSeverity')) document.getElementById('filterSeverity').value = '';
    if (document.getElementById('searchInput')) document.getElementById('searchInput').value = '';
    if (document.getElementById('filterWard')) document.getElementById('filterWard').value = '';
    if (window.mapController && typeof window.mapController.filterByWard === 'function') {
      window.mapController.filterByWard('');
    }
    this.applyFilters();
  }

  onWardFilterChanged(wardName, filteredReports) {
    const previousReports = this.reports;
    this.reports = Array.isArray(filteredReports) ? filteredReports : [];
    this.renderReportsList();
    this.reports = previousReports;

    const badge = document.getElementById('reportsCountBadge');
    if (badge) {
      const count = Array.isArray(filteredReports) ? filteredReports.length : 0;
      badge.textContent = wardName ? `${count} phản ánh (${wardName})` : `${count} phản ánh`;
    }
  }

  async exportReportFile() {
    try {
      const ward = document.getElementById('filterWard')?.value || '';
      const activeFilters = { ...this.filters, ...(ward ? { ward } : {}) };
      const stamp = new Date().toISOString().slice(0, 10);
      const filename = `bao-cao-moi-truong-cao-lanh-${stamp}.csv`;

      if (window.apiService && typeof window.apiService.exportReportsCsv === 'function') {
        await window.apiService.exportReportsCsv(activeFilters, filename);
        this.showToast('Đã xuất file báo cáo CSV/Excel thành công!', 'success');
      } else {
        this.showToast('Chưa tìm thấy hàm xuất báo cáo trong apiService', 'warning');
      }
    } catch (err) {
      this.showToast(err.message || 'Lỗi khi xuất báo cáo', 'error');
    }
  }

  renderReportsList() {
    const container = document.getElementById('reportsListContainer');
    const tableBody = document.getElementById('reportsTableBody');
    const countBadge = document.getElementById('reportsCountBadge');

    if (countBadge) countBadge.textContent = `${this.reports.length} phản ánh`;

    if (this.reports.length === 0) {
      const emptyHtml = `
        <div class="p-8 text-center bg-white rounded-xl border border-dashed border-slate-200">
          <div class="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
          </div>
          <h4 class="font-semibold text-slate-700">Không tìm thấy phản ánh nào</h4>
          <p class="text-xs text-slate-500 mt-1">Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái</p>
        </div>
      `;
      if (container) container.innerHTML = emptyHtml;
      if (tableBody) tableBody.innerHTML = `<tr><td colspan="7" class="text-center py-8 text-slate-500">${emptyHtml}</td></tr>`;
      return;
    }

    // 1. Hiển thị danh sách thẻ bên cạnh bản đồ
    if (container) {
      container.innerHTML = this.reports.map(r => {
        const severity = window.mapController.getSeverityColor(r.severity_level);
        const statusClass = window.mapController.getStatusBadgeClass(r.status);
        const statusText = window.mapController.getStatusText(r.status);

        return `
          <div class="eco-card bg-white p-3.5 rounded-xl border border-slate-200/80 cursor-pointer" onclick="window.app.openReportDetail(${r.id})">
            <div class="flex items-start gap-3">
              ${r.thumbnail ? `
                <img src="${r.thumbnail}" alt="Hiện trường" class="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-100" />
              ` : `
                <div class="w-16 h-16 rounded-lg bg-emerald-50 flex flex-col items-center justify-center text-emerald-600 shrink-0 border border-emerald-100">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                  <span class="text-[10px] mt-0.5">Không ảnh</span>
                </div>
              `}
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-1.5 mb-1 flex-wrap">
                  <span class="px-2 py-0.5 text-[11px] font-semibold rounded-full ${statusClass}">
                    ${statusText}
                  </span>
                  <span class="px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-100 text-slate-700">
                    ${r.pollution_type_name || 'Khác'}
                  </span>
                  <span class="px-1.5 py-0.5 text-[10px] font-bold rounded text-white" style="background-color: ${severity.bg}">
                    ${severity.text}
                  </span>
                </div>
                <h4 class="font-bold text-sm text-slate-900 truncate hover:text-emerald-700 transition-colors">
                  #${r.id} - ${r.title}
                </h4>
                <p class="text-xs text-slate-500 truncate mt-0.5 flex items-center gap-1">
                  <svg class="w-3.5 h-3.5 shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  <span>${r.address_text || 'Đang cập nhật vị trí'}</span>
                </p>
                <div class="flex items-center justify-between text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
                  <span>${r.citizen_name || 'Người dân'}</span>
                  <button type="button" onclick="event.stopPropagation(); window.mapController.flyToReport(${r.latitude}, ${r.longitude})" class="text-emerald-700 hover:text-emerald-900 font-medium inline-flex items-center gap-1">
                    <span>Định vị</span>
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // 2. Hiển thị bảng đầy đủ ở tab Danh sách phản ánh
    if (tableBody) {
      tableBody.innerHTML = this.reports.map(r => {
        const severity = window.mapController.getSeverityColor(r.severity_level);
        const statusClass = window.mapController.getStatusBadgeClass(r.status);
        const statusText = window.mapController.getStatusText(r.status);
        const dateStr = new Date(r.created_at).toLocaleDateString('vi-VN', {
          day: '2-digit', month: '2-digit', year: 'numeric'
        });

        return `
          <tr class="hover:bg-slate-50/80 transition-colors cursor-pointer border-b border-slate-100" onclick="window.app.openReportDetail(${r.id})">
            <td class="py-3 px-4 text-xs font-mono font-bold text-slate-500">#${r.id}</td>
            <td class="py-3 px-4">
              <div class="font-semibold text-sm text-slate-900">${r.title}</div>
              <div class="text-xs text-slate-500 line-clamp-1">${r.address_text || ''}</div>
            </td>
            <td class="py-3 px-4 text-xs font-medium text-slate-700">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100">
                ${r.pollution_type_name || 'Khác'}
              </span>
            </td>
            <td class="py-3 px-4">
              <span class="px-2 py-0.5 text-xs font-bold rounded text-white" style="background-color: ${severity.bg}">
                ${severity.text}
              </span>
            </td>
            <td class="py-3 px-4">
              <span class="px-2.5 py-1 text-xs font-semibold rounded-full ${statusClass}">
                ${statusText}
              </span>
            </td>
            <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
              ${dateStr}
            </td>
            <td class="py-3 px-4 text-right">
              <button class="px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors">
                Chi tiết
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  switchTab(tabId) {
    this.currentTab = tabId;
    window.location.hash = tabId;

    document.querySelectorAll('[data-tab]').forEach(btn => {
      if (btn.getAttribute('data-tab') === tabId) {
        btn.classList.add('nav-tab-active');
      } else {
        btn.classList.remove('nav-tab-active');
      }
    });

    document.querySelectorAll('.view-tab-content').forEach(view => {
      view.classList.add('hidden');
    });

    const targetView = document.getElementById(`view-${tabId}`);
    if (targetView) targetView.classList.remove('hidden');

    if (tabId === 'map' && window.mapController.map) {
      setTimeout(() => {
        window.mapController.map.invalidateSize();
      }, 200);
    }

    if (tabId === 'stats') {
      this.loadStats();
    }
  }

  // --- MODAL CHI TIẾT PHẢN ÁNH ---
  async openReportDetail(reportId) {
    try {
      const report = await window.apiService.getReportById(reportId);
      this.currentReportDetail = report;

      const modal = document.getElementById('reportDetailModal');
      if (!modal) return;

      const severity = window.mapController.getSeverityColor(report.severity_level);
      const statusClass = window.mapController.getStatusBadgeClass(report.status);
      const statusText = window.mapController.getStatusText(report.status);
      const createdDate = new Date(report.created_at).toLocaleString('vi-VN');

      document.getElementById('modalReportId').textContent = `#${report.id}`;
      document.getElementById('modalReportTitle').textContent = report.title;
      document.getElementById('modalReportType').textContent = report.pollution_type_name || 'Khác';
      document.getElementById('modalReportCitizen').textContent = report.citizen_name || 'Người dân';
      document.getElementById('modalReportAddress').textContent = report.address_text || 'Chưa có thông tin';
      document.getElementById('modalReportCreated').textContent = createdDate;
      document.getElementById('modalReportDesc').textContent = report.description || 'Không có mô tả chi tiết.';
      document.getElementById('modalReportCoords').textContent = `${report.latitude}, ${report.longitude}`;

      const severityBadge = document.getElementById('modalReportSeverity');
      if (severityBadge) {
        severityBadge.textContent = severity.text;
        severityBadge.style.backgroundColor = severity.bg;
      }

      const statusBadge = document.getElementById('modalReportStatus');
      if (statusBadge) {
        statusBadge.textContent = statusText;
        statusBadge.className = `px-3 py-1 rounded-full text-xs font-semibold ${statusClass}`;
      }

      this.renderReportImages(report.images || []);
      this.renderProcessLogs(report.logs || []);
      this.renderOfficerControlPanel(report);

      modal.classList.remove('hidden');
    } catch (err) {
      this.showToast(err.message || 'Lỗi khi mở chi tiết phản ánh', 'error');
    }
  }

  renderReportImages(images) {
    const container = document.getElementById('modalImagesContainer');
    if (!container) return;

    if (images.length === 0) {
      container.innerHTML = `
        <div class="col-span-2 py-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
          Chưa có hình ảnh hiện trường được tải lên
        </div>
      `;
      return;
    }

    const beforeImgs = images.filter(img => img.image_type === 'Trước xử lý' || img.image_type === 'BEFORE');
    const afterImgs = images.filter(img => img.image_type === 'Sau xử lý' || img.image_type === 'AFTER');

    let html = '';

    if (beforeImgs.length > 0) {
      html += `
        <div class="photo-compare-box">
          <div class="bg-amber-50 text-amber-900 text-xs font-bold px-3 py-1.5 border-b border-amber-200 flex items-center justify-between">
            <span>ẢNH HIỆN TRƯỜNG (TRƯỚC XỬ LÝ)</span>
            <span class="text-[10px] bg-amber-200 px-1.5 py-0.5 rounded">Gửi lúc báo cáo</span>
          </div>
          <div class="p-2 space-y-2">
            ${beforeImgs.map(img => `
              <img src="${img.image_url}" alt="Trước xử lý" class="w-full h-48 object-cover rounded-md cursor-pointer hover:opacity-90" onclick="window.open('${img.image_url}', '_blank')" />
            `).join('')}
          </div>
        </div>
      `;
    }

    if (afterImgs.length > 0) {
      html += `
        <div class="photo-compare-box">
          <div class="bg-emerald-50 text-emerald-900 text-xs font-bold px-3 py-1.5 border-b border-emerald-200 flex items-center justify-between">
            <span>KẾT QUẢ KHẮC PHỤC (SAU XỬ LÝ)</span>
            <span class="text-[10px] bg-emerald-200 px-1.5 py-0.5 rounded">Cán bộ xác nhận</span>
          </div>
          <div class="p-2 space-y-2">
            ${afterImgs.map(img => `
              <img src="${img.image_url}" alt="Sau xử lý" class="w-full h-48 object-cover rounded-md cursor-pointer hover:opacity-90" onclick="window.open('${img.image_url}', '_blank')" />
            `).join('')}
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="photo-compare-box flex flex-col items-center justify-center p-6 text-center text-slate-400 bg-slate-50 border-dashed">
          <svg class="w-8 h-8 text-slate-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
          <span class="text-xs font-medium">Chưa có ảnh sau khi xử lý</span>
          <span class="text-[11px] text-slate-400 mt-0.5">Cán bộ sẽ chụp và đính kèm khi hoàn thành khắc phục</span>
        </div>
      `;
    }

    container.innerHTML = html;
  }

  renderProcessLogs(logs) {
    const container = document.getElementById('modalLogsContainer');
    if (!container) return;

    if (logs.length === 0) {
      container.innerHTML = `
        <div class="p-4 text-xs text-slate-400 bg-slate-50 rounded-lg text-center">
          Chưa có nhật ký ghi nhận tiến độ cho hồ sơ này
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="timeline-stem">
        ${logs.map(log => {
          const fromText = window.mapController.getStatusText(log.status_from);
          const toText = window.mapController.getStatusText(log.status_to);
          const dateStr = new Date(log.created_at).toLocaleString('vi-VN');
          return `
            <div class="timeline-node">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <span class="font-semibold text-xs text-slate-800">${log.updated_by_name || 'Cán bộ'}</span>
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">Xử lý hồ sơ</span>
                <span class="text-[11px] text-slate-400 ml-auto">${dateStr}</span>
              </div>
              <div class="text-xs text-slate-600 mb-1.5">
                Chuyển trạng thái: <strong class="text-slate-700">${fromText}</strong> ➔ <strong class="text-emerald-700">${toText}</strong>
              </div>
              ${log.note ? `
                <div class="text-xs text-slate-700 bg-emerald-50/60 p-2.5 rounded-lg border border-emerald-100/80 leading-relaxed">
                  "${log.note}"
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderOfficerControlPanel(report) {
    const panel = document.getElementById('officerControlPanel');
    if (!panel) return;

    // Chỉ hiển thị khung duyệt bài cho vai trò Cán bộ hoặc Quản lý
    const isAuthorized = this.currentUser && ['Cán bộ', 'Quản lý'].includes(this.currentUser.role);
    if (!isAuthorized) {
      panel.classList.add('hidden');
      return;
    }

    panel.classList.remove('hidden');

    const officerSelect = document.getElementById('updateAssignedTo');
    if (officerSelect) {
      officerSelect.innerHTML = `
        <option value="">-- Giữ nguyên hoặc chưa phân công --</option>
        <option value="4" ${report.assigned_to === 4 ? 'selected' : ''}>Phạm Minh Tuấn (Cán bộ Đô thị)</option>
        <option value="5" ${report.assigned_to === 5 ? 'selected' : ''}>Võ Thị Kim Oanh (Cán bộ Môi trường)</option>
        <option value="6" ${report.assigned_to === 6 ? 'selected' : ''}>Đặng Quốc Hùng (Trưởng phòng TNMT)</option>
      `;
    }

    const statusSelect = document.getElementById('updateStatus');
    if (statusSelect) {
      statusSelect.value = report.status;
    }
  }

  closeReportDetail() {
    const modal = document.getElementById('reportDetailModal');
    if (modal) modal.classList.add('hidden');
  }

  // --- CẬP NHẬT TIẾN ĐỘ XỬ LÝ (Cán bộ / Quản lý) ---
  async handleStatusUpdateSubmit(e) {
    e.preventDefault();
    if (!this.currentReportDetail) return;

    const status = document.getElementById('updateStatus').value;
    const note = document.getElementById('updateNote').value;
    const assigned_to = document.getElementById('updateAssignedTo').value;
    const after_image_url = document.getElementById('updateAfterImageUrl').value;

    try {
      const res = await window.apiService.updateReportStatus(this.currentReportDetail.id, {
        status,
        note,
        assigned_to: assigned_to ? parseInt(assigned_to, 10) : undefined,
        after_image_url: after_image_url || undefined
      });

      this.showToast(res.message || 'Cập nhật tiến độ thành công!', 'success');
      document.getElementById('updateNote').value = '';
      document.getElementById('updateAfterImageUrl').value = '';

      await this.openReportDetail(this.currentReportDetail.id);
      await this.refreshData();
    } catch (err) {
      this.showToast(err.message || 'Lỗi khi cập nhật tiến độ', 'error');
    }
  }

  // --- GÓI 1: GPS THỰC ĐỊA & CẢNH BÁO TRÙNG BÁN KÍNH 50M ---
  calculateDistanceMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  checkNearbyDuplicateReports(lat, lng, radiusMeters = 50) {
    const alertBox = document.getElementById('gói1DuplicateAlert');
    const msgEl = document.getElementById('gói1DuplicateMsg');
    const btnEl = document.getElementById('gói1DuplicateViewBtn');
    const latNum = parseFloat(lat);
    const lngNum = parseFloat(lng);

    if (!alertBox || !msgEl || !btnEl || Number.isNaN(latNum) || Number.isNaN(lngNum)) return;

    let nearest = null;
    (this.reports || []).forEach(r => {
      if (r.status === 'Hoàn thành' || r.status === 'Từ chối') return;
      const rLat = parseFloat(r.latitude);
      const rLng = parseFloat(r.longitude);
      if (Number.isNaN(rLat) || Number.isNaN(rLng)) return;
      const dist = this.calculateDistanceMeters(latNum, lngNum, rLat, rLng);
      if (dist <= radiusMeters && (!nearest || dist < nearest.dist)) {
        nearest = { report: r, dist: Math.round(dist) };
      }
    });

    if (!nearest) {
      alertBox.classList.add('hidden');
      return;
    }

    msgEl.textContent = `⚠️ Có phản ánh #${nearest.report.id} cách ~${nearest.dist}m (${nearest.report.status}): "${nearest.report.title}"`;
    btnEl.onclick = () => {
      this.closeCreateModal();
      this.openReportDetail(nearest.report.id);
    };
    alertBox.classList.remove('hidden');
  }

  detectCurrentLocation() {
    if (!navigator.geolocation) {
      this.showToast('Trình duyệt hoặc thiết bị không hỗ trợ định vị GPS', 'warning');
      return;
    }

    this.showToast('Đang lấy vị trí GPS hiện tại...', 'info');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const latInput = document.getElementById('createLatitude');
        const lngInput = document.getElementById('createLongitude');
        const dispEl = document.getElementById('pickerCoordsDisplay');

        if (latInput) latInput.value = lat;
        if (lngInput) lngInput.value = lng;
        if (dispEl) dispEl.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;

        if (window.mapController && typeof window.mapController.initPickerMap === 'function') {
          window.mapController.initPickerMap('pickerMap', [lat, lng], (nLat, nLng) => {
            if (latInput) latInput.value = nLat;
            if (lngInput) lngInput.value = nLng;
            if (dispEl) dispEl.textContent = `${Number(nLat).toFixed(6)}, ${Number(nLng).toFixed(6)}`;
            this.checkNearbyDuplicateReports(nLat, nLng, 50);
          });
        }

        this.checkNearbyDuplicateReports(lat, lng, 50);
        this.showToast('Đã lấy vị trí GPS thành công', 'success');
      },
      (err) => {
        this.showToast(`Không thể lấy GPS: ${err.message || 'Vui lòng cấp quyền vị trí'}`, 'warning');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  // --- MODAL GỬI PHẢN ÁNH MỚI (Bắt buộc đăng nhập thật) ---
  openCreateModal() {
    if (!this.currentUser || !window.apiService.getToken()) {
      window.location.href = 'login.html';
      return;
    }

    const modal = document.getElementById('createReportModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const defaultCoords = [10.4535, 105.6308];
    window.mapController.initPickerMap('pickerMap', defaultCoords, (lat, lng) => {
      document.getElementById('createLatitude').value = lat;
      document.getElementById('createLongitude').value = lng;
      const dispEl = document.getElementById('pickerCoordsDisplay');
      if (dispEl) dispEl.textContent = `${Number(lat).toFixed(6)}, ${Number(lng).toFixed(6)}`;
      this.checkNearbyDuplicateReports(lat, lng, 50);
    });

    document.getElementById('createLatitude').value = defaultCoords[0].toFixed(6);
    document.getElementById('createLongitude').value = defaultCoords[1].toFixed(6);
    const dispEl = document.getElementById('pickerCoordsDisplay');
    if (dispEl) dispEl.textContent = `${defaultCoords[0].toFixed(6)}, ${defaultCoords[1].toFixed(6)}`;
    this.checkNearbyDuplicateReports(defaultCoords[0], defaultCoords[1], 50);
  }

  closeCreateModal() {
    const modal = document.getElementById('createReportModal');
    if (modal) modal.classList.add('hidden');
  }

  openFeedbackModal() {
    const modal = document.getElementById('feedbackModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');

    const nameInput = document.getElementById('feedbackName');
    const emailInput = document.getElementById('feedbackEmail');
    if (nameInput && this.currentUser?.full_name) nameInput.value = this.currentUser.full_name;
    if (emailInput && this.currentUser?.email) emailInput.value = this.currentUser.email;

    const aiResult = document.getElementById('feedbackAiResult');
    if (aiResult) aiResult.classList.add('hidden');

    if (this.currentUser && ['Cán bộ', 'Quản lý'].includes(this.currentUser.role)) {
      this.loadFeedbackInbox();
    }
  }

  openFeedbackChatPanel() {
    const panel = document.getElementById('feedbackChatPanel');
    const backdrop = document.getElementById('feedbackChatBackdrop');
    const toggle = document.getElementById('feedbackChatToggle');
    if (!panel || !backdrop || !toggle) return;

    panel.classList.remove('hidden');
    backdrop.classList.remove('hidden');
    toggle.setAttribute('aria-expanded', 'true');
    this.initializeFeedbackChat();
    document.getElementById('feedbackChatInput')?.focus();
  }

  closeFeedbackChatPanel() {
    document.getElementById('feedbackChatPanel')?.classList.add('hidden');
    document.getElementById('feedbackChatBackdrop')?.classList.add('hidden');
    document.getElementById('feedbackChatToggle')?.setAttribute('aria-expanded', 'false');
  }

  toggleFeedbackChatPanel() {
    const panel = document.getElementById('feedbackChatPanel');
    if (!panel) return;
    if (panel.classList.contains('hidden')) {
      this.openFeedbackChatPanel();
    } else {
      this.closeFeedbackChatPanel();
    }
  }

  initializeFeedbackChat() {
    const messages = document.getElementById('feedbackChatMessages');
    if (!messages || messages.dataset.initialized === 'true') return;
    messages.dataset.initialized = 'true';
    messages.innerHTML = `
      <div class="flex justify-start">
        <div class="max-w-[88%] rounded-2xl rounded-tl-md bg-sky-50 border border-sky-100 px-3.5 py-3 text-xs leading-relaxed text-slate-700">
          Xin chào! Bạn có thể hỏi tôi về thời tiết, môi trường, luật hoặc cách sử dụng website.
        </div>
      </div>`;
  }

  appendFeedbackChatMessage(role, content) {
    const messages = document.getElementById('feedbackChatMessages');
    if (!messages) return;
    const wrapper = document.createElement('div');
    wrapper.className = role === 'user' ? 'flex justify-end' : 'flex justify-start';
    const bubble = document.createElement('div');
    bubble.className = role === 'user'
      ? 'max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-sky-600 px-3.5 py-3 text-xs leading-relaxed text-white'
      : 'max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-tl-md bg-sky-50 border border-sky-100 px-3.5 py-3 text-xs leading-relaxed text-slate-700';
    bubble.textContent = content;
    bubble.classList.add('feedback-chat-record');
    bubble.dataset.role = role;
    bubble.dataset.content = content;
    wrapper.appendChild(bubble);
    messages.appendChild(wrapper);
    messages.scrollTop = messages.scrollHeight;
  }

  async handleFeedbackChatSubmit(event) {
    event.preventDefault();
    const input = document.getElementById('feedbackChatInput');
    const message = input?.value.trim();
    if (!message) return;

    this.appendFeedbackChatMessage('user', message);
    input.value = '';
    input.disabled = true;

    const messages = document.getElementById('feedbackChatMessages');
    const typing = document.createElement('div');
    typing.id = 'feedbackChatTyping';
    typing.className = 'flex justify-start';
    typing.innerHTML = '<div class="rounded-2xl rounded-tl-md bg-slate-100 px-4 py-3 text-xs text-slate-500">AI đang trả lời...</div>';
    messages?.appendChild(typing);
    if (messages) messages.scrollTop = messages.scrollHeight;

    const history = Array.from(messages?.querySelectorAll('.feedback-chat-record') || [])
      .slice(-10)
      .map(item => ({ role: item.dataset.role, content: item.dataset.content }));

    try {
      const result = await window.apiService.chatWithAi(message, history);
      document.getElementById('feedbackChatTyping')?.remove();
      this.appendFeedbackChatMessage('assistant', result.message);
    } catch (error) {
      document.getElementById('feedbackChatTyping')?.remove();
      this.appendFeedbackChatMessage('assistant', error.message || 'AI đang tạm thời không phản hồi.');
    } finally {
      input.disabled = false;
      input.focus();
    }
  }

  closeFeedbackModal() {
    const modal = document.getElementById('feedbackModal');
    if (modal) modal.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  async handleFeedbackSubmit(event) {
    event.preventDefault();
    const subject = document.getElementById('feedbackSubject')?.value.trim();
    const message = document.getElementById('feedbackMessage')?.value.trim();
    if (!subject || !message || message.length < 10) {
      this.showToast('Vui lòng nhập chủ đề và ít nhất 10 ký tự nội dung.', 'warning');
      return;
    }

    const button = document.getElementById('feedbackSubmitButton');
    if (button) {
      button.disabled = true;
      button.textContent = 'AI đang phân tích & lưu góp ý...';
    }

    try {
      const result = await window.apiService.submitFeedback({
        ho_ten: document.getElementById('feedbackName')?.value.trim(),
        email: document.getElementById('feedbackEmail')?.value.trim(),
        chu_de: subject,
        noi_dung: message
      });
      this.showToast(result.message || 'Đã gửi góp ý.', 'success');
      document.getElementById('feedbackForm')?.reset();

      const aiResult = document.getElementById('feedbackAiResult');
      if (result.ai && aiResult) {
        document.getElementById('feedbackAiSummary').textContent =
          `${result.ai.category || 'Góp ý'} • ${result.ai.severity || 'Tiêu chuẩn'}: ${result.ai.summary || 'Đã ghi nhận nội dung góp ý.'}`;
        document.getElementById('feedbackAiReply').textContent =
          result.ai.suggestedReply || 'Cảm ơn bạn đã gửi ý kiến. Chúng tôi sẽ xem xét và phản hồi sớm nhất có thể.';
        aiResult.classList.remove('hidden');
      }
      if (this.currentUser && ['Cán bộ', 'Quản lý'].includes(this.currentUser.role)) {
        await this.loadFeedbackInbox();
      }
    } catch (error) {
      this.showToast(error.message || 'Không thể gửi góp ý.', 'error');
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = 'Gửi góp ý';
      }
    }
  }

  escapeFeedbackHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  async loadFeedbackInbox() {
    const panel = document.getElementById('feedbackInboxPanel');
    const list = document.getElementById('feedbackInboxList');
    if (!panel || !list) return;
    panel.classList.remove('hidden');
    list.innerHTML = '<div class="text-xs text-slate-500">Đang tải hòm thư...</div>';
    try {
      const items = await window.apiService.getFeedbackInbox();
      if (!Array.isArray(items) || items.length === 0) {
        list.innerHTML = '<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">Chưa có góp ý nào.</div>';
        return;
      }
      list.innerHTML = items.map(item => `
        <article class="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h5 class="text-sm font-bold text-slate-900">${this.escapeFeedbackHtml(item.subject)}</h5>
              <p class="mt-0.5 text-[11px] text-slate-500">${this.escapeFeedbackHtml(item.name || 'Người dùng ẩn danh')} • ${this.escapeFeedbackHtml(item.category || 'Chưa phân loại')}</p>
            </div>
            <span class="shrink-0 px-2 py-1 rounded-full ${item.status === 'Đã phản hồi' ? 'bg-emerald-100 text-emerald-700' : item.status === 'Mới' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'} text-[10px] font-bold">${this.escapeFeedbackHtml(item.status)}</span>
          </div>
          <p class="text-xs text-slate-700 leading-relaxed">${this.escapeFeedbackHtml(item.message)}</p>
          ${item.ai_summary ? `<p class="text-[11px] text-sky-700 bg-sky-50 rounded-lg p-2">✨ ${this.escapeFeedbackHtml(item.ai_summary)}</p>` : ''}
          <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
            <select id="feedbackStatus_${item.id}" class="w-full px-2 py-2 rounded-lg border border-slate-300 text-xs">
              ${['Mới', 'Đang xem', 'Đã phản hồi', 'Đã lưu trữ'].map(status => `<option ${status === item.status ? 'selected' : ''}>${status}</option>`).join('')}
            </select>
            <button type="button" onclick="window.app.updateFeedbackStatus(${item.id})" class="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold">Cập nhật</button>
          </div>
        </article>
      `).join('');
    } catch (error) {
      list.innerHTML = `<div class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">${this.escapeFeedbackHtml(error.message)}</div>`;
    }
  }

  async updateFeedbackStatus(id) {
    const select = document.getElementById(`feedbackStatus_${id}`);
    if (!select) return;
    try {
      await window.apiService.updateFeedbackStatus(id, select.value);
      this.showToast('Đã cập nhật trạng thái góp ý.', 'success');
      await this.loadFeedbackInbox();
    } catch (error) {
      this.showToast(error.message || 'Không thể cập nhật góp ý.', 'error');
    }
  }

  async handleCreateReportSubmit(e) {
    e.preventDefault();

    const title = document.getElementById('createTitle').value.trim();
    const pollution_type_id = document.getElementById('createPollutionType').value;
    const severity_level = document.getElementById('createSeverity').value;
    const address_text = document.getElementById('createAddress').value.trim();
    const latitude = document.getElementById('createLatitude').value;
    const longitude = document.getElementById('createLongitude').value;
    const description = document.getElementById('createDescription').value.trim();
    const image_url = document.getElementById('createImageUrl').value.trim();

    if (!title || !address_text) {
      this.showToast('Vui lòng điền đầy đủ tiêu đề và địa chỉ phản ánh!', 'warning');
      return;
    }

    try {
      const res = await window.apiService.createReport({
        title,
        pollution_type_id,
        severity_level,
        address_text,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        description,
        image_url: image_url || undefined
      });

      this.showToast(res.message || 'Gửi phản ánh thành công!', 'success');
      this.closeCreateModal();
      document.getElementById('createReportForm').reset();

      await this.refreshData();

      if (res.reportId) {
        this.switchTab('map');
        window.mapController.flyToReport(latitude, longitude);
      }
    } catch (err) {
      this.showToast(err.message || 'Lỗi khi gửi phản ánh', 'error');
    }
  }

  logout() {
    window.apiService.logout();
    this.showToast('Đã đăng xuất tài khoản', 'info');
  }

  // --- CHUYỂN HƯỚNG SANG TRANG ĐĂNG NHẬP RIÊNG ---
  openAuthModal() {
    window.location.href = 'login.html';
  }

  setPresetPhoto(url) {
    const input = document.getElementById('createImageUrl');
    if (input) {
      input.value = url;
      this.showToast('Đã chọn hình ảnh mẫu hiện trường', 'info');
    }
  }

  // --- THÔNG BÁO NỔI (TOAST) ---
  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const colors = {
      success: { bg: 'bg-emerald-600', icon: 'M5 13l4 4L19 7' },
      error: { bg: 'bg-rose-600', icon: 'M6 18L18 6M6 6l12 12' },
      warning: { bg: 'bg-amber-600', icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' },
      info: { bg: 'bg-slate-800', icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' }
    };

    const config = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.className = `eco-toast flex items-center gap-3 p-3.5 text-white rounded-xl shadow-lg ${config.bg} text-sm font-medium`;
    toast.innerHTML = `
      <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${config.icon}"></path>
      </svg>
      <span class="flex-1">${message}</span>
      <button onclick="this.parentElement.remove()" class="text-white/80 hover:text-white text-lg leading-none">&times;</button>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 4000);
  }
}

window.app = new EcoApp();
document.addEventListener('DOMContentLoaded', () => {
  window.app.init();
});