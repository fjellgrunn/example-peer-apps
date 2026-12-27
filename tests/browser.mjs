import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright";
import { lessons } from "../guide/lessons.mjs";
import { snippet } from "../guide/snippets.mjs";

const engine = process.env.ENGINE ?? "chromium";
const executablePath = process.env["FJELL_BROWSER_" + engine.toUpperCase()];
const browser = await { chromium, firefox, webkit }[engine].launch({
  executablePath,
});
const base =
  process.env.QUICKSTART_BASE ??
  pathToFileURL(resolve(".build/quickstarts") + "/").href;
const axe = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);
const errors = [];
const file = base.startsWith("file:");
const viewport = { width: 1240, height: 810 };
const pages = ["index", ...lessons.map((l) => l.slug)];
const opts = {
  viewport,
  offline: file && engine === "chromium",
  reducedMotion: "reduce",
};
const url = (slug) => new URL(slug + ".html", base).href;
let layouts = 0,
  actions = 0,
  scans = 0;
async function open(options = {}) {
  const page = await browser.newPage({ ...opts, ...options });
  // WebKit and Firefox can disable file: itself in emulated offline mode.
  // Block all network loads and keep asserting that no request is attempted.
  if (file) {
    await page.context().route(/^https?:/i, (route) => route.abort());
    await page.context().routeWebSocket(/.*/, (socket) => {
      errors.push("Unexpected WebSocket");
      return socket.close();
    });
  }
  page.setDefaultTimeout(6000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (req) => {
    const target = new URL(req.url());
    if (file && ["http:", "https:"].includes(target.protocol))
      errors.push("Unexpected network request " + target.origin);
    // In Chromium axe reads the linked local stylesheet again via XHR.
    const css =
      target.href.startsWith(base) &&
      /^field-[a-f0-9]{12}\.css$/.test(target.href.slice(base.length));
    const metrics =
      !file &&
      ["cloudflareinsights.com", "getfjell.com"].includes(target.hostname) &&
      target.pathname === "/cdn-cgi/rum";
    if (
      ["fetch", "xhr", "websocket"].includes(req.resourceType()) &&
      !css &&
      !metrics
    )
      errors.push("Unexpected service call " + target.pathname);
  });
  page.on("response", (res) => {
    if (res.status() >= 400)
      errors.push([res.status(), res.url().split("?")[0]]);
  });
  return page;
}
async function layout(page, width) {
  await page.setViewportSize({ width, height: 850 });
  const delta = await page.evaluate(async () => {
    await document.fonts.ready;
    return (
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
    );
  });
  assert.ok(delta <= 1, page.url() + " overflows " + width + " by " + delta);
  layouts++;
}
async function audit(page) {
  if (process.env.AXE === "0") return;
  if (!(await page.evaluate(() => typeof window.axe === "object")))
    await page.addScriptTag({ content: axe });
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"],
        },
      })
    ).violations.map((v) => [
      v.id,
      v.nodes.map((n) => [n.target, n.failureSummary]),
    ]),
  );
  assert.deepEqual(
    violations,
    [],
    page.url() + " " + JSON.stringify(violations),
  );
  scans++;
}
try {
  const page = await open();
  const rows = async () => page.locator("#rows").textContent();
  const result = async () =>
    JSON.parse(await page.locator("#payload").textContent());
  const step = async () => {
    await page.locator("#advance").focus();
    await page.keyboard.press("Enter");
    actions++;
  };
  for (const slug of pages) {
    await page.goto(url(slug));
    assert.equal(await page.locator("main h1").count(), 1);
    assert.doesNotMatch(await page.locator("main h1").innerText(), /\?$/);
    for (const width of [320, 360, 390, 540, 768, 1024, 1440])
      await layout(page, width);
    await audit(page);
    if (slug === "index") {
      assert.deepEqual(
        await page
          .locator(".row")
          .evaluateAll((rows) => rows.map((r) => r.getAttribute("href"))),
        pages.slice(1).map((s) => s + ".html"),
      );
      continue;
    }
    const item = lessons.findIndex((l) => l.slug === slug);
    assert.equal(
      await page.locator(".excerpt code").textContent(),
      snippet(item).code,
    );
    await page.locator(".copy").first().click();
    await page
      .locator(".copy")
      .first()
      .filter({ hasText: /Copied|Selected/ })
      .waitFor();
    assert.match(
      await page.locator(".copy").first().textContent(),
      /Copied|Selected/,
    );
    await page.locator(".payload summary").click();
    await layout(page, 320);
    const start = await result();
    await step();
    await page.locator("#back").click();
    assert.deepEqual(await result(), start);
    const settings = page.locator("#settings select");
    switch (slug) {
      case "build-board": {
        assert.equal(start.observedCount, 3);
        assert.equal(start.confirmedCount, null);
        await step();
        assert.equal((await result()).confirmedCount, 2);
        await step();
        assert.match(await rows(), /Test 1/);
        await settings.selectOption({ index: 1 });
        assert.equal((await result()).ids, null);
        await settings.selectOption({ index: 0 });
        await step();
        await step();
        assert.equal((await result()).ids, null);
        await step();
        assert.match(await rows(), /Test 0/);
        await step();
        assert.equal((await result()).gaps.linux, "disputed");
        await step();
        assert.deepEqual((await result()).ids, {
          linux: [0],
          mac: [2],
          win: [],
        });
        break;
      }
      case "offline-reader": {
        await step();
        assert.deepEqual(await result(), { error: "BELOW_FLOOR" });
        await step();
        assert.equal((await result()).confirmedCount, null);
        await step();
        assert.deepEqual((await result()).ids, [["mac", 2]]);
        await step();
        assert.match(await rows(), /Linux 0/);
        await step();
        assert.deepEqual(await result(), { error: "DENIED" });
        assert.doesNotMatch(await rows(), /Mac 2|Linux 0/);
        break;
      }
      case "history": {
        assert.match(
          await page.locator("#engine").textContent(),
          /WebAssembly/,
        );
        for (let i = 0; i < 5; i++) {
          for (const rev of [0, 1, 2])
            for (const size of [0, 1]) {
              await settings.nth(0).selectOption({ index: rev });
              await settings.nth(1).selectOption({ index: size });
              const payload = await result();
              assert.equal(payload.required.linux, rev + 2);
              const owner = [2, 3, 3, 3, 4][i];
              const gap =
                owner > rev + 2
                  ? "unavailable-history"
                  : i === 3
                    ? "disputed"
                    : owner < rev + 2
                      ? "outdated"
                      : i === 1
                        ? "insufficient-detail"
                        : null;
              assert.deepEqual(
                payload.pages[0].gaps,
                gap ? [["linux", gap]] : [],
              );
              assert.equal(payload.pages.length, gap || size ? 1 : 2);
              await layout(page, 320);
            }
          if (i < 4) await step();
        }
        break;
      }
      case "watch-desk": {
        for (let i = 0; i < 4; i++) await step();
        assert.match(await rows(), /withdrawn/);
        assert.doesNotMatch(await rows(), /readiness-timeout/);
        assert.match(await rows(), /unexpected-order/);
        await settings.selectOption({ index: 1 });
        assert.match(await rows(), /0 events/);
        assert.doesNotMatch(JSON.stringify(await result()), /labels|ids/i);
        await settings.selectOption({ index: 0 });
        await step();
        assert.match(await rows(), /Linux 0/);
        await step();
        assert.deepEqual(await result(), {
          countEvents: 0,
          identityEvents: [],
        });
        break;
      }
      case "team-sheet": {
        assert.equal(start.roster.players[0].id, "0");
        assert.equal(start.roster.players[0].registration, 0);
        await step();
        assert.equal(await settings.isDisabled(), true);
        assert.equal((await result()).decision, "Offline");
        for (let i = 2; i < 5; i++) {
          await step();
          assert.equal(await settings.isEnabled(), true);
          assert.equal(
            (await result()).decision,
            i === 4 ? "match" : "conflict",
          );
          for (const option of [2, 0, 1]) {
            await settings.selectOption({ index: option });
            assert.equal(
              (await result()).decision,
              option === 2 ? "match" : "conflict",
            );
          }
        }
        assert.match(
          await page.locator("#description").textContent(),
          /Only Reviewed/,
        );
        await page.locator("#lab summary").click();
        break;
      }
    }
    await layout(page, 320);
    await audit(page);
    assert.equal(await page.locator("#advance").textContent(), "Start again");
    await step();
    assert.deepEqual(await result(), start);
    await step();
    await page.locator("#reset").click();
    assert.deepEqual(await result(), start);
  }
  await page.close();
  for (const blocked of ["missing", "throws"]) {
    const fallback = await open();
    await fallback.addInitScript((which) => {
      if (which === "missing") window.WebAssembly = undefined;
      else
        window.WebAssembly.Module = class {
          constructor() {
            throw new Error("Wasm initialization blocked");
          }
        };
    }, blocked);
    await fallback.goto(url("history"));
    assert.match(await fallback.locator("#engine").textContent(), /replay/);
    await fallback.locator("#advance").click();
    assert.match(
      await fallback.locator("#rows").textContent(),
      /unavailable-history/,
    );
    await fallback.close();
  }
  const plain = await open({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 790 },
  });
  for (const slug of pages) {
    await plain.goto(url(slug) + (slug === "index" ? "#guides" : "#run"));
    if (slug === "index") assert.equal(await plain.locator(".row").count(), 5);
    else {
      assert.equal(await plain.locator(".walk li").count(), 3);
      assert.match(
        await plain.locator("#run code").first().textContent(),
        /git clone --depth 1 --branch docs-2026-12-27 /,
      );
      assert.equal(await plain.locator(".copy:visible").count(), 0);
    }
  }
  await plain.close();
  assert.deepEqual(errors, []);
  console.log(engine, browser.version(), {
    layouts,
    actions,
    scans,
    offline: file,
    scriptFree: 6,
    wasmFallbacks: 2,
  });
} finally {
  await browser.close();
}
