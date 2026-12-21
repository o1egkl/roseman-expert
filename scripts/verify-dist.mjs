import fs from "node:fs";
import assert from "node:assert/strict";
import { Script } from "node:vm";
const files = [
  "index.html",
  "Roseman-Web.html",
  "icon-192.png",
  "icon-512.png",
  "manifest.webmanifest",
  "sw.js",
];
assert.deepEqual(fs.readdirSync("out").sort(), files.sort());
for (const file of files) {
  const b = fs.readFileSync("out/" + file);
  assert.ok(b.length > 100);
  if (file.endsWith(".png")) continue;
  const text = b.toString();
  assert.ok(
    !/OPENAI_API_KEY|\/api\/consult|sk-proj-/i.test(
      text,
    ),
    "Unexpected data inside " + file,
  );
  if (file.endsWith(".html")) {
    assert.ok(!/"Выбрать файл"|"בחירת קובץ"|type:"file"/.test(text));
    for (const token of ["Global_CH", "modules8", "glossary74", "Чем могу помочь?", "איך אפשר לעזור?"])
      assert.ok(text.includes(token), "Missing " + token);
    assert.ok(!text.includes("<script src="));
    const script = text.match(/<script>([\s\S]+)<\/script>/)[1];
    new Script(script);
    if (file !== "index.html") assert.ok(!text.includes('rel="manifest"'));
  } else if (file === "sw.js") {
    new Script(text);
    assert.ok(!text.includes("__VERSION__"));
  } else JSON.parse(text);
}
console.log("Only the six expected public assets are present.");
