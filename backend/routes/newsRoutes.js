const express = require('express');
const https = require('https');
const http = require('http');
const router = express.Router();

const RSS_SOURCES = [
  {
    name: 'VnExpress - Môi trường',
    url: 'https://vnexpress.net/rss/khoa-hoc-cong-nghe/moi-truong.rss'
  },
  {
    name: 'Tuổi Trẻ - Môi trường',
    url: 'https://tuoitre.vn/rss/thoi-su.rss',
    filterKeywords: ['ô nhiễm', 'rác thải', 'nước thải', 'khói bụi', 'xả thải', 'môi trường', 'chất thải', 'sạt lở', 'xâm nhập mặn']
  },
  {
    name: 'VnExpress - Thời sự',
    url: 'https://vnexpress.net/rss/thoi-su.rss',
    filterKeywords: ['ô nhiễm', 'rác thải', 'nước thải', 'khói bụi', 'đồng tháp', 'cao lãnh', 'kênh rạch', 'xả thải', 'sạt lở', 'xâm nhập mặn']
  },
  {
    name: 'Báo Đồng Tháp - Môi trường',
    url: 'https://baodongthap.vn/rss/moi-truong'
  },
  {
    name: 'PLO - Môi trường',
    url: 'https://plo.vn/rss/moi-truong.html'
  }
];

const HTML_SOURCES = [
  {
    name: 'Báo Đồng Tháp - Môi trường',
    url: 'https://baodongthap.vn/moi-truong',
    baseUrl: 'https://baodongthap.vn'
  },
  {
    name: 'VnExpress - Ô nhiễm môi trường',
    url: 'https://vnexpress.net/chu-de/o-nhiem-moi-truong-6877',
    baseUrl: 'https://vnexpress.net'
  }
];

const EXCLUDE_WORDS = [
  'kỷ luật', 'nguyên lãnh đạo', 'kiểm tra trung ương', 'ban bí thư',
  'bổ nhiệm', 'sơn la', 'hải dương', 'tuyển sinh', 'điểm chuẩn',
  'đại học tinh hoa', 'bầu cử', 'chứng khoán', 'bóng đá', 'showbiz',
  'bắc bộ trời rét', 'rét đậm'
];

const ENV_REQUIRED_WORDS = [
  'ô nhiễm', 'rác thải', 'rác sinh hoạt', 'bãi rác', 'xả rác', 'phân loại rác',
  'nước thải', 'khí thải', 'khói bụi', 'bụi mịn', 'kênh rạch', 'nguồn nước',
  'xả thải', 'chất thải', 'triều cường', 'ngập', 'xâm nhập mặn', 'hạn hán',
  'sạt lở', 'thủy sản', 'rừng tràm', 'tái chế', 'xử phạt', 'môi trường'
];

const NEWS_CACHE_TTL_MS = 20 * 60 * 1000;
let newsCache = null;

function isValidEnvArticle(title = '', summary = '') {
  const text = `${title} ${summary}`.toLowerCase();
  if (EXCLUDE_WORDS.some(w => text.includes(w))) return false;
  return ENV_REQUIRED_WORDS.some(w => text.includes(w));
}

function getDongThapPriority(article) {
  const text = `${article.title || ''} ${article.summary || ''} ${article.source || ''}`.toLowerCase();
  const localKeys = [
    'đồng tháp', 'cao lãnh', 'sa đéc', 'hồng ngự', 'tháp mười',
    'tam nông', 'lấp vò', 'lai vung', 'thanh bình', 'châu thành', 'tân hồng', 'tân phú trung'
  ];
  if (localKeys.some(k => text.includes(k))) return 2;
  if (text.includes('đồng bằng sông cửu long') || text.includes('miền tây')) return 1;
  return 0;
}

function fetchText(url, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 5) return reject(new Error('Quá nhiều chuyển hướng'));
    const client = url.startsWith('https') ? https : http;
    const request = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'vi-VN,vi;q=0.9',
        'Accept': 'application/rss+xml, application/xml, text/xml, text/html;q=0.9'
      }
    }, (res) => {
      if (res.statusCode < 200 || res.statusCode >= 400) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} khi tải ${url}`));
      }
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).href;
        return resolve(fetchText(nextUrl, redirectCount + 1));
      }
      let data = '';
      res.on('data', chunk => (data += chunk));
      res.on('end', () => resolve(data));
    });
    request.setTimeout(15000, () => request.destroy(new Error(`Quá thời gian tải ${url}`)));
    request.on('error', reject);
  });
}

function decodeHtml(str = '') {
  return str
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function parseRssItems(xml, source) {
  const items = [];
  const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];

  for (const raw of itemMatches) {
    const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = raw.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateMatch = raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const descMatch = raw.match(/<description>([\s\S]*?)<\/description>/i);

    const title = decodeHtml(titleMatch ? titleMatch[1] : '');
    const link = decodeHtml(linkMatch ? linkMatch[1] : '');
    const pubDate = pubDateMatch ? pubDateMatch[1].trim() : '';
    const descRaw = descMatch ? descMatch[1] : '';

    // Tách ảnh thumbnail trong thẻ <description> của RSS VnExpress / Tuổi Trẻ
    const imgMatch = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i);
    const image = imgMatch
      ? imgMatch[1]
      : 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800';

    const summary = decodeHtml(descRaw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

    if (!title || !link) continue;
    if (!isValidEnvArticle(title, summary)) continue;

    if (source.filterKeywords) {
      const textCheck = `${title} ${summary}`.toLowerCase();
      const matched = source.filterKeywords.some(kw => textCheck.includes(kw));
      if (!matched) continue;
    }

    items.push({
      source: source.name,
      title,
      link,
      summary,
      image,
      pubDate
    });
  }
  return items;
}

function parseHtmlCategoryItems(html, source) {
  const items = [];
  const seen = new Set();
  const blocks = html.match(/<(?:article|div|li)[^>]*>[\s\S]{80,2500}?<\/(?:article|div|li)>/gi) || [];

  for (const block of blocks) {
    const linkMatch = block.match(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!linkMatch) continue;

    let link = linkMatch[1].trim();
    if (link.startsWith('/')) link = new URL(link, source.baseUrl).href;
    if (!link.startsWith('http') || seen.has(link)) continue;

    // Bỏ qua link chuyên mục chung, chỉ lấy link bài viết chi tiết
    if (/\/(moi-truong|chu-de|chinh-tri|kinh-te|xa-hoi|the-thao|giao-duc)\/?$/i.test(link)) continue;

    const headingMatch = block.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
    const rawTitle = headingMatch ? headingMatch[1] : linkMatch[2];
    const title = decodeHtml(rawTitle.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

    if (!title || title.length < 22 || title.length > 220) continue;

    const pMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const summary = decodeHtml((pMatch ? pMatch[1] : title).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

    if (!isValidEnvArticle(title, summary)) continue;

    const imgMatch = block.match(/<img[^>]+(?:data-src|data-original|src)=["']([^"']+)["']/i);
    let image = imgMatch ? imgMatch[1].trim() : 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800';
    if (image.startsWith('/')) image = new URL(image, source.baseUrl).href;
    if (image.startsWith('data:')) image = 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800';

    seen.add(link);
    items.push({
      source: source.name,
      title,
      link,
      summary,
      image,
      pubDate: new Date().toISOString()
    });

    if (items.length >= 10) break;
  }
  return items;
}

router.get('/', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    if (!forceRefresh && newsCache && Date.now() - newsCache.cachedAt < NEWS_CACHE_TTL_MS) {
      return res.json({
        ...newsCache.payload,
        cached: true
      });
    }

    const [rssResults, htmlResults] = await Promise.all([
      Promise.allSettled(
        RSS_SOURCES.map(async (src) => {
          const xml = await fetchText(src.url);
          return parseRssItems(xml, src);
        })
      ),
      Promise.allSettled(
        HTML_SOURCES.map(async (src) => {
          const html = await fetchText(src.url);
          return parseHtmlCategoryItems(html, src);
        })
      )
    ]);

    let articles = [];
    for (const r of [...htmlResults, ...rssResults]) {
      if (r.status === 'fulfilled') {
        articles = articles.concat(r.value);
      }
    }

    // Loại bỏ bài trùng link và ưu tiên tin Đồng Tháp -> ĐBSCL -> Trong nước mới nhất
    const uniqueMap = new Map();
    for (const art of articles) {
      if (!uniqueMap.has(art.link)) {
        uniqueMap.set(art.link, art);
      }
    }

    const sorted = Array.from(uniqueMap.values())
      .sort((a, b) => {
        const prioDiff = getDongThapPriority(b) - getDongThapPriority(a);
        if (prioDiff !== 0) return prioDiff;
        return new Date(b.pubDate) - new Date(a.pubDate);
      })
      .slice(0, 15);

    const payload = {
      updated_at: new Date().toISOString(),
      total: sorted.length,
      articles: sorted
    };
    newsCache = { cachedAt: Date.now(), payload };
    res.json(payload);
  } catch (err) {
    res.status(500).json({ message: 'Không tải được RSS báo chí', error: err.message });
  }
});

module.exports = router;