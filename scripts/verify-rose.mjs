import assert from "node:assert/strict";
import { docs, byId, find, prompts } from "../lib/search.ts";
import knowledge from "../data/knowledge.json" with { type: "json" };

const slides = docs.filter((x) => x.k !== "glossary");
const terms = docs.filter((x) => x.k === "glossary");
assert.equal(knowledge.version, 1);
assert.equal(Object.keys(byId).length, docs.length, "Duplicate IDs");
assert.ok(slides.length >= 226 && terms.length >= 74);
assert.ok(new Set(slides.map((d) => d.k)).size >= 12);
for (const doc of docs) {
  assert.ok(/^[a-zA-Z0-9_-]+$/.test(doc.id));
  assert.ok(Number.isSafeInteger(doc.n) && doc.n > 0);
  assert.ok(doc.title.trim() && doc.s.trim() && doc.book.trim() && doc.file.trim());
  assert.equal(typeof doc.ru, "string");
  if (doc.k !== "glossary") assert.ok(byId[doc.k + "1"]);
}
for (const f of knowledge.faq) {
  assert.ok(byId[f.id] && f.ru.trim() && f.he.trim() && f.keys.length);
  for (const key of f.keys) {
    assert.ok(key.trim());
    assert.equal(find(key).list[0].id, f.id, key);
  }
}
assert.equal(prompts.length, 3);
for (const [i, pair] of prompts.entries()) {
  assert.equal(pair.length, 2);
  for (const [j, q] of pair.entries()) {
    const r = find(q, !!j);
    assert.equal(r.list[0].id, ["modules8", "cvs13", "fuelpoint9"][i]);
    assert.match(r.msg, j ? /[א-ת]/ : /[а-я]/i);
  }
}
assert.match(find("Какая маслека проверяет ограничения заправки Dor Alon?").msg, /Global_CH/);
assert.equal(find("xyzzy987654321").list.length, 0);
console.log(slides.length, "slides,", terms.length, "terms, RU/HE search OK");

for (const [q, id] of [
  ["איך נראה ממשק CVS?", "cvs5"],
  ["איך נראה הממשק של ה־CVS?", "cvs5"],
  ["Как выглядит интерфейс CVS?", "cvs5"],
  ["Покажи скриншот CVS", "cvs5"],
  ["תראה לי את מסך הפעילות ב-CVS", "cvs5"],
  ["צילום מסך של סטטוס קוראים ב-CVS", "cvs7"],
  ["Как выглядит настройка CVS/RFU?", "cvs11"],
  ["Покажи экран статуса RFU в CVS", "cvs6"],
  ["איך נראה ממשק FuelPoint?", "fuelpoint4"],
  ["Как выглядит RFC Server?", "rfc2"],
  ["Покажи интерфейс CasHUB", "cashub6"],
  ["Как выглядит интерфейс Priority?", "priority5"],
  ["ממשק Nayax Core", "core6"],
  ["Покажи интерфейс ProgDDA", "dda1"],
]) {
  const result = find(q, /[א-ת]/.test(q));
  assert.equal(result.gallery, true, q);
  assert.equal(result.list[0].id, id, q);
  assert.ok(result.list.every(d => d && d.k !== "glossary"));
}
for (const q of ["Что такое CVS?", "מה זה CVS?", "CVS"]) {
  assert.equal(find(q).list[0].k, "glossary");
  assert.equal(find(q).gallery, false);
}
console.log("Visual requests select real screenshots, definitions still use the glossary");
