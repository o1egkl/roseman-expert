import { createHash } from "node:crypto";
import { build } from "esbuild";
import { strict as assert } from "node:assert";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { slideImages, symbols } from "./slide-assets.mjs";
import knowledge from "../data/knowledge.json" with { type: "json" };

const published = slideImages();
const ids = knowledge.docs.filter(d => d.k !== "glossary").map(d => d.id);
assert.deepEqual(Object.keys(published).sort(), ids.sort());
assert.equal(ids.length, 226);
const approved = JSON.parse(readFileSync("data/approved-slides.json", "utf8"));
assert.deepEqual(Object.keys(approved).sort(), ids);
for (const doc of knowledge.docs.filter(d => d.k !== "glossary")) {
  const uri = published[doc.id];
  assert.ok(uri.startsWith("data:image/webp;base64,"));
  const hash = createHash("sha256").update(Buffer.from(uri.split(",")[1], "base64")).digest("hex");
  assert.equal(hash, approved[doc.id].sha256, "Unreviewed image: " + doc.id);
  assert.equal(Boolean(doc.redacted), approved[doc.id].redacted);
}
console.log("All 226 public slide hashes and redaction flags verified");

assert.ok(approved.cvs5.redacted);
assert.equal(readFileSync("docs/cvs-activity.webp").toString("base64"),
  published.cvs5.split(",")[1], "README must show the approved public CVS slide");

const tmp = mkdtempSync(join(tmpdir(), "roseman-preview-"));
try {
  const png = Buffer.from(readFileSync("public/icon-192.png.base64", "utf8"), "base64");
  writeFileSync(join(tmp, "modules8.png"), png);
  const sample = slideImages(tmp);
  assert.equal(sample.modules8, "data:image/png;base64," + png.toString("base64"));
  writeFileSync(join(tmp, "unknown.png"), png);
  assert.throws(() => slideImages(tmp));
  const { outputFiles } = await build({
    entryPoints: ["lib/visual.ts"],
    format: "esm", bundle: true, write: false,
    define: {
      __SLIDE_IMAGES__: JSON.stringify(sample),
      __SLIDE_SYMBOLS__: JSON.stringify(symbols()),
    },
  });
  const { visual } = await import("data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64"));
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  for (const doc of knowledge.docs.filter(d => d.k !== "glossary")) {
    for (const he of [false, true]) {
      const result = visual(doc, he);
      if (doc.id === "modules8") {
        assert.ok(result.original);
        assert.equal(result.src, sample.modules8);
      } else {
        assert.ok(!result.original);
        const svg = decodeURIComponent(result.src.split(",")[1]);
        assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"));
        assert.ok(!/undefined|NaN|<script/i.test(svg));
      }
    }
  }
  console.log("Original image priority, asset validation and bilingual illustrations OK");
} finally {
  rmSync(tmp, {recursive: true, force: true});
}
