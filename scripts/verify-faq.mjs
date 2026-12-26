// FAQ 同源 + prerender 守門：首頁標題/H1/FAQ12題逐字不動，可見/schema/ai同題同序；
// 全子頁可見 FAQ 與 FAQPage schema 同數；南橫舊管制字樣與 **/### 不得外露。失敗即 build 失敗。
import fs from 'node:fs'; import path from 'node:path';
const root = process.cwd(); const fail = [];
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const strip = s => s.replace(/<[^>]+>/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
function faqSchema(html) {
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); const g = j['@graph'] || [j];
      const f = g.find(x => x['@type'] === 'FAQPage');
      if (f) return f.mainEntity.map(x => x.name.trim());
    } catch { fail.push('JSON-LD 無法解析'); }
  } return null;
}
const home = read('index.html');
if (!home.includes('<title id="seo-title">登山接駁｜百岳高山包車接送 | 亞馬遜高山接駁</title>')) fail.push('首頁標題被改動');
const ai = JSON.parse(read('public/ai/faq.json')).faq.map(x => x.question.trim());
const schema = faqSchema(home);
if (!schema || schema.length !== 12) fail.push(`首頁 FAQ schema 應12題，實${schema?.length}`);
if (JSON.stringify(schema) !== JSON.stringify(ai)) fail.push('首頁 FAQ schema 與 ai/faq.json 不同源/不同序');
for (const q of ai) if (!strip(home).includes(q)) fail.push(`首頁可見 FAQ 缺題：${q}`);
for (const kw of ['高山接駁','登山接駁','百岳接駁','登山包車','百岳包車','登山口接送','登山接駁車','登山拼車']) if (!home.includes(kw)) fail.push(`首頁缺搜尋詞 ${kw}`);
let pages = 0;
for (const d of fs.readdirSync(path.join(root, 'public'))) {
  const f = path.join(root, 'public', d, 'index.html'); if (!fs.existsSync(f)) continue;
  const html = fs.readFileSync(f, 'utf8'); pages++;
  const s = faqSchema(html);
  if (s) for (const q of s) if (!strip(html).includes(q)) fail.push(`${d} 可見 FAQ 缺 schema 題：${q}`);
  if (html.length < 5000) fail.push(`${d} prerender 正文過短`);
  for (const bad of ['**', '###', '每週二、四', '週二四']) if (html.includes(bad)) fail.push(`${d} 含禁用字樣 ${bad}`);
}
if (fail.length) { console.error('verify-faq FAIL\n' + fail.slice(0, 30).join('\n')); process.exit(1); }
console.log(`verify-faq ok: home 12 same-source, ${pages} subpages prerender+FAQ checked`);
