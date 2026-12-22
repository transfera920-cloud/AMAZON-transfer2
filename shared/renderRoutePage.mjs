// 路線頁共用產生器。純 ESM、不依賴 Node API：建置腳本（Node）與後台預覽（瀏覽器）都用同一份，
// 所以後台預覽看到的就是上線後的 HTML。
//
// 內文用「簡易標記」：
//   - 空白行分隔段落
//   - 每行以「- 」開頭 = 條列；每行以「1. 」開頭 = 編號清單
//   - [文字](網址) = 超連結（https 開頭會自動開新分頁；/permit/ 這類站內連結不會）

import { DAY_THEME_HEAD } from './dayTheme.mjs';
import { FLEET_CSS, fleetBlockHtml, fleetImageObjects, fleetImageUrls } from './fleetPhotos.mjs';

const SERVICE_CITIES = ['台北', '新北', '桃園', '新竹', '台中', '彰化', '嘉義', '台南', '高雄', '宜蘭'];

export const SITE = 'https://transfer.amazon-hike.com';
export const BRAND = '亞馬遜高山接駁';
export const DEFAULT_CONTACT = { lineUrl: 'https://lin.ee/TJJLV36', phone: '0972573495' };
export const DEFAULT_CTA_PRICE = { label: '價格估算系統', url: 'https://price.amazon-hike.com/' };
export const DEFAULT_CLOSING =
  '延伸閱讀：[亞馬遜國家山岳協會](https://amazon-hike.com/)提供登山入門教學與百岳介紹，行前功課可一併參考。';

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const unesc = (s = '') =>
  String(s).replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

const LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** 粗體：**文字** → <strong>（輸入已先跳脫，只處理成對的 **） */
const boldHtml = (t) =>
  esc(t)
    .replace(/\+\+([^+]+?)\+\+/g, '<strong class="big">$1</strong>') // ++文字++ → 粗體＋放大
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');

/** 簡易標記 → 行內 HTML（連結 [文字](網址)、粗體 **文字**） */
export function inline(md = '') {
  const s = String(md);
  let out = '';
  let last = 0;
  let m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(s))) {
    out += boldHtml(s.slice(last, m.index));
    const url = m[2];
    const external = /^https?:\/\//i.test(url);
    out += `<a href="${esc(url)}"${external ? ' target="_blank" rel="noopener"' : ''}>${boldHtml(m[1])}</a>`;
    last = m.index + m[0].length;
  }
  return out + boldHtml(s.slice(last));
}

/** 簡易標記 → 純文字（FAQ JSON-LD 用） */
export function plain(md = '') {
  return String(md).replace(LINK_RE, '$1').replace(/\*\*([^*]+?)\*\*/g, '$1').replace(/\+\+([^+]+?)\+\+/g, '$1');
}

/** 簡易標記區塊 → HTML 區塊 */
export function bodyToHtml(body = '') {
  const blocks = String(body).replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks
    .map((b) => {
      const lines = b.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.every((l) => /^[-*] /.test(l))) {
        return `<ul>\n${lines.map((l) => `<li>${inline(l.replace(/^[-*] /, ''))}</li>`).join('\n')}\n</ul>`;
      }
      if (lines.every((l) => /^\d+[.)] /.test(l))) {
        return `<ol>\n${lines.map((l) => `<li>${inline(l.replace(/^\d+[.)] /, ''))}</li>`).join('\n')}\n</ol>`;
      }
      // 同一段內單按 Enter 的換行 → <br>（不留段落間距）；要分段請空一行
      return `<p>${lines.map(inline).join('<br>\n')}</p>`;
    })
    .join('\n');
}

// ---------- 登山口街景（選填）----------
// 路線資料的 streetview.location 填「緯度,經度」就會顯示；沒填整塊不出現。
// 要嵌入互動街景：把 Google Cloud 的金鑰（已限制網域 amazon-hike.com 與 Maps Embed API）貼在下面。
// 金鑰留空時，會改顯示「街景」連結按鈕（不需金鑰）。
export const GOOGLE_EMBED_KEY = '';

function parseSv(sv) {
  if (!sv || typeof sv !== 'object') return null;
  const m = String(sv.location || '').replace(/，/g, ',').match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!(lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180)) return null;
  const h = Number(sv.heading);
  const heading = sv.heading !== '' && sv.heading != null && Number.isFinite(h) ? ((Math.round(h) % 360) + 360) % 360 : 0;
  return { lat, lng, heading, label: String(sv.label || '').trim() };
}

export function streetviewOf(route) {
  return parseSv(route && route.streetview);
}

// 縱走等有多個登山口：streetview.extra 是陣列，每個項目 { label, location, heading }。
// 回傳「第一個登山口 + 其他登山口」中座標有效的全部項目；只有一個時，輸出和原本完全一樣。
export function streetviewsOf(route) {
  const base = route && route.streetview;
  if (!base || typeof base !== 'object') return [];
  const list = [parseSv(base), ...(Array.isArray(base.extra) ? base.extra.map(parseSv) : [])].filter(Boolean);
  return list;
}

const SV_CSS = `/*SV:START*/
.sv{margin:16px 0}.sv-frame{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#0b1f17}
.sv-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
/*SV:END*/`;

function streetviewItem(route, sv, title) {
  const name = esc(route.breadcrumbName || route.name || '');
  const where = title ? esc(title) : `${name}登山口`;
  const label = `${where}街景`;
  const link = `https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${sv.lat},${sv.lng}&amp;heading=${sv.heading}&amp;pitch=0&amp;fov=90`;
  return GOOGLE_EMBED_KEY
    ? `<div class="sv-frame"><iframe src="https://www.google.com/maps/embed/v1/streetview?key=${esc(GOOGLE_EMBED_KEY)}&amp;location=${sv.lat},${sv.lng}&amp;heading=${sv.heading}&amp;pitch=0&amp;fov=90" title="${label}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe></div>\n<p><a href="${link}" target="_blank" rel="noopener">${title ? esc(title) : ''}街景</a></p>`
    : `<p><a class="cta alt" href="${link}" target="_blank" rel="noopener">${where}街景</a></p>`;
}

function streetviewBlock(route, list) {
  const inner = list.length === 1
    ? streetviewItem(route, list[0], '')
    : list.map((sv, i) => `<h3>${esc(sv.label || `登山口${i + 1}`)}</h3>\n${streetviewItem(route, sv, sv.label || `登山口${i + 1}`)}`).join('\n');
  return `<!--SV:START-->\n<h2>登山口街景</h2>\n<div class="sv">\n${inner}\n</div>\n<!--SV:END-->\n`;
}

const VIDEO_CSS = `/*VIDEO:START*/
.video{margin:16px 0}.video-frame{position:relative;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#000}
.video-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.video details{margin-top:12px;border:1px solid #10b981;border-radius:12px;padding:8px 16px}
.video summary{cursor:pointer;color:#a7f3d0;font-weight:700}
/*VIDEO:END*/`;

export const BASE_CSS = `:root{color-scheme:dark}
body{margin:0;background:#07130e;color:#d1fae5;font-family:system-ui,"Noto Sans TC",sans-serif;line-height:1.8}
main{max-width:760px;margin:0 auto;padding:24px 16px 56px}
a{color:#00e676}nav{font-size:14px;margin-bottom:20px}
strong.big{font-size:1.3em;color:#fff}
h1{color:#fff;font-size:28px;line-height:1.4}h2{color:#fff;font-size:20px;margin-top:32px}h3{color:#fff;font-size:16px;margin-bottom:0}
.updated{font-size:14px;color:#6ee7b7;margin:-8px 0 14px}
.cta{display:inline-block;background:#00c853;color:#fff;font-weight:700;padding:12px 28px;border-radius:999px;text-decoration:none;margin:8px 8px 0 0}
.cta.alt{background:transparent;border:1px solid #10b981;color:#a7f3d0}
.regions{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 20px}
.regions details{position:relative}
.regions summary{cursor:pointer;list-style:none;padding:6px 12px;border:1px solid #10b981;border-radius:999px;color:#a7f3d0;font-size:14px}
.regions summary::-webkit-details-marker{display:none}
.regions summary::after{content:" ▾"}
.regions ul{position:absolute;z-index:5;top:100%;left:0;margin:6px 0 0;padding:8px 14px;list-style:none;background:#0b1f17;border:1px solid #10b981;border-radius:12px;min-width:190px;max-height:60vh;overflow:auto;line-height:2}
.regions li a{white-space:nowrap}
.regions li a[aria-current]{color:#fff;font-weight:700;text-decoration:none}
`;

/** 依後台的路線分類分組（分類順序＝首頁路線清單順序；不在分類清單裡的路線放最後「其他路線」）。回傳 [{ title, items }] */
function groupByCategory(list, categories) {
  const known = new Set(categories.map((c) => c.id));
  const bucket = (id) => list.filter((r) => r.group === id).sort((a, b) => (a.order || 0) - (b.order || 0));
  const groups = categories.map((c) => ({ title: c.title, items: bucket(c.id) }));
  const rest = list.filter((r) => !known.has(r.group)).sort((a, b) => (a.order || 0) - (b.order || 0));
  if (rest.length) groups.push({ title: '其他路線', items: rest });
  return groups.filter((g) => g.items.length);
}

const linkText = (r) => { const n = String(r.navName || r.name || ''); return n.endsWith('接駁') ? n : `${n}接駁`; };

/** 頁面頂端的分類選單（<details> 純 HTML，不需要 JS；連結全部在 HTML 裡，爬蟲讀得到） */
function regionMenu(groups, currentSlug) {
  return `<nav class="regions" aria-label="登山接駁路線選單">\n${groups.map((g) => `<details name="region-menu"><summary>${esc(g.title)}</summary><ul>${g.items.map((r) => `<li><a href="/${r.slug}/"${r.slug === currentSlug ? ' aria-current="page"' : ''}>${esc(linkText(r))}</a></li>`).join('')}</ul></details>`).join('\n')}\n</nav>\n`;
}

/** 頁面底部的完整導覽（所有已發布路線，依分類分組，不含目前這一頁） */
function regionFooter(groups, currentSlug) {
  const rows = groups
    .map((g) => ({ title: g.title, items: g.items.filter((r) => r.slug !== currentSlug) }))
    .filter((g) => g.items.length)
    .map((g) => `<p><strong>${esc(g.title)}</strong>：${g.items.map((r) => `<a href="/${r.slug}/">${esc(linkText(r))}</a>`).join(' ｜ ')}</p>`)
    .join('\n');
  return rows ? `<h2>其他登山接駁路線</h2>\n${rows}\n` : '';
}

/** 逐字稿文字 → 段落陣列（一行一段） */
export function transcriptParas(t = '') {
  return String(t).split(/\n+/).map((x) => x.trim()).filter(Boolean);
}

export function hasVideo(route) {
  return !!(route.video && String(route.video.youtubeId || '').trim());
}

export function visibleArticles(route) {
  return (route.articles || []).filter((a) => a && a.show !== false && a.title && /^https:\/\//.test(a.url || ''));
}

// ---------- 登山口照片 ----------
/** 只接受 https 網址或站內路徑（/images/...）；其他一律不輸出 */
export function photoSrc(u = '') {
  const t = String(u || '').trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(t)) return t;
  if (/^\/(?!\/)[^\s"'<>]*$/.test(t)) return t;
  // 後台剛匯入、還沒轉成圖檔的照片（data URL）：只供後台預覽用；正式建置會先把它存成 /images/trailheads/ 圖檔再輸出
  if (/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(t)) return t;
  return '';
}
const absUrl = (u) => (u.startsWith('/') ? `${SITE}${u}` : u);

/** 照片區塊的 H2：後台有填就用後台的；沒填時用「路線名＋登山口與沿途照片」，每頁標題不同，也自然帶到路線關鍵字 */
export function photosHeadingOf(route) {
  const custom = String((route && route.photosHeading) || '').trim();
  if (custom) return custom;
  const name = String((route && route.name) || '').trim();
  return name ? `${name}登山口與沿途照片` : '登山口與沿途照片';
}

/** 會顯示的照片：網址合法、且有填 ALT（沒有替代文字的照片不輸出，避免影響無障礙與圖片搜尋） */
export function visiblePhotos(route) {
  return (route.photos || []).filter((p) => p && p.show !== false && photoSrc(p.url) && String(p.alt || '').trim());
}

const PHOTO_CSS = `/*PHOTOS:START*/
.photos{display:grid;gap:14px;margin:16px 0}.photos figure{margin:0}
.photos img{display:block;width:100%;height:auto;border-radius:12px;background:#0b1f17}
.photos figcaption{font-size:14px;color:#a7f3d0;margin-top:6px;line-height:1.6}
/*PHOTOS:END*/`;

function photosBlock(items, heading) {
  const figs = items
    .map((p) => {
      const w = Math.round(Number(p.width));
      const h = Math.round(Number(p.height));
      const dim = w > 0 && h > 0 ? ` width="${w}" height="${h}"` : '';
      const cap = String(p.caption || '').trim();
      return `<figure><img src="${esc(photoSrc(p.url))}" alt="${esc(String(p.alt).trim())}"${dim} loading="lazy" decoding="async" />${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
    })
    .join('\n');
  return `<!--PHOTOS:START-->\n<h2>${esc(heading || '登山口與沿途照片')}</h2>\n<div class="photos">\n${figs}\n</div>\n<!--PHOTOS:END-->\n`;
}

// ---------- 小標題錨點 ----------
/** 幫 <h2>／<h3> 加上 id（由標題文字產生、同一頁不重複），讓搜尋結果與 AI 可以直接連到段落 */
export function addHeadingIds(html = '') {
  const used = new Set();
  return String(html).replace(/<h([23])>([^<]*)<\/h\1>/g, (m, lv, inner) => {
    const base = unesc(inner).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
    if (!base) return m;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return `<h${lv} id="${esc(id)}">${inner}</h${lv}>`;
  });
}

const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const dedupeFaq = (list) => { const seen = new Set(); return (list || []).filter((f) => { if (!f || !f.q || !f.a) return false; const k = String(f.q).trim(); if (seen.has(k)) return false; seen.add(k); return true; }); };

// 競品萃取（2026-12-22）：現場痛點 FAQ，每條路線頁自動補上（可見與 schema 同源）。
// 未定規則（等待分鐘、超時費率、付款時點）一律寫預約確認時講清，不編造。
const EXTRA_ROUTE_FAQ = [
  { q: '隊員受傷或下山延誤，車子會等嗎？', a: '一般下山延誤可協調等待，緊急撤退或受傷先救援醫療，行前先確認替代接駁點。等待方式於預約確認時講清；車輛延誤會即時通知，不以道路安全換準時。' },
  { q: '前一晚先到登山口附近住宿（D0），隔天可以再接駁嗎？', a: '可以安排 D0 跨夜出發或前一晚抵達登山口附近住宿，隔天再接駁到登山口。住宿地點、隔天集合時間與車趟安排，於預約確認時依路線與起登時間反推講清。' },
  { q: '下山後可以先盥洗、吃飯，或暫放衣物嗎？', a: '下山後盥洗、吃飯或衣物暫放交接，可於預約時先提出，依路線、時間與當地條件協調安排；是否加停與相關費用於預約確認時講清。' },
  { q: '集合點在哪裡？可以在台北車站或台中高鐵集合嗎？', a: '常見集合點包括台北車站、台中高鐵站等交通節點，也可依出發城市協調。實際集合點與集合時間由路線、起登與下山時間反推，含林道管制與天候緩衝，於預約確認時講清。' },
];
const mergedRouteFaq = (route) => dedupeFaq([...(route.faq || []), ...EXTRA_ROUTE_FAQ]);

// 競品萃取：出發城市詞＋集合點原則＋信任透明＋共乘入口（每條路線頁自動產生，不改後台原文）
function tacticsBlock(route) {
  const n = esc(route.breadcrumbName || route.name || '本路線');
  return `<h2>${n}出發城市與集合點</h2>
<p>${n}可從台北、新北、桃園、新竹、台中、彰化、嘉義、台南、高雄、宜蘭出發，台北出發與台中出發是最常見的集合方式，常見集合點包括台北車站、台中高鐵站等交通節點。實際集合點與集合時間不寫死成固定班次，而是由路線、起登與下山時間反推，含林道管制檢查哨、整裝與天候緩衝，於預約確認時講清。</p>
<p>費用先公開試算：用<a href="https://price.amazon-hike.com/" target="_blank" rel="noopener">登山接駁費用試算系統</a>輸入出發地與登山口即可估算整車費用，實際費用依需求確認。人數不足整車、想找山友分攤車資，可到<a href="https://pool.amazon-hike.com/" target="_blank" rel="noopener">登山接駁共乘</a>發起或尋找共乘：車資總額不變，共乘就是增加分母去分攤，湊不滿看大家能不能接受分攤後的價格。</p>
<p>信任資訊公開：合法租賃營業車、職業駕照司機，依法投保強制汽車責任險，另加保國泰產險乘客傷害責任險（每一個人 600 萬元，屬責任保險，以保單條款為準）。營運公司亞馬遜小客車租賃有限公司，統一編號 24892608；九人座含司機最多載 8 位乘客，不超載。</p>
\n`;
}

function buildJsonLd(route, paras, contact = DEFAULT_CONTACT) {
  const url = `${SITE}/${route.slug}/`;
  const faq = mergedRouteFaq(route);
  const photos = visiblePhotos(route);
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: route.metaTitle,
      inLanguage: 'zh-TW',
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${url}#service` },
      dateModified: route.updatedAt,
      ...(photos.length ? { primaryImageOfPage: { '@id': `${url}#photo-1` } } : {}),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: BRAND, item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: route.breadcrumbName, item: url },
      ],
    },
    {
      '@type': 'Service',
      name: route.serviceName,
      serviceType: '登山口包車接送',
      areaServed: [...SERVICE_CITIES.map((name) => ({ '@type': 'City', name })), { '@type': 'Country', name: 'Taiwan' }],
      image: fleetImageUrls(SITE, 2),
      // 與首頁的 LocalBusiness（同一個 @id）欄位保持一致，搜尋引擎與 AI 才會當成同一個實體
      provider: {
        '@type': 'LocalBusiness',
        '@id': `${SITE}/#org`,
        name: BRAND,
        legalName: '亞馬遜小客車租賃有限公司',
        taxID: '24892608',
        foundingDate: '2015',
        alternateName: ['高山接駁', '登山接駁', 'Amazon Hike Transfer'],
        url: `${SITE}/`,
        telephone: '+886972573495',
        image: [`${SITE}/images/og-cover.jpg`, ...fleetImageUrls(SITE)],
        logo: `${SITE}/logo.png`,
        priceRange: '$$',
        address: { '@type': 'PostalAddress', addressCountry: 'TW', addressRegion: '嘉義縣' },
        sameAs: [contact.lineUrl, 'https://www.facebook.com/groups/518840791872080', 'https://amazon-hike.com/', 'https://pool.amazon-hike.com/', 'https://price.amazon-hike.com/', 'https://shuttle.amazon-hike.com/'].filter(Boolean),
      },
      '@id': `${url}#service`,
    },
    {
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: plain(f.a) },
      })),
    },
  ];
  photos.forEach((p, i) => {
    const w = Math.round(Number(p.width));
    const h = Math.round(Number(p.height));
    graph.push({
      '@type': 'ImageObject',
      '@id': `${url}#photo-${i + 1}`,
      contentUrl: absUrl(photoSrc(p.url)),
      url: absUrl(photoSrc(p.url)),
      description: String(p.alt).trim(),
      caption: String(p.caption || p.alt).trim(),
      ...(w > 0 && h > 0 ? { width: w, height: h } : {}),
      inLanguage: 'zh-TW',
      // Google 圖片中繼資料要求 creator 為完整的 Person / Organization 物件（僅 @id 參照會被判無效）
      creator: { '@type': 'Organization', name: BRAND, url: `${SITE}/` },
      creditText: BRAND,
      copyrightNotice: `© ${new Date().getFullYear()} ${BRAND}`,
    });
  });
  const v = route.video || {};
  const id = String(v.youtubeId || '').trim();
  if (id && v.title && v.description && v.uploadDate) {
    const o = {
      '@type': 'VideoObject',
      '@id': `${url}#video`,
      name: v.title,
      description: v.description,
      thumbnailUrl: [v.thumbnailUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`],
      uploadDate: v.uploadDate,
      embedUrl: `https://www.youtube.com/embed/${id}`,
      inLanguage: 'zh-TW',
      publisher: { '@id': `${SITE}/#org` },
    };
    if (v.duration) o.duration = v.duration;
    if (paras.length) o.transcript = paras.join('\n');
    graph.push(o);
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
}

function videoBlock(route, paras) {
  const v = route.video;
  const id = String(v.youtubeId).trim();
  const summary = (v.summary || []).filter(Boolean).map((s) => `<li>${esc(s)}</li>`).join('');
  return `<!--VIDEO:START-->
<h2>${esc(v.heading || '路線影片')}</h2>
<div class="video">
<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="${esc(v.title || '')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>
${summary ? `<ul>${summary}</ul>` : ''}
</div>
<!--VIDEO:END-->
`;
}

function articlesBlock(items) {
  return `<!--ARTICLES:START-->
<h2>路線攻略文章</h2>
<ul>
${items.map((a) => `<li><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.title)}</a></li>`).join('\n')}
</ul>
<!--ARTICLES:END-->
`;
}

/**
 * 產生單一路線頁 HTML。
 * ctx.routes  : 所有「已發布」路線（用來產生「其他登山接駁路線」導覽）
 * ctx.contact : { lineUrl, phone }
 */
// 出發前路況影像：自動加在每一個路線頁（若後台的「出發前準備」已經放了同一個連結就不重複）
const LIVE_CAM_URL = 'https://live.amazon-hike.com/';
const liveCamLine = (route) =>
  JSON.stringify(route.prep || '').includes('live.amazon-hike.com')
    ? ''
    : `<p>出發前也可以看<a href="${LIVE_CAM_URL}" target="_blank" rel="noopener">道路與山區即時監控</a>：整理合歡山、玉山、雪霸、太魯閣與中橫（台8線）的攝影機入口，出發前先看現場狀況。</p>\n\n`;

export function renderRoutePage(route, ctx = {}) {
  const contact = { ...DEFAULT_CONTACT, ...(ctx.contact || {}) };
  const all = (ctx.routes || []).filter((r) => r.published !== false);
  const url = `${SITE}/${route.slug}/`;
  const withVideo = hasVideo(route);
  const svData = streetviewsOf(route);
  const photos = visiblePhotos(route);
  const paras = withVideo ? transcriptParas(route.video.transcript) : [];
  const t = esc(route.metaTitle);
  const d = esc(route.metaDescription);

  const popular = all
    .filter((r) => r.group === 'popular' && r.slug !== route.slug)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  const navLinks = popular.map((r) => `<a href="/${r.slug}/">${esc(r.navName || r.name)}</a>`).join(' ｜ ');
  const regionGroups = Array.isArray(ctx.categories) && ctx.categories.length ? groupByCategory(all, ctx.categories) : null; // 沒傳分類（例如後台預覽）就維持舊的導覽
  const articles = visibleArticles(route);
  const cp = route.ctaPrice && route.ctaPrice.url ? route.ctaPrice : DEFAULT_CTA_PRICE;
  const closing = String(route.closing || '').trim() || DEFAULT_CLOSING;

  const head = `<!doctype html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${t} | ${BRAND}</title>
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="description" content="${d}" />
<link rel="canonical" href="${url}" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" type="image/png" href="/favicon-192x192.png" sizes="192x192" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="theme-color" content="#0E3B27" />
<meta property="og:title" content="${t}" />
<meta property="og:description" content="${d}" />
<meta property="og:url" content="${url}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${BRAND}" />
<meta property="og:image" content="${SITE}/images/og-cover.jpg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${t}｜${BRAND}" />
<meta property="og:locale" content="zh_TW" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${t}" />
<meta name="twitter:description" content="${d}" />
<meta name="twitter:image" content="${SITE}/images/og-cover.jpg" />
<script type="application/ld+json">${buildJsonLd(route, paras, contact)}</script>
<style>
${BASE_CSS}${FLEET_CSS}\n${withVideo ? VIDEO_CSS + '\n' : ''}${photos.length ? PHOTO_CSS + '\n' : ''}${svData.length && GOOGLE_EMBED_KEY ? SV_CSS + '\n' : ''}</style>
${DAY_THEME_HEAD}</head>
`;

  const sections = (route.sections || [])
    .filter((s) => s && String(s.body || '').trim() && !/^出發前準備(標題|內容)$/.test(String(s.heading || '').trim()) && !(String(s.heading || '').trim() === '常見問題' && dedupeFaq(route.faq).length))
    .map((s) => `<h2>${esc(s.heading)}</h2>\n${bodyToHtml(s.body)}\n\n`);
  // 登山口街景放在第一、第二個區塊中間（只有一個區塊時接在它後面）
  const svHtml = svData.length ? streetviewBlock(route, svData) : '';
  const sectionsHtml = sections.slice(0, 1).join('') + svHtml + sections.slice(1).join('');

  const faq = mergedRouteFaq(route)
    .map((f) => `<h3>${esc(f.q)}</h3>\n<p>${inline(f.a)}</p>\n`)
    .join('');

  const prep = route.prep && (route.prep.heading || route.prep.body)
    ? `<h2>${esc(route.prep.heading)}</h2>\n${bodyToHtml(route.prep.body)}\n\n`
    : '';

  const body = `<body>
<main>
${regionGroups ? regionMenu(regionGroups, route.slug) : ''}<nav aria-label="breadcrumb"><a href="/">${BRAND}</a> › ${esc(route.breadcrumbName)}</nav>
<h1>${esc(route.h1)}</h1>
${validDate(route.updatedAt) ? `<p class="updated">最後更新：<time datetime="${route.updatedAt}">${route.updatedAt}</time></p>\n` : ''}<p>${inline(route.intro)}</p>
<p><a class="cta" href="${esc(contact.lineUrl)}" target="_blank" rel="noopener">LINE 預約詢問</a><a class="cta alt" href="tel:${esc(contact.phone)}">來電諮詢</a><a class="cta alt" href="${esc(cp.url)}" target="_blank" rel="noopener">${esc(cp.label || DEFAULT_CTA_PRICE.label)}</a></p>

${sectionsHtml}${tacticsBlock(route)}${photos.length ? photosBlock(photos, photosHeadingOf(route)) : ''}${withVideo ? videoBlock(route, paras) : ''}${faq ? `<h2>常見問題</h2>\n${faq}\n` : ''}${prep}${liveCamLine(route)}${regionGroups ? regionFooter(regionGroups, route.slug) : navLinks ? `<h2>其他登山接駁路線</h2>\n<p>${navLinks}</p>\n` : ''}${route.group !== 'popular' ? `<p>更多路線請見<a href="/">首頁的「${esc((ctx.categoryTitles && ctx.categoryTitles[route.group]) || '更多百岳登山接駁路線')}」</a>。</p>\n` : ''}${articles.length ? articlesBlock(articles) : ''}${bodyToHtml(closing)}
${fleetBlockHtml(2)}<p style="margin-top:40px"><a href="/about/">關於我們與保險：公司登記、乘客險、服務規則</a></p>
<p><a href="/hiking-shuttle/">登山接駁</a>｜<a href="https://pool.amazon-hike.com/" target="_blank" rel="noopener">登山接駁共乘（分攤車資）</a>｜<a href="https://price.amazon-hike.com/" target="_blank" rel="noopener">登山接駁費用試算</a>｜<a href="/">← 回到${BRAND}首頁</a></p>
</main>
</body>
</html>
`;
  return head + addHeadingIds(body);
}

/** 檢查路線資料，回傳提醒文字陣列（只提醒，不擋存檔） */
export function checkRoute(route) {
  const w = [];
  const len = (s) => [...String(s || '')].length;
  if (len(route.metaTitle) > 60) w.push(`SEO 標題 ${len(route.metaTitle)} 字，偏長（建議 60 字內，搜尋結果可能被截斷）`);
  if (!route.metaTitle) w.push('SEO 標題是空的');
  if (len(route.metaDescription) > 120) w.push(`SEO 描述 ${len(route.metaDescription)} 字，偏長（建議 120 字內）`);
  if (len(route.metaDescription) < 40) w.push('SEO 描述偏短（建議 60～120 字）');
  if (!route.h1) w.push('H1 是空的');
  if ((route.faq || []).filter((f) => f.q && f.a).length < 3) w.push('常見問題少於 3 題');
  (route.sections || []).forEach((s, i) => {
    if (!s.heading) w.push(`第 ${i + 1} 個區塊沒有標題`);
    if (!String(s.body || '').trim()) w.push(`區塊「${s.heading || i + 1}」沒有內容`);
  });
  const mdLinks = [...JSON.stringify([route.intro, route.sections, route.faq, route.prep]).matchAll(/\]\(([^)\s\\]*)\)/g)];
  mdLinks.forEach((m) => {
    if (!/^(https:\/\/|\/)/.test(m[1])) w.push(`連結「${m[1]}」不是 https 或站內路徑`);
  });
  (route.articles || []).forEach((a) => {
    if (a.show !== false && a.url && !/^https:\/\//.test(a.url)) w.push(`攻略文章「${a.title || a.url}」網址不是 https，不會顯示`);
  });
  (route.photos || []).forEach((p, i) => {
    if (!p || (!p.url && !p.alt)) return;
    const n = `第 ${i + 1} 張照片`;
    if (!photoSrc(p.url)) w.push(`${n}：網址要用 https:// 開頭，或站內路徑（/images/...），目前不會顯示`);
    else if (!String(p.alt || '').trim()) w.push(`${n}：還沒填 ALT（替代文字），沒有 ALT 的照片不會顯示`);
    else if ([...String(p.alt)].length < 8) w.push(`${n}：ALT 太短（建議 8～60 字，描述照片裡有什麼）`);
    else if ([...String(p.alt)].length > 120) w.push(`${n}：ALT 偏長（建議 60 字內）`);
    if (p.url && photoSrc(p.url) && !(Number(p.width) > 0 && Number(p.height) > 0)) w.push(`${n}：沒填寬高，載入時版面可能跳動（選填，建議填）`);
  });
  if (route.video && route.video.youtubeId) {
    if (!route.video.uploadDate) w.push('影片缺上傳日期，只會嵌入影片、不會輸出影片結構化資料');
    if (!route.video.description) w.push('影片缺說明，不會輸出影片結構化資料');
  }
  return w;
}

/** 新路線的起始內容（參考「更多路線」頁的通用寫法，請依實際路線補充） */
export function makeRouteTemplate(slug, name, order = 99) {
  const n = name || slug;
  return {
    slug,
    name: n,
    navName: n,
    listName: n,
    group: 'more',
    order,
    published: false,
    h1: `${n}接駁｜登山口包車價格`,
    metaTitle: `${n}接駁｜登山口包車價格`,
    metaDescription: `${n}接駁，${n}登山口包車接送。台北、台中、高雄等地出發，可先用價格估算系統試算。合法營業車、600萬乘客傷害責任險。`,
    breadcrumbName: `${n}接駁`,
    serviceName: `${n}登山口包車接駁`,
    intro: `亞馬遜高山接駁（也就是許多登山客搜尋的「登山接駁」）提供${n}登山口的包車接送。`,
    sections: [
      {
        id: 'services',
        heading: `${n}接駁服務內容`,
        body: `- 登山口：（請填寫）。\n- 主要路線：（請填寫）。\n- 提供來回包車或單程接送，也可安排夜間或 D0 跨夜出發的時段。\n- 車型：9 人座商務車或 7 人座休旅。\n- 合法租賃營業車、職業駕照司機、600萬乘客傷害責任險。`,
      },
      {
        id: 'cost',
        heading: '車程與費用',
        body: `每位登山客的出發地不同，車程與費用也不同。請使用[價格估算系統](https://price.amazon-hike.com/)，選擇出發地與登山口，即可查看預估車程、地圖與費用。`,
      },
      {
        id: 'road',
        heading: '路況注意事項',
        body: `前往登山口的道路與林道可能因天氣或施工調整管制，出發前請查看[登山路況與管制查詢](https://road.amazon-hike.com/)與官方公告，一切以官方公告為準。`,
      },
      {
        id: 'book',
        heading: '如何預約',
        body: `1. 用 LINE 或電話告知日期、人數、出發地與登山口。\n2. 先用[價格估算系統](https://price.amazon-hike.com/)試算費用，確認車型與行程（來回或單程）。\n3. 收到車趟確認後完成預約。`,
      },
    ],
    faq: [
      { q: `${n}的接送可以從哪裡出發？`, a: '提供台北/新北、桃園、新竹、台中、彰化、嘉義、台南、高雄、宜蘭出發的包車接送，實際車程與費用請用價格估算系統查詢，細節歡迎透過 LINE 詢問。' },
      { q: '可以只搭單程嗎？', a: '可以。若入山口與下山口不同（A進B出），請在詢問時說明兩個登山口與日期。' },
      { q: '遇到天氣或道路管制怎麼辦？', a: '請在出發前確認官方路況，若有異動，歡迎透過 LINE 與我們聯絡調整行程。' },
    ],
    prep: {
      heading: `${n}出發前準備`,
      body: `- [登山口住宿查詢](https://stays.amazon-hike.com/trailhead-stays)：搜尋登山口附近民宿與山屋。\n- [下山慶功宴餐廳](https://feast.amazon-hike.com/)：依行車時間查詢登山口附近的合菜與美食。\n- [登山路況與管制查詢](https://road.amazon-hike.com/)：出發前查看官方路況與管制入口。\n- [入園入山申請入口整理](/permit/)：路線所屬機關與官方申請入口，出發前一併確認會更安心。`,
    },
    video: { youtubeId: '', title: '', description: '', uploadDate: '', duration: '', heading: '', summary: [], transcript: '' },
    articles: [],
    photos: [],
  };
}
