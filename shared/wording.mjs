// 全站用字統一與後台未完成標記清理（建置時套用，後台原文不動）。
// 保單正式名稱簡稱「乘客傷害責任險」；舊稱「乘客平安險」一律換掉。
export const unifyWording = (s) => String(s)
  .replace(/乘客平安險/g, '乘客傷害責任險')
  .replace(/接駁接駁/g, '接駁')
  .replace(/【待確認[^】]*】/g, '')
  .replace(/<h[12][^>]*>\s*出發前準備(標題|內容)\s*<\/h[12]>/g, '')
  .replace(/#\s*出發前準備(標題|內容)(<br>)?\s*/g, '')
  .replace(/(\d),(\d{4})(?=\s*元)/g, (m,a,b)=>Number(a+b).toLocaleString('en-US'));
