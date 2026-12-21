import { slideImages } from "./slide-assets.mjs";
// Run after npm run build with Chrome and playwright-core installed.
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const publicSlide = Buffer.from(slideImages().modules8.split(",")[1], "base64");
const assets = new Map([
  ["index.html", "text/html"],
  ["Roseman-Web.html", "text/html"],
  ["sw.js", "application/javascript"],
  ["manifest.webmanifest", "application/manifest+json"],
  ["icon-192.png", "image/png"],
  ["icon-512.png", "image/png"],
]);
const server = createServer((req, res) => {
  const file = req.url === "/app/" ? "index.html" : req.url.slice(5);
  if (!req.url.startsWith("/app/") || !assets.has(file))
    return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": assets.get(file) });
  res.end(readFileSync("out/" + file));
});
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port + "/app/";
  for (const mode of ["file", "site", "mobile"]) {
    const file = mode === "file";
    const mobile = mode === "mobile";
    const context = await browser.newContext({
      offline: file,
      viewport: { width: mobile ? 390 : 1366, height: 844 },
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (r.url().startsWith("http") && (file || !r.url().startsWith(url)))
        errors.push(r.url());
    });
    if (mobile) await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() { throw new Error("Browser storage unavailable"); },
      });
    });
    console.log("Testing", mode);
    await page.goto(file ? pathToFileURL("out/Roseman-Web.html").href : url);
    await page.waitForSelector("textarea");
    assert.equal(await page.locator("input[type=file]").count(), 0);
    assert.equal(await page.locator(".samples button").count(), 3);
    if (file) {
      const count = await page.evaluate(async () => {
        const urls = document.querySelector("script").textContent.match(/data:image\/webp;base64,[a-z0-9+/=]+/gi);
        for (const url of urls) {
          const img = new Image();
          img.src = url;
          await img.decode();
          if (img.naturalWidth !== 1600) throw Error("Invalid slide size");
        }
        return urls.length;
      });
      assert.equal(count, 226);
      console.log("Decoded all 226 slides offline");
    }
    if (!file) {
      await page.waitForFunction(() => !!navigator.serviceWorker.controller);
      await page.click(".getapp");
      const [download] = await Promise.all([
        page.waitForEvent("download"), page.click("a.down"),
      ]);
      assert.deepEqual(readFileSync(await download.path()), readFileSync("out/Roseman-Web.html"));
      await page.click(".close");
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector("textarea");
    }
    await page.locator(".samples button").first().click();
    assert.match(await page.innerText(".body"), /Global_CH/);
    assert.match(await page.innerText(".source"), /Слайд 8/);
    await page.click(".source");
    assert.match(await page.innerText(".orig"), /Global_CH/);
    const picture = page.locator(".slide img");
    await picture.evaluate(img => img.decode());
    assert.equal(await picture.evaluate(img => img.naturalWidth), 1600);
    assert.match(await page.innerText(".slide figcaption"), /закрытыми данными/);
    await picture.click();
    await page.waitForSelector(".slideWindow .enlarged");
    await page.click(".slideActions button");
    await page.getByLabel("Следующий слайд").click();
    assert.match(await page.innerText(".orig"), /Dor_Cell/);
    await page.getByLabel("Предыдущий слайд").click();
    assert.match(await page.innerText(".orig"), /Global_CH/);
    const [saved] = await Promise.all([
      page.waitForEvent("download"), page.click(".slideActions a"),
    ]);
    assert.equal(saved.suggestedFilename(), "modules8-redacted.webp");
    assert.ok(readFileSync(await saved.path()).equals(publicSlide));
    await page.click(".close");
    await page.getByText("HE", { exact: true }).click();
    await page.fill("textarea", "איזו מסלקה בודקת את מגבלות התדלוק בדור אלון?");
    await page.press("textarea", "Enter");
    assert.match(await page.innerText('.body[dir="rtl"]'), /Global_CH/);
    await page.locator(".source").last().click();
    await picture.evaluate(img => img.decode());
    await page.getByLabel("השקופית הבאה").click();
    assert.match(await page.innerText(".orig"), /Dor_Cell/);
    await page.click(".close");
    if (!mobile) {
      await page.getByText("RU", { exact: true }).click();
      await page.click(".mode");
      await page.check("input[type=checkbox]");
      await page.click(".close");
      await page.waitForFunction(() => Object.values(localStorage).some(
        (v) => v.includes('"save":true'),
      ));
      await page.reload();
      await page.click(".line button");
      assert.equal(await page.locator(".body").count(), 2);
      await page.click(".mode");
      page.once("dialog", (d) => d.accept());
      await page.getByText("Очистить историю").click();
      await page.waitForSelector(".samples");
      await page.locator("aside").getByText("База знаний").click();
      assert.equal(await page.locator(".books button").count(), 12);
      await page.locator(".books button").first().click();
      await page.locator(".entry").first().click();
      await picture.evaluate(img => img.decode());
      await page.click(".close");
      await page.locator("aside").getByText("Словарь").click();
      assert.equal(await page.locator(".entry").count(), 74);
      await page.locator(".entry").first().click();
      assert.equal(await picture.count(), 0);
    }
    // Reproduce the Hebrew question in the dark theme with the network disabled.
    await page.keyboard.press("Escape");
    if (!mobile) {
      await page.click("aside .new");
      await page.getByText("HE", { exact: true }).click();
    }
    await page.locator("header button").last().click();
    await page.fill("textarea", "איך נראה ממשק CVS?");
    await page.press("textarea", "Enter");
    const article = page.locator("article").last();
    const preview = article.locator(".screenPreview");
    await preview.waitFor();
    assert.equal(await preview.getAttribute("data-slide"), "cvs5");
    assert.equal(await article.locator(".source").count(), 0);
    assert.match(await article.locator(".body").innerText(), /הממשק/);
    assert.ok(await preview.locator("img").evaluate(async img => {
      await img.decode();
      const crop = img.parentElement.getBoundingClientRect();
      const frame = img.getBoundingClientRect();
      return img.naturalWidth === 1600 && crop.width > 230 && crop.height > 200 &&
        crop.left >= 0 && crop.right <= innerWidth + 1 && crop.top < innerHeight &&
        Math.abs((crop.left - frame.left) / frame.width - 51/400) < 0.002;
    }));
    await preview.click();
    assert.match(await page.innerText(".orig"), /לשונית פעילות/);
    await page.click(".close");
    await article.getByText("סטטוס קוראים", { exact: true }).click();
    assert.equal(await preview.getAttribute("data-slide"), "cvs7");
    await page.fill("textarea", "Как выглядит интерфейс CVS?");
    await page.press("textarea", "Enter");
    await page.waitForSelector('article:last-of-type .screenPreview[data-slide="cvs5"]');
    assert.match(await article.locator(".body").innerText(), /интерфейс CVS/);
    await page.fill("textarea", "Что такое CVS?");
    await page.press("textarea", "Enter");
    await page.waitForSelector("article:last-of-type .source");
    assert.equal(await article.locator(".screens").count(), 0);
    console.log("Verified Hebrew and Russian CVS screenshots, tab switching and glossary in", mode);
    if (mode === "site") {
      await page.goto(url + "?demo=1#cvs");
      await page.waitForSelector('.screenPreview[data-slide="cvs5"]');
      await page.locator("aside .new").click();
      await page.waitForSelector(".samples");
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  server.close();
  await browser.close();
}
