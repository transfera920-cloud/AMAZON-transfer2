// 建置時產生 AI 發現檔：/ai/summary.json、/ai/faq.json、/ai/service.json、/feed.xml
// 資料來源：index.html 的 FAQPage schema 與 public/sitemap.xml，確保與站上內容同源。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUB = path.join(ROOT, 'public');
const SITE = 'https://transfer.amazon-hike.com';
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const faq = [...html.matchAll(/"@type": "Question",\s*"name": "([^"]+)",\s*"acceptedAnswer": \{\s*"@type": "Answer",\s*"text": "([^"]+)"/g)]
  .map((m) => ({ question: m[1], answer: m[2] }));
const sm = fs.readFileSync(path.join(PUB, 'sitemap.xml'), 'utf8');
const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], lastmod: m[2] }));
const org = {
  name: '亞馬遜高山接駁', alternateName: ['高山接駁', '登山接駁', 'Amazon Hike Transfer'],
  legalName: '亞馬遜小客車租賃有限公司', taxID: '24892608', url: SITE + '/',
  telephone: '+886972573495', email: 'amazonchiayi@gmail.com',
  sameAs: ['https://lin.ee/TJJLV36', 'https://www.facebook.com/groups/518840791872080', 'https://amazon-hike.com/', 'https://pool.amazon-hike.com/', 'https://price.amazon-hike.com/', 'https://shuttle.amazon-hike.com/'],
  founder: { name: '林裕彥', jobTitle: '高山領隊', description: '亞馬遜國家山岳協會領隊，10 年以上帶隊經驗，百岳不重複完登 3 次，山域嚮導證書 114TG040046。' },
};
fs.mkdirSync(path.join(PUB, 'ai'), { recursive: true });
fs.writeFileSync(path.join(PUB, 'ai', 'summary.json'), JSON.stringify({
  ...org,
  description: '高山接駁、登山接駁、百岳接駁、登山包車、百岳包車、登山口接送、登山接駁車與登山拼車共乘，全台灣百岳與高山步道登山口包車接送。合法租賃營業車、職業駕照司機，依法投保強制險並加保國泰產險乘客傷害責任險（每一個人 600 萬元）。領隊整合天候與林道判讀，時間由路線、起登與下山時間反推。',
  serviceArea: ['台北','新北','桃園','新竹','台中','彰化','嘉義','台南','高雄','宜蘭'],
  booking: { channel: 'LINE', url: 'https://lin.ee/TJJLV36', onlinePayment: false, deposit: '一般不先收訂金' },
  pages: urls.map((u) => u.url),
}, null, 2) + '\n');
fs.writeFileSync(path.join(PUB, 'ai', 'faq.json'), JSON.stringify({ site: SITE + '/', faq }, null, 2) + '\n');
fs.writeFileSync(path.join(PUB, 'ai', 'service.json'), JSON.stringify({
  ...org,
  services: ['百岳登山口包車接送', '來回包車', '單程接駁', 'A進B出縱走接駁', '夜間與 D0 跨夜出發', '郡大林道四驅接駁'],
  vehicles: ['9 人座商務車', '7 人座休旅車', '高底盤四驅車'],
  insurance: '強制汽車責任險 + 國泰產險乘客傷害責任險（每一個人 600 萬元，屬責任保險）',
  priceEstimate: 'https://price.amazon-hike.com/',
  carpool: 'https://pool.amazon-hike.com/',
  routes: urls.filter((u) => u.url !== SITE + '/').map((u) => u.url),
}, null, 2) + '\n');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const items = urls.slice(0, 30).map((u) => `  <item><title>${esc(u.url)}</title><link>${u.url}</link><guid>${u.url}</guid><pubDate>${new Date(u.lastmod).toUTCString()}</pubDate></item>`).join('\n');
fs.writeFileSync(path.join(PUB, 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>亞馬遜高山接駁</title><link>${SITE}/</link><description>百岳登山口包車接送路線與服務更新</description>\n${items}\n</channel></rss>\n`);
console.log(`[ai] summary/faq(${faq.length})/service/feed(${urls.length} urls) 已產生`);
