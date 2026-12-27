(() => {
  const storageKey = 'eco_backend_origin';
  const isGitHubPages = window.location.hostname.endsWith('.github.io');
  const deployedOrigin = '';

  function normalizeOrigin(value) {
    if (!value) return '';

    try {
      const url = new URL(value);
      if (!['http:', 'https:'].includes(url.protocol)
        || !url.hostname
        || url.hostname === 'trycloudflare.com'
        || url.hostname.endsWith('.trycloudflare.com')
        || url.username
        || url.password
        || (url.pathname !== '/' && url.pathname !== '')
        || url.search
        || url.hash) {
        return '';
      }
      if (window.location.protocol === 'https:' && url.protocol !== 'https:') {
        return '';
      }
      return url.origin;
    } catch {
      return '';
    }
  }

  const configuredOrigin = normalizeOrigin(deployedOrigin)
    || normalizeOrigin(localStorage.getItem(storageKey))
    || normalizeOrigin(window.ECO_BACKEND_ORIGIN);
  const localProtocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
  const localOrigin = isGitHubPages
    ? ''
    : `${localProtocol}//${window.location.hostname || 'localhost'}:5000`;

  window.ECO_BACKEND_ORIGIN = configuredOrigin || localOrigin;
  window.saveEcoBackendOrigin = (value) => {
    const origin = normalizeOrigin(value);
    if (!origin) {
      throw new Error(window.location.protocol === 'https:'
        ? 'Nhập URL backend hợp lệ và dùng HTTPS, ví dụ https://api.tenmien.com.'
        : 'Nhập URL backend hợp lệ, ví dụ http://192.168.1.10:5000.');
    }
    localStorage.setItem(storageKey, origin);
    return origin;
  };
  window.clearEcoBackendOrigin = () => {
    localStorage.removeItem(storageKey);
  };
})();
