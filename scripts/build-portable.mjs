import { slideImages, symbols } from "./slide-assets.mjs";
import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  rmSync,
} from "node:fs";
import { createHash } from "node:crypto";
const out = "out";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const save = (f, s) => write(out + "/" + f, s);
const asset = (f) =>
  "data:image/svg+xml;base64," + read("public/" + f).toString("base64");
const code = await build({
  stdin: {
    contents:
      'import React from "react";import {createRoot} from "react-dom/client";import Page from "./app/page.tsx";createRoot(document.getElementById("root")).render(<Page/>)',
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  minify: true,
  target: "es2020",
  define: {
    "process.env.NODE_ENV": '"production"',
    __SLIDE_IMAGES__: JSON.stringify(slideImages()),
    __SLIDE_SYMBOLS__: JSON.stringify(symbols()),
  },
  charset: "utf8",
});
let js = code.outputFiles[0].text;
for (const f of ["station.svg", "favicon.svg"])
  js = js.replaceAll("/" + f, asset(f));
const css = read("app/globals.css", "utf8");
function html(web) {
  return (
    '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#305eec"><title>Roseman Expert</title><link rel="icon" href="' +
    asset("favicon.svg") +
    '">' +
    (web
      ? '<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png">'
      : "") +
    "<style>" +
    css +
    '</style></head><body><div id="root"></div><noscript>Для работы нужен JavaScript.</noscript><script>' +
    js.replace(/<\/script/gi, "<\\/script") +
    "</script></body></html>"
  );
}
const index = html(true),
  standalone = html(false);
save("index.html", index);
save("Roseman-Web.html", standalone);
const icons = [192, 512].map((size) => {
  const src = "icon-" + size + ".png";
  save(src, Buffer.from(read("public/" + src + ".base64", "utf8"), "base64"));
  return { src, sizes: size + "x" + size, type: "image/png" };
});
const manifest = JSON.stringify({
  name: "Roseman Expert",
  short_name: "Roseman",
  id: "./",
  scope: "./",
  start_url: "./index.html",
  display: "standalone",
  theme_color: "#305eec",
  background_color: "#ffffff",
  icons,
});
save("manifest.webmanifest", manifest);
const sw = read("scripts/sw.js", "utf8");
const version = createHash("sha256")
  .update(
    index +
      manifest +
      sw +
      icons.map((i) => read("public/" + i.src + ".base64")).join(""),
  )
  .digest("hex")
  .slice(0, 16);
save("sw.js", sw.replace("__VERSION__", version));
console.log("Portable build", version, Buffer.byteLength(standalone), "bytes");
