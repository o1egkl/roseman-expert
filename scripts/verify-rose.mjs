import * as lib from "../lib/search.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
assert.equal(lib.docs.length, 0);
const sample =
  "=== sample ===\n3 | Test.pptx\nS01 תוכן\nS02 sample word\n=== glossary ===\n1|term|meaning";
lib.loadBase(sample);
assert.equal(lib.docs.length, 3);
assert.equal(lib.find("תוכן").list[0].id, "sample1");
assert.equal(lib.find("word").list[0].n, 2);
assert.equal(lib.find("term").list[0].k, "glossary");
assert.throws(() => lib.loadBase("bad file"));
assert.throws(() => lib.loadBase('{"docs":[]}'));
assert.equal(lib.docs.length, 3);
lib.loadBase(
  JSON.stringify({
    docs: lib.docs,
    faq: [{ id: "sample2", keys: ["вопрос"], ru: "ответ", he: "תשובה" }],
  }),
);
assert.equal(lib.find("вопрос").msg, "ответ");
lib.clearBase();
assert.equal(lib.find("word").list.length, 0);
assert.equal(lib.docs.length, 0);
for (const f of process.argv.slice(2)) {
  lib.loadBase(fs.readFileSync(f, "utf8"));
  assert.equal(lib.docs.length, 300);
  assert.equal(lib.docs.filter((x) => x.k === "glossary").length, 74);
  for (const [i, p] of lib.prompts.entries())
    for (const [j, q] of p.entries()) {
      const r = lib.find(q, !!j);
      assert.equal(r.list[0].id, ["modules8", "cvs13", "fuelpoint9"][i]);
      assert.ok(r.msg);
    }
  lib.clearBase();
}
console.log("Import, lookup, validation and reset OK");
