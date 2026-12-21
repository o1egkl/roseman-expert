// Coordinates refer to the source screenshot, in a 400 × 225 slide.
// The image always comes from the same bundled slide as the full-size viewer.
type Screen = {
  id: string;
  ru: string;
  he: string;
  rect: [number, number, number, number];
  match?: RegExp;
};
type Gallery = { name: string; system: RegExp; screens: Screen[] };

const galleries: Gallery[] = [
  {
    name: "CVS",
    system: /\bcvs\b|си[ -]?ви[ -]?эс|סי[ -]?וי[ -]?אס/,
    screens: [
      { id: "cvs5", ru: "Активность", he: "פעילות", rect: [51,57,208.5,201], match: /פעילות|активност|связь|activity/ },
      { id: "cvs4", ru: "Вкладки", he: "לשוניות", rect: [75,54,325,83], match: /לשוניות|תפריט|панел|вкладки|меню|tabs/ },
      { id: "cvs7", ru: "Статус считывателей", he: "סטטוס קוראים", rect: [22,97,237.5,161], match: /סטטוס (?:ה)?קורא|מתח|סולל|батар|напряж|статус.{0,15}считыват|battery/ },
      { id: "cvs11", ru: "Настройки CVS/RFU", he: "הגדרות CVS/RFU", rect: [33,57,226.5,201], match: /הגדרות|cvs\s*\/\s*rfu|конфигурац|настрой|settings/ },
      { id: "cvs6", ru: "Статус RFU", he: "סטטוס RFU", rect: [22,89,237.5,169], match: /rfu|אנטנ|антенн/ },
      { id: "cvs10", ru: "Параметры", he: "סט פרמטרים", rect: [22,65,237.5,193], match: /פרמטר|параметр/ },
      { id: "cvs9", ru: "Считыватели", he: "קוראי אקדח", rect: [33,57,226.5,201], match: /קוראי|קורא אקדח|считывател|привязк/ },
      { id: "cvs12", ru: "Действия", he: "פעולות", rect: [22,75,237.5,183], match: /פעולות|действи|actions/ },
    ],
  },
  { name: "FuelPoint", system: /\bfuel[ -]?point\b/, screens: [
    { id: "fuelpoint4", ru: "Главный экран", he: "לוח בקרה", rect: [28,66,234,158] },
    { id: "fuelpoint7", ru: "Оповещения", he: "התראות", rect: [28,66,151,152], match: /התרא|оповещ|уведом/ },
    { id: "fuelpoint10", ru: "Запасы", he: "מלאים", rect: [28,66,216,134], match: /מלאי|запас/ },
    { id: "fuelpoint13", ru: "Отчёты", he: "דוחות", rect: [28,66,185,129], match: /דוח|отч[её]т/ },
  ] },
  { name: "RFC Server", system: /\brfc\b/, screens: [
    { id: "rfc2", ru: "Главный экран", he: "מסך התצורה", rect: [54,60,346,151] },
    { id: "rfc3", ru: "Колонки", he: "משאבות", rect: [75,59,325,132], match: /משאב|колонк/ },
    { id: "rfc8", ru: "Техники", he: "טכנאים", rect: [28,60,168,197], match: /טכנאי|техник/ },
  ] },
  { name: "Priority", system: /\bpriority\b|פריוריטי|приорити/, screens: [
    { id: "priority5", ru: "Заявки", he: "קריאות שירות", rect: [5,32,395,217] },
  ] },
  { name: "Nayax Core", system: /\b(core|nayax)\b/, screens: [
    { id: "core6", ru: "Главный экран", he: "המסך הראשי", rect: [50,28,350,197] },
    { id: "core5", ru: "Вход", he: "כניסה", rect: [4,60,229,225], match: /כניסה|вход|login/ },
  ] },
  { name: "CasHUB", system: /\bcas[ -]?hub\b/, screens: [
    { id: "cashub6", ru: "Терминалы", he: "מסופים", rect: [30,120,370,194] },
    { id: "cashub5", ru: "Вход", he: "כניסה", rect: [26,65,103,153], match: /כניסה|вход|login/ },
  ] },
  { name: "ProgDDA", system: /\b(?:prog)?dda\b/, screens: [
    { id: "dda1", ru: "Главное окно", he: "חלון ראשי", rect: [22,59,182,154] },
    { id: "dda7", ru: "Каналы", he: "ערוצים", rect: [23,79,207,188], match: /ערוצ|канал|параметр/ },
  ] },
];

export function screenRequest(input: string) {
  const q = input.toLowerCase().replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .replace(/[\u0591-\u05bd]/g, "").replace(/\s+/g, " ").trim();
  if (!/איך נרא|כיצד נרא|ממשק|צילום מסך|תמונ|תרא[והי]|הצג|покаж|выгляд|интерфейс|скрин|картинк|фото|вид окна|screenshot|interface|show me|look like/.test(q)
    && !/^(?:מסך|экран|screen) | (?:מסך|экран|screen)[?.!]*$/.test(q)) return;
  const gallery = galleries.find(g => g.system.test(q));
  if (!gallery) return;
  const first = gallery.screens.find(s => s.match?.test(q)) || gallery.screens[0];
  return { name: gallery.name, screens: [first, ...gallery.screens.filter(s => s !== first)] };
}

export function screenMessage(name: string, he: boolean) {
  return he ? `כך נראה הממשק של ${name}. לחצו על התמונה לפתיחת השקופית המלאה.`
    : `Так выглядит интерфейс ${name}. Нажмите на изображение, чтобы открыть слайд целиком.`;
}
