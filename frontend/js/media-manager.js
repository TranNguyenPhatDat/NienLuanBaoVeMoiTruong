// Quản lý Video YouTube, Tin tức báo chí & Chức năng đăng/quản lý nội dung của Admin
const DEFAULT_YOUTUBE_VIDEOS = [
  {
    id: 'IYkZpuux51M',
    title: 'Khắc phục ô nhiễm môi trường ở TP. Cao Lãnh | THDT',
    channel: 'Truyền Hình Đồng Tháp',
    duration: '00:51'
  },
  {
    id: 'gAZORXzjlZI',
    title: 'Huyện Cao Lãnh: Phản hồi về ô nhiễm tại Rạch Ông Ấu | THDT',
    channel: 'Truyền Hình Đồng Tháp',
    duration: '01:15'
  },
  {
    id: 'YB5nnPyeESw',
    title: 'Người thầm lặng vì môi trường xanh, sạch TP Cao Lãnh | THDT',
    channel: 'Truyền Hình Đồng Tháp',
    duration: '04:12'
  },
  {
    id: '5LStLeoiH4s',
    title: 'Hàng loạt bãi rác gây ô nhiễm môi trường | VTV24',
    channel: 'VTV24',
    duration: '02:00'
  },
  {
    id: '94CoJtVPGaE',
    title: 'Video tuyên truyền: Bảo vệ môi trường',
    channel: 'Hoan Nguyễn',
    duration: '02:25'
  }
];

const STORAGE_KEYS = {
  ADMIN_VIDEOS: 'mtxanh_admin_videos_v1',
  ADMIN_ARTICLES: 'mtxanh_admin_articles_v1',
  ENVIRONMENT_NEWS: 'mtxanh_environment_news_v1'
};

const ENV_INCLUDE_KEYWORDS = [
  // Địa bàn ưu tiên: Đồng Tháp & khu vực lân cận / trong nước
  'đồng tháp', 'cao lãnh', 'sa đéc', 'hồng ngự', 'tam nông', 'tháp mười',
  'lấp vò', 'lai vung', 'thanh bình', 'châu thành', 'tân hồng',
  'đồng bằng sông cửu long', 'miền tây', 'việt nam', 'trong nước',

  // Từ khóa ô nhiễm & bảo vệ môi trường
  'ô nhiễm', 'môi trường', 'rác thải', 'rác sinh hoạt', 'bãi rác', 'xả rác',
  'nước thải', 'kênh rạch', 'sông tiền', 'sông hậu', 'nguồn nước', 'nước sạch',
  'khí thải', 'khói bụi', 'bụi mịn', 'pm2.5', 'chất lượng không khí', 'aqi',
  'đốt rác', 'mùi hôi', 'tiếng ồn', 'chất thải nguy hại', 'phân loại rác',
  'tái chế', 'sạt lở', 'xâm nhập mặn', 'biến đổi khí hậu', 'rừng tràm',
  'bảo tồn', 'tài nguyên môi trường', 'tn&mt', 'xử phạt môi trường'
];

const ENV_EXCLUDE_KEYWORDS = [
  'đại học tinh hoa', 'tuyển sinh', 'điểm chuẩn', 'bầu cử', 'quốc hội',
  'thủ tướng', 'tổng bí thư', 'chủ tịch nước', 'ngoại giao', 'quốc tế',
  'chiến sự', 'chứng khoán', 'tỷ giá', 'bóng đá', 'showbiz', 'giải trí',
  'hoa hậu', 'thời trang', 'ngộ độc thực phẩm',
  'kỷ luật', 'nguyên lãnh đạo', 'kiểm tra trung ương', 'ban bí thư',
  'bổ nhiệm', 'khởi tố', 'bắt tạm giam', 'sơn la', 'hải dương'
];

function isRelevantEnvNews(article) {
  const title = (article?.title || '').toLowerCase();
  const summary = (article?.summary || article?.description || '').toLowerCase();
  const content = `${title} ${summary}`;

  const hasExcluded = ENV_EXCLUDE_KEYWORDS.some(kw => content.includes(kw));
  if (hasExcluded) return false;

  const envCoreWords = [
    'ô nhiễm', 'rác thải', 'rác sinh hoạt', 'bãi rác', 'xả rác', 'phân loại rác',
    'nước thải', 'khí thải', 'khói bụi', 'bụi mịn', 'kênh rạch', 'nguồn nước',
    'tái chế', 'sạt lở', 'xâm nhập mặn', 'biến đổi khí hậu', 'rừng tràm',
    'chất lượng không khí', 'mùi hôi', 'tiếng ồn', 'xử phạt môi trường'
  ];
  const matchesEnv = envCoreWords.some(kw => content.includes(kw));
  const matchesScope = ENV_INCLUDE_KEYWORDS.some(kw => content.includes(kw));
  return matchesEnv && matchesScope;
}

function scoreEnvNewsPriority(article) {
  const text = `${article?.title || ''} ${article?.summary || article?.description || ''}`.toLowerCase();
  let score = 0;

  const dongThapPlaces = [
    'đồng tháp', 'cao lãnh', 'sa đéc', 'hồng ngự', 'tháp mười',
    'tam nông', 'lấp vò', 'lai vung', 'thanh bình', 'châu thành', 'tân hồng'
  ];
  if (dongThapPlaces.some(p => text.includes(p))) score += 100;
  if (text.includes('đồng bằng sông cửu long') || text.includes('miền tây')) score += 50;
  if (text.includes('ô nhiễm')) score += 25;

  return score;
}

function filterAndRankEnvironmentNews(articles = []) {
  if (!Array.isArray(articles)) return [];
  return articles
    .filter(isRelevantEnvNews)
    .sort((a, b) => scoreEnvNewsPriority(b) - scoreEnvNewsPriority(a));
}

const FALLBACK_ENVIRONMENT_NEWS = [
  {
    source: 'Báo Đồng Tháp',
    title: 'Đồng Tháp: Hoàn thành công trình khắc phục sạt lở sông Tiền hơn 18,8 tỷ đồng tại phường Cao Lãnh',
    link: 'https://baodongthap.vn/dong-thap-hoan-thanh-cong-trinh-khac-phuc-sat-lo-song-tien-hon-18-8-ty-dong-a247380.html',
    summary: 'Tuyến kè thuộc ô bao tiểu vùng TTĐ2 (khóm Đông Hòa, phường Cao Lãnh) hoàn thành giúp bảo vệ bờ sông Tiền, ngăn triều cường và giữ ổn định nguồn nước dân sinh.',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80',
    pubDate: '2026-11-19T00:00:00+07:00'
  },
  {
    source: 'Báo Đồng Tháp',
    title: 'Cảnh báo nguy cơ thiếu nước ngọt trên lưu vực sông Cửu Long mùa cạn 2026 - 2027',
    link: 'https://baodongthap.vn/canh-bao-nguy-co-thieu-nuoc-ngot-tren-luu-vuc-song-cuu-long-a247456.html',
    summary: 'Bộ NN&MT nhận định nguồn nước lưu vực sông Cửu Long mùa cạn có nguy cơ thiếu hụt, đề nghị các địa phương chủ động giải pháp bảo vệ nguồn nước cấp sinh hoạt.',
    image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&q=80',
    pubDate: '2026-11-21T00:00:00+07:00'
  },
  {
    source: 'Báo Đồng Tháp',
    title: 'Đồng Tháp: Các xã đảm bảo tốt việc thu gom rác thải sinh hoạt',
    link: 'https://baodongthap.vn/dong-thap-cac-xa-dam-bao-tot-viec-thu-gom-rac-thai-sinh-hoat-a124136.html',
    summary: 'Tỉnh Đồng Tháp tăng cường kiểm soát công tác thu gom, vận chuyển và xử lý rác thải sinh hoạt tại các bãi chôn lấp lớn như Mỏ Thét (phường Cao Lãnh).',
    image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&q=80'
  }
];

const MAX_CACHED_ENVIRONMENT_NEWS = 100;

function mergeEnvironmentNews(previousArticles = [], newArticles = []) {
  const seenLinks = new Set();
  const merged = [];

  for (const article of [...newArticles, ...previousArticles]) {
    if (!article || typeof article.title !== 'string' || typeof article.link !== 'string') continue;
    const link = article.link.trim();
    if (!link || seenLinks.has(link)) continue;
    seenLinks.add(link);
    merged.push(article);
  }

  return filterAndRankEnvironmentNews(merged).slice(0, MAX_CACHED_ENVIRONMENT_NEWS);
}

function getCachedEnvironmentNews() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.ENVIRONMENT_NEWS) || '[]');
    return mergeEnvironmentNews(FALLBACK_ENVIRONMENT_NEWS, Array.isArray(stored) ? stored : []);
  } catch {
    return [...FALLBACK_ENVIRONMENT_NEWS];
  }
}

let RSS_NEWS_ARTICLES = getCachedEnvironmentNews();
let CURRENT_TOPIC_FILTER = 'ALL';
let EDITING_ARTICLE_ID = null;

function isCurrentUserAdmin() {
  return typeof getNormalizedRoleType === 'function' && getNormalizedRoleType() === 'admin';
}

function getStoredVideos() {
  try {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_VIDEOS) || '[]');
    return Array.isArray(custom) ? [...custom, ...DEFAULT_YOUTUBE_VIDEOS] : [...DEFAULT_YOUTUBE_VIDEOS];
  } catch {
    return [...DEFAULT_YOUTUBE_VIDEOS];
  }
}

function getStoredAdminArticles() {
  try {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_ARTICLES) || '[]');
    return Array.isArray(custom) ? custom : [];
  } catch {
    return [];
  }
}

function extractYouTubeId(input) {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : '';
}

function renderYouTubePlaylist() {
  const container = document.getElementById('youtubePlaylistContainer');
  if (!container) return;

  const videos = getStoredVideos();
  const isAdmin = isCurrentUserAdmin();
  const customIds = new Set(getStoredAdminVideosOnly().map(v => v.id));

  container.innerHTML = videos.map((vid) => {
    const safeTitle = String(vid.title || '').replace(/'/g, "\\'");
    const canDelete = isAdmin && customIds.has(vid.id);

    return `
      <div class="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-emerald-500/60 flex items-center gap-3 transition-all group">
        <div onclick="selectYouTubeVideo('${vid.id}', '${safeTitle}')" class="cursor-pointer flex items-center gap-3 flex-1 min-w-0">
          <div class="relative w-24 h-14 rounded-lg overflow-hidden bg-slate-950 shrink-0">
            <img src="https://img.youtube.com/vi/${vid.id}/mqdefault.jpg" alt="${vid.title}" class="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform">
            <span class="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-bold text-white">${vid.duration || 'Mới'}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-[10px] font-semibold text-emerald-400">${vid.channel || 'MT Xanh'}</div>
            <h4 class="text-xs font-bold text-slate-100 group-hover:text-emerald-300 line-clamp-2 leading-snug mt-0.5">
              ${vid.title}
            </h4>
          </div>
        </div>
        ${canDelete ? `
          <button onclick="deleteAdminVideo('${vid.id}')" title="Xóa video đã thêm" class="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-600 text-rose-200 hover:text-white text-[10px] font-bold shrink-0">
            Xóa
          </button>
        ` : ''}
      </div>
    `;
  }).join('');
}

function getStoredAdminVideosOnly() {
  try {
    const custom = JSON.parse(localStorage.getItem(STORAGE_KEYS.ADMIN_VIDEOS) || '[]');
    return Array.isArray(custom) ? custom : [];
  } catch {
    return [];
  }
}

function selectYouTubeVideo(videoId, title) {
  const player = document.getElementById('youtubeMainPlayer');
  const titleEl = document.getElementById('youtubeCurrentTitle');
  const watchBtn = document.getElementById('youtubeWatchDirectBtn');

  if (player) player.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  if (titleEl) titleEl.textContent = title;
  if (watchBtn) watchBtn.href = `https://www.youtube.com/watch?v=${videoId}`;
}

function syncArticleFormSubmitButton() {
  const form = document.getElementById('adminAddArticleForm');
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) {
    submitBtn.textContent = EDITING_ARTICLE_ID ? 'Lưu chỉnh sửa bài viết' : 'Đăng bài báo';
  }

  let cancelBtn = document.getElementById('cancelEditArticleBtn');
  if (EDITING_ARTICLE_ID && submitBtn && !cancelBtn) {
    cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'cancelEditArticleBtn';
    cancelBtn.textContent = 'Hủy sửa';
    cancelBtn.className = 'ml-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700';
    cancelBtn.onclick = () => {
      EDITING_ARTICLE_ID = null;
      form.reset();
      syncArticleFormSubmitButton();
    };
    submitBtn.insertAdjacentElement('afterend', cancelBtn);
  } else if (!EDITING_ARTICLE_ID && cancelBtn) {
    cancelBtn.remove();
  }
}

function openAdminMediaModal(defaultTab = 'article') {
  const modal = document.getElementById('adminMediaModal');
  if (!modal) return;
  if (defaultTab !== 'article') {
    EDITING_ARTICLE_ID = null;
  }
  syncArticleFormSubmitButton();
  modal.classList.remove('hidden');
  switchAdminMediaFormTab(defaultTab);
}

function closeAdminMediaModal() {
  const modal = document.getElementById('adminMediaModal');
  if (modal) modal.classList.add('hidden');
  EDITING_ARTICLE_ID = null;
  document.getElementById('adminAddArticleForm')?.reset();
  syncArticleFormSubmitButton();
}

function startEditAdminArticle(articleId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const list = getStoredAdminArticles();
  const target = list.find(item => item.id === articleId);
  if (!target) return;

  EDITING_ARTICLE_ID = articleId;
  openAdminMediaModal('article');

  const titleInput = document.getElementById('adminNewsTitle');
  const sourceInput = document.getElementById('adminNewsSource');
  const categoryInput = document.getElementById('adminNewsCategory');
  const linkInput = document.getElementById('adminNewsLink');
  const imageInput = document.getElementById('adminNewsImage');
  const summaryInput = document.getElementById('adminNewsSummary');

  if (titleInput) titleInput.value = target.title || '';
  if (sourceInput) sourceInput.value = target.source || 'Bản tin MT Xanh';
  if (categoryInput) {
    categoryInput.value = target.categoryKey
      ? `${target.categoryKey}:${target.subcategoryKey || ''}`
      : '';
  }
  if (linkInput) linkInput.value = target.link || '#';
  if (imageInput) imageInput.value = target.image || './images/logonienluan.jpg';
  if (summaryInput) summaryInput.value = target.summary || '';

  syncArticleFormSubmitButton();
}

function deleteAdminArticle(articleId, event) {
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  const nextList = getStoredAdminArticles().filter(item => item.id !== articleId);
  localStorage.setItem(STORAGE_KEYS.ADMIN_ARTICLES, JSON.stringify(nextList));

  if (EDITING_ARTICLE_ID === articleId) {
    EDITING_ARTICLE_ID = null;
    document.getElementById('adminAddArticleForm')?.reset();
    syncArticleFormSubmitButton();
  }

  rebuildCombinedNewsAndRender();

  if (window.app && typeof window.app.showToast === 'function') {
    window.app.showToast('Đã xóa bài báo', 'success');
  }
}

function switchAdminMediaFormTab(tab) {
  const articleBox = document.getElementById('adminArticleFormBox');
  const videoBox = document.getElementById('adminVideoFormBox');
  const btnArticle = document.getElementById('tabAdminAddArticle');
  const btnVideo = document.getElementById('tabAdminAddVideo');

  if (articleBox) articleBox.classList.toggle('hidden', tab !== 'article');
  if (videoBox) videoBox.classList.toggle('hidden', tab !== 'video');

  if (btnArticle) {
    btnArticle.className = tab === 'article'
      ? 'px-3.5 py-1.5 rounded-lg text-xs font-bold bg-eco-700 text-white'
      : 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600';
  }
  if (btnVideo) {
    btnVideo.className = tab === 'video'
      ? 'px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 text-white'
      : 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-600';
  }
}

function handleAdminAddArticleSubmit(event) {
  event.preventDefault();
  const title = (document.getElementById('adminNewsTitle')?.value || '').trim();
  const source = (document.getElementById('adminNewsSource')?.value || 'Bản tin MT Xanh').trim();
  const categoryValue = document.getElementById('adminNewsCategory')?.value || '';
  const [categoryKey, subcategoryKey = ''] = categoryValue.split(':');
  const link = (document.getElementById('adminNewsLink')?.value || '#').trim();
  const image = (document.getElementById('adminNewsImage')?.value || './images/logonienluan.jpg').trim();
  const summary = (document.getElementById('adminNewsSummary')?.value || '').trim();

  if (!title) return;
  if (!categoryKey) {
    window.app?.showToast('Vui lòng chọn chuyên mục bài viết.', 'warning');
    return;
  }

  const list = getStoredAdminArticles();
  const wasEditing = Boolean(EDITING_ARTICLE_ID);

  if (EDITING_ARTICLE_ID) {
    const idx = list.findIndex(item => item.id === EDITING_ARTICLE_ID);
    if (idx !== -1) {
      list[idx] = {
        ...list[idx],
        title,
        source,
        categoryKey,
        subcategoryKey,
        link: link || '#newsFeedSection',
        image: image || './images/logonienluan.jpg',
        summary,
        pubDate: new Date().toISOString(),
        isAdminAdded: true
      };
    }
  } else {
    list.unshift({
      id: 'admin-news-' + Date.now(),
      title,
      source,
      categoryKey,
      subcategoryKey,
      link: link || '#newsFeedSection',
      image: image || './images/logonienluan.jpg',
      summary,
      pubDate: new Date().toISOString(),
      isAdminAdded: true
    });
  }

  localStorage.setItem(STORAGE_KEYS.ADMIN_ARTICLES, JSON.stringify(list));
  EDITING_ARTICLE_ID = null;
  document.getElementById('adminAddArticleForm')?.reset();
  syncArticleFormSubmitButton();
  closeAdminMediaModal();
  rebuildCombinedNewsAndRender();

  if (window.app && typeof window.app.showToast === 'function') {
    window.app.showToast(
      wasEditing ? 'Đã cập nhật chỉnh sửa bài báo' : 'Đã đăng bài báo môi trường mới cho người dân',
      'success'
    );
  }
}

function handleAdminAddVideoSubmit(event) {
  event.preventDefault();
  const rawLink = document.getElementById('adminVideoUrl')?.value || '';
  const videoId = extractYouTubeId(rawLink);
  const title = (document.getElementById('adminVideoTitle')?.value || '').trim();
  const channel = (document.getElementById('adminVideoChannel')?.value || 'Truyền Hình Đồng Tháp').trim();
  const duration = (document.getElementById('adminVideoDuration')?.value || 'Mới').trim();
  const categoryValue = document.getElementById('adminVideoCategory')?.value || '';
  const [categoryKey, subcategoryKey = ''] = categoryValue.split(':');

  if (!videoId) {
    alert('Link hoặc ID YouTube chưa hợp lệ. Hãy dán link dạng https://www.youtube.com/watch?v=... hoặc mã 11 ký tự.');
    return;
  }
  if (!title) return;
  if (!categoryKey) {
    window.app?.showToast('Vui lòng chọn chuyên mục video.', 'warning');
    return;
  }

  const list = getStoredAdminVideosOnly();
  list.unshift({
    id: videoId,
    title,
    channel,
    duration: duration || 'Mới',
    categoryKey,
    subcategoryKey
  });
  localStorage.setItem(STORAGE_KEYS.ADMIN_VIDEOS, JSON.stringify(list));

  document.getElementById('adminAddVideoForm')?.reset();
  closeAdminMediaModal();
  renderYouTubePlaylist();
  selectYouTubeVideo(videoId, title);

  if (window.app && typeof window.app.showToast === 'function') {
    window.app.showToast('Đã thêm video YouTube mới vào chuyên mục', 'success');
  }
}

function deleteAdminVideo(videoId) {
  const list = getStoredAdminVideosOnly().filter(v => v.id !== videoId);
  localStorage.setItem(STORAGE_KEYS.ADMIN_VIDEOS, JSON.stringify(list));
  renderYouTubePlaylist();
}

function getNewsCandidateUrls() {
  const candidates = [];
  const isLocalStaticFrontend = window.location
    && ['localhost', '127.0.0.1'].includes(window.location.hostname)
    && window.location.port === '3000';

  if (window.API_CONFIG && window.API_CONFIG.BASE_URL) {
    candidates.push(`${window.API_CONFIG.BASE_URL.replace(/\/$/, '')}/news`);
  }
  if (!isLocalStaticFrontend && window.location && window.location.origin && window.location.origin.startsWith('http')) {
    candidates.push(`${window.location.origin}/api/v1/news`);
  }
  if (window.ECO_BACKEND_ORIGIN) {
    candidates.push(`${window.ECO_BACKEND_ORIGIN}/api/v1/news`);
  }
  return [...new Set(candidates)];
}

async function loadRealNewsFromBackend(showToast = false) {
  const updatedBadge = document.getElementById('newsUpdatedBadge');
  let rssArticles = RSS_NEWS_ARTICLES;
  let matchedFreshArticles = false;
  let receivedNewsResponse = false;

  for (const baseUrl of getNewsCandidateUrls()) {
    try {
      const separator = baseUrl.includes('?') ? '&' : '?';
      const url = showToast ? `${baseUrl}${separator}refresh=1` : baseUrl;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data.articles)) {
        receivedNewsResponse = true;
        const freshArticles = filterAndRankEnvironmentNews(data.articles);
        if (freshArticles.length > 0) {
          rssArticles = mergeEnvironmentNews(RSS_NEWS_ARTICLES, freshArticles);
          matchedFreshArticles = true;
          try {
            localStorage.setItem(STORAGE_KEYS.ENVIRONMENT_NEWS, JSON.stringify(rssArticles));
          } catch (error) {
            console.warn('Không thể lưu bộ nhớ đệm tin tức môi trường.', error);
          }
        }
        if (updatedBadge && matchedFreshArticles && data.updated_at) {
          const t = new Date(data.updated_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
          updatedBadge.textContent = `Cập nhật ${t}`;
        }
        break;
      }
    } catch {
      // Thử ứng viên tiếp theo
    }
  }

  RSS_NEWS_ARTICLES = rssArticles;
  if (updatedBadge && !matchedFreshArticles) {
    updatedBadge.textContent = rssArticles.length
      ? 'Đang hiển thị tin đã lưu / dự phòng'
      : receivedNewsResponse ? 'Chưa có tin phù hợp' : 'Không thể tải tin';
  }
  rebuildCombinedNewsAndRender();

  if (showToast && window.app && typeof window.app.showToast === 'function') {
    if (matchedFreshArticles) {
      window.app.showToast('Đã làm mới danh sách tin tức môi trường', 'success');
    } else if (rssArticles.length) {
      window.app.showToast('Chưa tải được tin mới; đang hiển thị tin đã lưu / dự phòng.', 'warning');
    } else {
      window.app.showToast('Không tải được tin tức môi trường. Vui lòng thử lại sau.', 'error');
    }
  }
}

function rebuildCombinedNewsAndRender() {
  const adminArticles = getStoredAdminArticles();
  const allArticles = [...adminArticles, ...RSS_NEWS_ARTICLES];

  renderHeroFeaturedNews(allArticles[0]);
  renderLeftColumnNews(allArticles.slice(1, 3));
  renderSideQuickNews(allArticles.slice(3, 6));
  renderRealNewsGrid(CURRENT_TOPIC_FILTER, allArticles);
}

function startEnvironmentNewsAutoRefresh() {
  if (window.__ENV_NEWS_REFRESH_STARTED__) return;
  window.__ENV_NEWS_REFRESH_STARTED__ = true;

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      loadRealNewsFromBackend(false);
    }
  }, 30 * 60 * 1000);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      loadRealNewsFromBackend(false);
    }
  });
}

function renderAdminArticleActions(article) {
  if (!article || !article.isAdminAdded || !isCurrentUserAdmin()) return '';
  return `
    <div class="inline-flex items-center gap-1.5">
      <button type="button" onclick="startEditAdminArticle('${article.id}', event)"
        class="px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-bold">
        Sửa
      </button>
      <button type="button" onclick="deleteAdminArticle('${article.id}', event)"
        class="px-2 py-0.5 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] font-bold">
        Xóa
      </button>
    </div>
  `;
}

function renderLeftColumnNews(articles) {
  const container = document.getElementById('leftColumnNewsList');
  if (!container) return;

  if (!articles || articles.length === 0) {
    container.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-400">Chưa có tin cột trái.</div>`;
    return;
  }

  container.innerHTML = articles.map(a => `
    <div class="news-card block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group">
      <a href="${a.link}" target="_blank" rel="noopener noreferrer" class="block">
        <div class="h-32 overflow-hidden bg-slate-100 relative">
          <img src="${a.image}" alt="${a.title}" onerror="this.src='./images/logonienluan.jpg'" class="news-img w-full h-full object-cover">
          <span class="absolute top-2 left-2 px-2 py-0.5 rounded bg-eco-700/95 text-white text-[10px] font-bold">${a.source}</span>
        </div>
        <div class="p-3">
          <h4 class="text-xs font-extrabold text-slate-800 group-hover:text-eco-700 line-clamp-2 leading-snug">
            ${a.title}
          </h4>
        </div>
      </a>
      ${(a.isAdminAdded && isCurrentUserAdmin()) ? `
        <div class="px-3 pb-2.5 flex items-center justify-end gap-1.5">
          ${renderAdminArticleActions(a)}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function renderHeroFeaturedNews(article) {
  const heroBox = document.getElementById('heroRealNewsCard');
  if (!heroBox) return;

  if (!article) {
    heroBox.innerHTML = `<div class="p-6 text-xs text-slate-400 h-80 flex items-center justify-center">Chưa có bài báo tiêu điểm hôm nay.</div>`;
    return;
  }

  const timeStr = article.pubDate
    ? new Date(article.pubDate).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Vừa cập nhật';

  heroBox.onclick = () => window.open(article.link, '_blank', 'noopener,noreferrer');
  heroBox.innerHTML = `
    <div class="relative h-64 sm:h-72 overflow-hidden bg-slate-900">
      <img src="${article.image}" alt="${article.title}" onerror="this.src='./images/logonienluan.jpg'" class="news-img w-full h-full object-cover">
      <span class="absolute top-3.5 left-3.5 px-2.5 py-0.5 rounded-full bg-eco-700 text-white text-[10px] font-bold shadow">
        ${article.isAdminAdded ? 'Tin do Admin đăng' : 'Tiêu điểm'} • ${article.source}
      </span>
    </div>
    <div class="p-5 flex-1 flex flex-col justify-between">
      <div>
        <h1 class="text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-eco-700 transition-colors leading-snug">
          ${article.title}
        </h1>
        <p class="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
          ${article.summary || ''}
        </p>
      </div>
      <div class="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-400">
        <span>🕒 ${timeStr}</span>
        <div class="flex items-center gap-2">
          ${renderAdminArticleActions(article)}
          <span class="font-bold text-eco-700">Đọc bài viết ↗</span>
        </div>
      </div>
    </div>
  `;
}

function renderSideQuickNews(articles) {
  const container = document.getElementById('sideQuickNewsList');
  if (!container) return;

  if (!articles || articles.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-400">Chưa có tin đọc nhanh.</p>`;
    return;
  }

  container.innerHTML = articles.map((a, i) => `
    <div class="${i > 0 ? 'pt-2.5' : ''} flex items-start gap-2.5 group">
      <a href="${a.link}" target="_blank" rel="noopener noreferrer" class="flex items-start gap-2.5 min-w-0 flex-1">
        <img src="${a.image}" alt="${a.title}" onerror="this.src='./images/logonienluan.jpg'"
          class="w-16 h-12 rounded-lg object-cover bg-slate-100 shrink-0">
        <div class="min-w-0 flex-1">
          <h4 class="text-xs font-bold text-slate-800 group-hover:text-eco-700 line-clamp-2 leading-snug">
            ${a.title}
          </h4>
          <span class="text-[10px] text-slate-400">${a.source}</span>
        </div>
      </a>
      ${renderAdminArticleActions(a)}
    </div>
  `).join('');
}

function renderRealNewsGrid(keywordFilter = 'ALL', preloadedAll = null) {
  const grid = document.getElementById('newsArticlesGrid');
  if (!grid) return;

  const allArticles = preloadedAll || [...getStoredAdminArticles(), ...RSS_NEWS_ARTICLES];
  const baseList = allArticles.length > 6 ? allArticles.slice(6) : allArticles;
  const list = keywordFilter === 'ALL'
    ? baseList
    : allArticles.filter(a => {
        const text = `${a.title || ''} ${a.summary || ''}`.toLowerCase();
        return text.includes(keywordFilter.toLowerCase());
      });

  const finalItems = list.length > 0 ? list : baseList;

  if (finalItems.length === 0) {
    grid.innerHTML = `<div class="col-span-3 text-center py-8 text-xs text-slate-400">Đang cập nhật tin bài...</div>`;
    return;
  }

  grid.innerHTML = finalItems.map(article => {
    const timeStr = article.pubDate
      ? new Date(article.pubDate).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
      : '';

    return `
      <div class="news-card bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all overflow-hidden flex flex-col justify-between group">
        <a href="${article.link}" target="_blank" rel="noopener noreferrer" class="block">
          <div class="relative h-44 overflow-hidden bg-slate-100">
            <img src="${article.image}" alt="${article.title}" onerror="this.src='./images/logonienluan.jpg'" class="news-img w-full h-full object-cover">
            <span class="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white/95 text-eco-800 shadow-sm">
              ${article.source}
            </span>
          </div>
          <div class="p-4">
            <div class="text-[11px] text-slate-400 mb-1.5">🕒 ${timeStr}</div>
            <h3 class="font-bold text-sm text-slate-800 group-hover:text-eco-700 transition-colors leading-snug line-clamp-2">
              ${article.title}
            </h3>
            <p class="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
              ${article.summary || ''}
            </p>
          </div>
        </a>
        <div class="px-4 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-[11px]">
          <span class="text-slate-400">${article.isAdminAdded ? 'Hệ thống MT Xanh' : 'Nguồn báo chí'}</span>
          <div class="flex items-center gap-2">
            ${renderAdminArticleActions(article)}
            <a href="${article.link}" target="_blank" rel="noopener noreferrer" class="font-bold text-eco-700">Mở bài viết ↗</a>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function filterRealNews(keyword) {
  CURRENT_TOPIC_FILTER = keyword;
  document.querySelectorAll('.news-src-btn').forEach(btn => {
    const active = btn.getAttribute('data-src') === keyword;
    btn.className = active
      ? 'news-src-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-eco-700 text-white shadow-sm'
      : 'news-src-btn px-3 py-1.5 rounded-xl text-xs font-semibold bg-white text-slate-600 border border-slate-200 hover:border-eco-500';
  });
  renderRealNewsGrid(keyword);
}