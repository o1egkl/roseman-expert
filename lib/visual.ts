import type { Doc } from "./search";

declare const __SLIDE_IMAGES__: Record<string, string>;
declare const __SLIDE_SYMBOLS__: Record<string, string>;
const images = __SLIDE_IMAGES__;
const symbols = __SLIDE_SYMBOLS__;
type Point = [icon: string, ru: string, he: string];
const diagrams: Record<string, Point[]> = {
  modules8: [
    ["Smartphone", "Приложение Dor Alon", "אפליקציית דור אלון"],
    ["ShieldCheck", "Global_CH", "Global_CH"],
    ["Server", "Проверка лимитов на сервере", "בדיקת מגבלות מול השרת"],
  ],
  modules9: [
    ["Smartphone", "Dor_Cell · открытие заправки", "Dor_Cell · פתיחת תדלוק"],
    ["CreditCard", "Club · предоплаченные карты", "Club · כרטיסי פריפייד"],
  ],
  cvs8: [
    ["Monitor", "Статус", "סטטוס"],
    ["ScanLine", "Статус считывателей", "סטטוס קוראים"],
    ["BatteryCharging", "Напряжение выше 3,2 В", "מתח סוללה מעל 3.2V"],
  ],
  cvs13: [
    ["Radio", "Антенна RFU", "אנטנת RFU"],
    ["Fuel", "Привязка считывателя", "שיוך קורא"],
    ["BatteryCharging", "Батарея", "סוללה"],
    ["Clock", "Последний сигнал", "אות חיים אחרון"],
  ],
  fuelpoint9: [
    ["Database", "Топливные транзакции", "עסקאות דלק"],
    ["Calendar", "Месяц операции", "חודש העסקה"],
    ["Search", "Номер или название авто", "מספר רישוי או שם רכב"],
  ],
  fuelpoint18: [
    ["Car", "Автомобиль активен?", "הרכב פעיל?"],
    ["Fuel", "АЗС разрешена?", "התחנה מורשית?"],
    ["Gauge", "Лимиты не исчерпаны?", "נותרה יתרה במגבלות?"],
  ],
  station2: [
    ["Fuel", "Station.prm · колонки и пистолеты", "Station.prm · משאבות ופיות"],
    ["CreditCard", "Station.pos · терминалы", "Station.pos · טרמינלים"],
  ],
  cashub11: [
    ["Clock", "Remote · Waiting", "Remote · Waiting"],
    ["Monitor", "Dashboard", "Dashboard"],
    ["Wifi", "Проверить Keep-Alive", "בדיקת Keep-Alive"],
  ],
  cashub4: [
    ["Search", "Operations › Machines", "Operations › Machines"],
    ["Settings", "General › Hardware", "General › Hardware"],
    ["Monitor", "Device · номер в скобках", "Device · מספר בסוגריים"],
  ],
};
const topics: Record<string, string> = {
  cashub: "CreditCard", config: "Settings", core: "Monitor", cvs: "ScanLine",
  dda: "Cpu", differences: "ChartColumn", faults: "TriangleAlert", fuelpoint: "Fuel",
  modules: "Network", priority: "Ticket", rfc: "Server", station: "FileText",
};
const escape = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// Wrap by measured glyph widths so Hebrew and Latin identifiers can share a line.
function lines(str: string, width: number, size: number, weight = 500) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (ctx) ctx.font = weight + " " + size + "px Arial, sans-serif";
  const fits = (v: string) => (ctx?.measureText(v).width ?? v.length * size) <= width;
  const out: string[] = [];
  let line = "";
  for (const word of str.split(/\s+/)) {
    if (line && !fits(line + " " + word)) {
      out.push(line);
      line = "";
    }
    if (line) line += " ";
    for (const c of word) {
      if (line && !fits(line + c)) {
        out.push(line);
        line = "";
      }
      line += c;
    }
  }
  if (line) out.push(line);
  return out;
}

export function visual(doc: Doc, he: boolean) {
  if (images[doc.id]) return { src: images[doc.id], original: true };
  const diagram = diagrams[doc.id];
  const parts = doc.s.split(" | ");
  const title = he ? parts.slice(0, 2).join(" · ") : doc.title;
  const dir = he ? "rtl" : "ltr";
  const text = (s: string, x: number, y: number, size: number, weight = 500,
    fill = "#12284b", direction = dir, anchor = "middle") =>
    `<text x="${x}" y="${y}" direction="${direction}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}">${escape(s)}</text>`;
  const icon = (name: string, x: number, y: number, scale = 1) =>
    `<g transform="translate(${x} ${y}) scale(${scale})">${symbols[name]}</g>`;
  let content = text("ROSEMAN  /  " + doc.k.toUpperCase(), 47, 52, 23, 700, "#9dcaff", "ltr", "start");
  content += text(String(doc.n).padStart(2, "0"), 954, 54, 30, 700, "#fff", "ltr", "end");
  let y = 121;
  for (const line of lines(title, 900, 43, 700)) {
    content += text(line, 500, y, 43, 700, "#fff");
    y += 52;
  }
  const top = y;
  if (diagram) {
    const width = 912 / diagram.length;
    const row = diagram.map(([name, ru, heb]) => ({
      name, label: lines(he ? heb : ru, width - 26, 27, 700),
    }));
    if (he) row.reverse();
    const connected = !["modules9", "station2"].includes(doc.id);
    row.forEach(({name, label}, i) => {
      const x = 44 + width * (i + 0.5);
      if (i && connected) {
        const center = x - width / 2;
        content += `<path transform="translate(${center} ${y + 101}) scale(${he ? -1 : 1} 1)" d="M-25 0H25 M13 -12L25 0L13 12" stroke="#7896ca" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      }
      content += `<circle cx="${x}" cy="${y + 101}" r="68" fill="#dfebff"/>`;
      content += icon(name, x - 37, y + 64);
      label.forEach((s, n) => content += text(s, x, y + 220 + n * 35, 27, 700));
    });
    y += 230 + Math.max(...row.map(r => r.label.length)) * 35;
  } else {
    const body = lines(doc.s.replaceAll(" | ", "  ·  "), 719, 27);
    const height = Math.max(218, body.length * 39);
    content += icon(topics[doc.k] || "BookOpen", 52, y + height / 2 - 17, 1.5);
    content += `<path d="M201 ${y + 38}v${height - 12}" stroke="#c4d8f6" stroke-width="3"/>`;
    body.forEach((s,i) => content += text(s, 953, y + 41 + (height - body.length * 39)/2 + i * 39, 27, 500, "#193761", "rtl", "start"));
    y += height + 55;
  }
  content += text(he ? "המחשה על פי הטקסט" : "Иллюстрация по тексту", 500, y + 27, 22, 500, "#516885");
  const h = y + 55;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${h}" viewBox="0 0 1000 ${h}" font-family="Arial,sans-serif"><rect width="1000" height="${h}" fill="#f6f9ff"/><rect width="1000" height="${top}" fill="#112b55"/>${content}</svg>`;
  return { src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), original: false };
}
