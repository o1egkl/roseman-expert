import { screenRequest, screenMessage } from "./screens.ts";
import knowledge from "../data/knowledge.json" with { type: "json" };

export type Doc = {
  id: string;
  redacted?: boolean;
  k: string;
  n: number;
  s: string;
  book: string;
  file: string;
  title: string;
  ru: string;
};
type FAQ = { id: string; ru: string; he: string; keys: string[] };
export const docs: Doc[] = knowledge.docs;
export const byId: Record<string, Doc> = Object.create(null);
for (const doc of docs) byId[doc.id] = doc;
export const prompts: string[][] = knowledge.prompts;
const answers: FAQ[] = knowledge.faq;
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
const data = index(docs);

export function find(q: string, he = false) {
  const gallery = screenRequest(q);
  if (gallery) {
    return {
      msg: screenMessage(gallery.name, he),
      list: gallery.screens.map(s => byId[s.id]),
      gallery: true,
    };
  }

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
  return { msg, list, gallery: false };
}
