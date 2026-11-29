/**
- Bộ điều khiển Bản đồ số (map.js - Leaflet & OpenStreetMap)
- Trực quan hóa tọa độ các điểm nóng ô nhiễm tại TP. Cao Lãnh
- Tương tác click xem thông tin và chọn tọa độ ghim điểm phản ánh mới
 */

class MapController {
  constructor() {
    this.map = null;
    this.markersLayer = null;
    this.heatmapLayer = null;
    this.heatmapEnabled = true;
    this.lastReports = [];
    this.selectedWard = '';
    this.pickerMap = null;
    this.pickerMarker = null;
    this.defaultCenter = [10.4535, 105.6308]; // Trung tâm TP. Cao Lãnh
    this.defaultZoom = 14;

    // Tâm tọa độ tham chiếu các Phường/Xã khu vực TP. Cao Lãnh
    this.caoLanhWards = {
      'Phường 1': { center: [10.4562, 105.6318], zoom: 15 },
      'Phường 2': { center: [10.4585, 105.6265], zoom: 15 },
      'Phường 3': { center: [10.4518, 105.6245], zoom: 15 },
      'Phường 4': { center: [10.4492, 105.6335], zoom: 15 },
      'Phường 6': { center: [10.4638, 105.6362], zoom: 15 },
      'Phường 11': { center: [10.4445, 105.6412], zoom: 15 },
      'Mỹ Phú': { center: [10.4685, 105.6440], zoom: 14 },
      'Mỹ Tân': { center: [10.4410, 105.6165], zoom: 14 },
      'Tân Thuận Tây': { center: [10.4350, 105.6340], zoom: 14 },
      'Tân Thuận Đông': { center: [10.4280, 105.6490], zoom: 14 },
      'Hòa An': { center: [10.4740, 105.6180], zoom: 14 },
      'Tịnh Thới': { center: [10.4310, 105.6050], zoom: 14 }
    };
  }

  initMainMap(containerId = 'mainMap') {
    const el = document.getElementById(containerId);
    if (!el || this.map) return;

    this.map = L.map(containerId, {
      center: this.defaultCenter,
      zoom: this.defaultZoom,
      zoomControl: true,
      scrollWheelZoom: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);

    this.heatmapLayer = L.layerGroup().addTo(this.map);
    this.markersLayer = L.layerGroup().addTo(this.map);

    this.ensureMapControls();
  }

  ensureMapControls() {
    if (!this.map || this.map._ecoCustomControlsAdded) return;
    this.map._ecoCustomControlsAdded = true;

    const control = L.control({ position: 'topright' });
    control.onAdd = () => {
      const box = L.DomUtil.create('div', 'bg-white/95 backdrop-blur-sm p-2 rounded-xl shadow-md border border-slate-200 text-xs flex flex-col gap-1.5');
      L.DomEvent.disableClickPropagation(box);

      const heatBtn = L.DomUtil.create('button', 'px-2.5 py-1.5 rounded-lg font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors text-left', box);
      heatBtn.type = 'button';
      heatBtn.id = 'mapToggleHeatmapBtn';
      heatBtn.textContent = '🔥 Bản đồ nhiệt: Bật';
      heatBtn.onclick = () => this.toggleHeatmap();

      return box;
    };
    control.addTo(this.map);

    const wardSelect = document.getElementById('filterWard');
    if (wardSelect && !wardSelect.dataset.bound) {
      wardSelect.dataset.bound = '1';
      wardSelect.addEventListener('change', (e) => {
        this.filterByWard(e.target.value);
      });
    }
  }

  toggleHeatmap(forceState = null) {
    this.heatmapEnabled = typeof forceState === 'boolean' ? forceState : !this.heatmapEnabled;
    const btn = document.getElementById('mapToggleHeatmapBtn');
    if (btn) {
      btn.textContent = this.heatmapEnabled ? '🔥 Bản đồ nhiệt: Bật' : '🔥 Bản đồ nhiệt: Tắt';
      btn.className = this.heatmapEnabled
        ? 'px-2.5 py-1.5 rounded-lg font-bold bg-rose-600 text-white hover:bg-rose-700 transition-colors text-left'
        : 'px-2.5 py-1.5 rounded-lg font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors text-left';
    }
    this.renderHeatmap(this.getFilteredReports(this.lastReports));
  }

  getSeverityWeight(severity) {
    switch (severity) {
      case 'Khẩn cấp':
      case 'CRITICAL':
        return { radius: 420, opacity: 0.28, color: '#dc2626' };
      case 'Nghiêm trọng':
      case 'HIGH':
        return { radius: 320, opacity: 0.22, color: '#ea580c' };
      case 'Trung bình':
      case 'MEDIUM':
        return { radius: 220, opacity: 0.16, color: '#d97706' };
      case 'Thấp':
      case 'LOW':
      default:
        return { radius: 150, opacity: 0.12, color: '#16a34a' };
    }
  }

  renderHeatmap(reports = []) {
    if (!this.map || !this.heatmapLayer) return;
    this.heatmapLayer.clearLayers();
    if (!this.heatmapEnabled) return;

    reports.forEach(r => {
      if (!r.latitude || !r.longitude) return;
      const lat = parseFloat(r.latitude);
      const lng = parseFloat(r.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const w = this.getSeverityWeight(r.severity_level);
      L.circle([lat, lng], {
        radius: w.radius,
        color: w.color,
        weight: 1,
        opacity: 0.35,
        fillColor: w.color,
        fillOpacity: w.opacity,
        interactive: false
      }).addTo(this.heatmapLayer);
    });
  }

  getFilteredReports(reports = []) {
    if (!this.selectedWard) return reports;
    const key = this.selectedWard.toLowerCase().trim();
    return reports.filter(r => {
      const addr = (r.address_text || '').toLowerCase();
      const ward = (r.ward || r.district || '').toLowerCase();
      return addr.includes(key) || ward.includes(key);
    });
  }

  filterByWard(wardName = '') {
    this.selectedWard = wardName || '';
    const filtered = this.renderMarkers(this.lastReports, { skipFitBounds: false });

    if (this.selectedWard && this.caoLanhWards[this.selectedWard] && this.map) {
      const info = this.caoLanhWards[this.selectedWard];
      this.map.flyTo(info.center, info.zoom, { duration: 0.9 });
    }

    if (window.app && typeof window.app.onWardFilterChanged === 'function') {
      window.app.onWardFilterChanged(this.selectedWard, filtered);
    }
    return filtered;
  }

  getSeverityColor(severity) {
    switch (severity) {
      case 'Khẩn cấp':
      case 'CRITICAL':
        return { bg: '#dc2626', border: '#991b1b', text: 'Khẩn cấp' };
      case 'Nghiêm trọng':
      case 'HIGH':
        return { bg: '#ea580c', border: '#c2410c', text: 'Nghiêm trọng' };
      case 'Trung bình':
      case 'MEDIUM':
        return { bg: '#d97706', border: '#b45309', text: 'Trung bình' };
      case 'Thấp':
      case 'LOW':
      default:
        return { bg: '#16a34a', border: '#15803d', text: 'Thấp' };
    }
  }

  getStatusBadgeClass(status) {
    switch (status) {
      case 'Chờ tiếp nhận':
      case 'PENDING':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Đã tiếp nhận':
      case 'ACCEPTED':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Đã xác minh':
      case 'VERIFIED':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Đang xử lý':
      case 'PROCESSING':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Hoàn thành':
      case 'COMPLETED':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Từ chối':
      case 'REJECTED':
        return 'bg-rose-100 text-rose-800 border-rose-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  }

  getStatusText(status) {
    const map = {
      PENDING: 'Chờ tiếp nhận',
      ACCEPTED: 'Đã tiếp nhận',
      VERIFIED: 'Đã xác minh',
      PROCESSING: 'Đang xử lý',
      COMPLETED: 'Hoàn thành',
      REJECTED: 'Từ chối'
    };
    return map[status] || status || 'Chờ tiếp nhận';
  }

  renderMarkers(reports = [], options = {}) {
    this.lastReports = Array.isArray(reports) ? reports : [];
    const visibleReports = this.getFilteredReports(this.lastReports);

    if (!this.map || !this.markersLayer) return visibleReports;
    this.markersLayer.clearLayers();
    this.renderHeatmap(visibleReports);

    const bounds = [];

    visibleReports.forEach(r => {
      if (!r.latitude || !r.longitude) return;

      const lat = parseFloat(r.latitude);
      const lng = parseFloat(r.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;
      bounds.push([lat, lng]);

      const colors = this.getSeverityColor(r.severity_level);

      const iconHtml = `
        <div class="custom-map-marker" style="--marker-color: ${colors.bg}; --marker-border: ${colors.border}">
          <div class="marker-pulse"></div>
          <div class="marker-pin">
            <span class="marker-inner-dot"></span>
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'eco-map-div-icon',
        html: iconHtml,
        iconSize: [32, 42],
        iconAnchor: [16, 42],
        popupAnchor: [0, -38]
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      const thumbHtml = r.thumbnail
        ? `<div class="popup-thumb" style="background-image: url('${r.thumbnail}')"></div>`
        : '';

      const popupHtml = `
        <div class="eco-popup-card">
          ${thumbHtml}
          <div class="p-3">
            <div class="flex items-center gap-1.5 mb-1.5 flex-wrap">
              <span class="px-2 py-0.5 text-xs font-semibold rounded-full ${this.getStatusBadgeClass(r.status)}">
                ${this.getStatusText(r.status)}
              </span>
              <span class="px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-700">
                ${r.pollution_type_name || 'Ô nhiễm'}
              </span>
              <span class="px-2 py-0.5 text-xs font-bold rounded-full text-white" style="background-color: ${colors.bg}">
                ${colors.text}
              </span>
            </div>
            <h4 class="font-bold text-sm text-slate-800 line-clamp-2 leading-snug mb-1">
              ${r.title}
            </h4>
            <p class="text-xs text-slate-500 flex items-start gap-1 mb-2">
              <svg class="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              <span>${r.address_text || 'Chưa có địa chỉ cụ thể'}</span>
            </p>
            <button onclick="window.app.openReportDetail(${r.id})"
              class="w-full mt-1 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-medium py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-sm">
              <span>Xem chi tiết hồ sơ</span>
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, { maxWidth: 280, className: 'eco-leaflet-popup' });
      this.markersLayer.addLayer(marker);
    });

    if (!options.skipFitBounds && bounds.length > 0 && !this.selectedWard) {
      this.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }

    return visibleReports;
  }

  flyToReport(latitude, longitude) {
    if (!this.map || !latitude || !longitude) return;
    this.map.flyTo([parseFloat(latitude), parseFloat(longitude)], 16, {
      duration: 1.2
    });
  }

  // --- BẢN ĐỒ CHỌN TỌA ĐỘ KHI GỬI PHẢN ÁNH ---
  initPickerMap(containerId = 'pickerMap', initialCoords = [10.4535, 105.6308], onPickCallback = null) {
    const el = document.getElementById(containerId);
    if (!el) return;

    if (this.pickerMap) {
      this.pickerMap.remove();
      this.pickerMap = null;
    }

    this.pickerMap = L.map(containerId, {
      center: initialCoords,
      zoom: 14,
      scrollWheelZoom: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.pickerMap);

    this.pickerMarker = L.marker(initialCoords, { draggable: true }).addTo(this.pickerMap);

    const updateCoords = (lat, lng) => {
      const display = document.getElementById('pickerCoordsDisplay');
      if (display) display.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
      if (onPickCallback) {
        onPickCallback(lat.toFixed(6), lng.toFixed(6));
      }
    };

    updateCoords(initialCoords[0], initialCoords[1]);

    this.pickerMarker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      updateCoords(pos.lat, pos.lng);
    });

    this.pickerMap.on('click', (e) => {
      this.pickerMarker.setLatLng(e.latlng);
      updateCoords(e.latlng.lat, e.latlng.lng);
    });

    setTimeout(() => {
      if (this.pickerMap) this.pickerMap.invalidateSize();
    }, 300);
  }

  setPickerLocation(lat, lng) {
    if (this.pickerMap && this.pickerMarker) {
      const pos = [parseFloat(lat), parseFloat(lng)];
      this.pickerMarker.setLatLng(pos);
      this.pickerMap.setView(pos, 15);
    }
  }
}

window.mapController = new MapController();