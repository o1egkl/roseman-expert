export type Doc = {
  id: string;
  k: string;
  n: number;
  s: string;
  book: string;
  file: string;
  title: string;
  ru: string;
};
type FAQ = { id: string; ru: string; he: string; keys: string[] };
export let docs: Doc[] = [];
export let byId: Record<string, Doc> = Object.create(null);
export let prompts: string[][] = [];
let answers: FAQ[] = [];
const tokens = (v: string): string[] =>
  v.toLowerCase().match(/[a-zא-תа-яё0-9]+(?:[_.:][a-z0-9]+)*/g) || [];
const skip = new Set(
  tokens(
    "как что это какой какие какая чем чего для мне по проверить где почему из и на с не работает ли при у что такой такое мой за в о מה איך של את על לא זה אני יש את איזה איזו ב כל לי האם עם",
  ),
);
const stem = (w: string) => (/^[а-я]{6}/.test(w) ? w.slice(0, 5) : w);
const index = (items: Doc[]) =>
  items.map((d) => ({
    d,
    title: tokens(d.title),
    words: tokens(
      d.title + " " + d.book + " " + d.ru + " " + d.s + " " + d.k,
    ).map(stem),
  }));
let data = index([]);
function fromText(text: string) {
  const parts = text.split(/^=== ([a-zA-Z0-9_-]+) ===[ \t]*$/m);
  const docs: Doc[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const k = parts[i],
      rows = parts[i + 1].trim().split("\n");
    if (k === "glossary") {
      let j = 0;
      for (const row of rows) {
        const m = row.match(/^(\d+)\|([^|]+)\|(.+)/);
        if (m)
          docs.push({
            k,
            id: k + ++j,
            n: Number(m[1]),
            s: m[3],
            title: m[2],
            book: "Словарь",
            file: "מילון",
            ru: "",
          });
      }
    } else {
      const file = rows.shift()?.split(" | ").at(-1)?.trim() || k;
      for (const row of rows) {
        const m = row.match(/^S(\d+) (.+)/);
        if (m)
          docs.push({
            k,
            id: k + Number(m[1]),
            n: Number(m[1]),
            s: m[2],
            title: m[2].split(" | ").slice(0, 2).join(" · "),
            file,
            book: file.replace(/\.pptx$/i, ""),
            ru: "",
          });
      }
    }
  }
  return { docs };
}
function check(ok: unknown) {
  if (!ok) throw Error("Invalid knowledge file");
}
const string = (s: unknown) => typeof s === "string" && s.length < 32000;
export function loadBase(raw: string) {
  check(raw.length <= 4000000);
  const text = raw
    .replace(/^\uFEFF/, "")
    .replaceAll("\r", "")
    .trim();
  const payload = /^(?:\[|\{)/.test(text) ? JSON.parse(text) : fromText(text);
  const items: Doc[] = Array.isArray(payload) ? payload : payload.docs;
  check(Array.isArray(items) && items.length && items.length <= 5000);
  const lookup: Record<string, Doc> = Object.create(null);
  for (const d of items) {
    check(
      d &&
        [d.id, d.k, d.title, d.s, d.ru, d.file, d.book].every(string) &&
        d.id.match(/^[a-zA-Z0-9_-]{1,96}$/) &&
        !lookup[d.id] &&
        Number.isSafeInteger(d.n) &&
        d.n > 0 &&
        d.s.trim(),
    );
    lookup[d.id] = d;
  }
  const faqs: FAQ[] = payload.faq || [];
  check(
    Array.isArray(faqs) &&
      faqs.length <= 300 &&
      faqs.every(
        (f) =>
          string(f.id) &&
          lookup[f.id] &&
          string(f.ru) &&
          string(f.he) &&
          Array.isArray(f.keys) &&
          f.keys.length <= 50 &&
          f.keys.every((w) => string(w) && w.length > 1 && w.length < 160),
      ),
  );
  const samples = payload.prompts || [];
  check(
    Array.isArray(samples) &&
      samples.length <= 3 &&
      samples.every(
        (s: unknown) => Array.isArray(s) && s.length === 2 && s.every(string),
      ),
  );
  data = index(items);
  docs = items;
  byId = lookup;
  answers = faqs;
  prompts = samples;
}
export function clearBase() {
  docs = [];
  byId = Object.create(null);
  answers = [];
  prompts = [];
  data = [];
}
export function find(q: string, he = false) {
  const keys = [
    ...new Set(tokens(q).filter((w) => !skip.has(w) && w.length > 1)),
  ].slice(0, 40);
  const a = answers.find((f) =>
    f.keys.some((k) =>
      k
        .trim()
        .toLowerCase()
        .split(" ")
        .every((w) => w && q.toLowerCase().includes(w)),
    ),
  );
  const scores = data
    .map(({ d, title, words }) => {
      let score = 0;
      for (const w of keys) {
        if (title.includes(w))
          score += d.k === "glossary" ? (title.length === 1 ? 20 : 12) : 7;
        if (words.includes(stem(w))) score += 3;
        else if (w.length >= 3 && words.some((t) => t.includes(stem(w))))
          score += 1;
      }
      if (a?.id === d.id) score += 1000;
      return { score, d };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  const top = scores[0]?.d;
  const list = scores.map((x) => x.d);
  const msg = a
    ? he
      ? a.he
      : a.ru
    : top?.k === "glossary"
      ? top.title + " — " + (he ? top.s : top.ru || top.s)
      : "";
  return { msg, list };
}
