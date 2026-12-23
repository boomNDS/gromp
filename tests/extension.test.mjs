import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import test from "node:test";
import { chromium } from "playwright";

test("multi-select, undo, persist by hostname, cancel and restore", async (t) => {
  const path = resolve(".output/chrome-mv3");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    executablePath: process.env.CHROMIUM_PATH,
    args: [`--disable-extensions-except=${path}`, `--load-extension=${path}`],
  });
  t.after(() => context.close());
  context.setDefaultTimeout(4000);
  const id = createHash("sha256")
    .update(path)
    .digest("hex")
    .slice(0, 32)
    .replace(/./g, (c) => "abcdefghijklmnop"[Number.parseInt(c, 16)]);
  const page = context.pages()[0];
  await context.route("https://**.example.test/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<aside id="promo-banner"><a href="/wrong">Sale</a></aside><div class="sidebar">Menu</div><p class="ad">Ad 1</p><p class="ad">Ad 2</p><footer id="more" style="margin-top:110vh">More</footer>',
    }),
  );
  await page.goto("https://news.example.test/");
  async function popup() {
    const tab = await context.newPage();
    await page.bringToFront();
    await tab.goto(`chrome-extension://${id}/popup.html`);
    await tab.getByText("news.example.test").waitFor();
    if (process.env.SHOTS)
      await tab.locator("body").screenshot({
        path: `${process.env.SHOTS}-${await tab.locator("li").count()}.png`,
      });
    return tab;
  }
  async function pick(pageOnly = false) {
    const tab = await popup();
    if (pageOnly) {
      await tab.selectOption("#scope", "page");
      await tab.getByText("No page-specific rules.").waitFor();
    }
    await Promise.all([
      tab.waitForEvent("close"),
      tab.locator("#pick").click(),
    ]);
  }
  // Browser accessibility data includes buttons inside the closed shadow root.
  const session = await context.newCDPSession(page);
  async function buttonBounds(name) {
    const { nodes } = await session.send("Accessibility.getFullAXTree");
    const button = nodes.find(
      (node) => node.role?.value === "button" && node.name?.value === name,
    );
    assert.ok(button, `Missing toolbar button ${name}`);
    const { model } = await session.send("DOM.getBoxModel", {
      backendNodeId: button.backendDOMNodeId,
    });
    return model.border;
  }
  async function toolbar(name) {
    const [left, top, , , right, bottom] = await buttonBounds(name);
    await page.mouse.click((left + right) / 2, (top + bottom) / 2);
  }
  async function resize(width, height) {
    await page.setViewportSize({ width, height });
    // Let the resize handler and ResizeObserver finish before reading coordinates.
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  }
  const banner = page.locator("aside");
  const link = page.locator("a");
  const sidebar = page.locator(".sidebar");
  const more = page.locator("footer");
  const hidden = { state: "hidden" };
  await pick();
  await link.hover();
  await page.keyboard.press("ArrowUp");
  await page.mouse.down();
  await page.mouse.up();
  await sidebar.click();
  await sidebar.click();
  await page.keyboard.press("Meta+z");
  assert.equal(await banner.isVisible(), true);
  assert.equal(await sidebar.isVisible(), true);
  assert.equal(page.url(), "https://news.example.test/");
  if (process.env.SHOTS)
    await page.screenshot({
      path: `${process.env.SHOTS}-picker.png`,
      clip: { x: 375, y: 590, width: 530, height: 130 },
    });
  // Put a page control behind the picker and drag the toolbar away from it.
  await page.evaluate(() => {
    const target = document.createElement("button");
    target.id = "covered";
    target.textContent = "Covered target";
    target.style.cssText =
      "position:fixed;bottom:40px;left:50%;transform:translateX(-50%)";
    document.body.append(target);
  });
  const [left, top] = await buttonBounds("Move toolbar");
  await page.mouse.move(left + 8, top + 12);
  await page.mouse.down();
  await page.mouse.move(1100, 100, { steps: 12 });
  await page.mouse.up();
  const [x, y] = await buttonBounds("Move toolbar");
  assert.ok(x > 700 && y < 140);
  await page.locator("#covered").click();
  await buttonBounds("Hide 3");
  await resize(500, 360);
  const [, , right, , , bottom] = await buttonBounds("Hide 3");
  assert.ok(right <= 500 && bottom <= 360);
  await toolbar("Undo");
  await toolbar("Move toolbar");
  assert.ok((await buttonBounds("Move toolbar"))[1] > 180);
  await resize(1280, 720);
  await toolbar("Undo");
  await toolbar("Hide 1");
  await banner.waitFor(hidden);
  await sidebar.waitFor();
  await page.goto("https://news.example.test/next");
  await banner.waitFor(hidden);
  await page.goto("https://other.news.example.test/");
  await banner.waitFor();
  await page.goto("https://news.example.test/");
  await banner.waitFor(hidden);
  await pick();
  await sidebar.click();
  await page.keyboard.press("Escape");
  await page.locator("html > div").waitFor(hidden);
  await sidebar.waitFor();
  await pick();
  await sidebar.click();
  await more.click();
  await page.keyboard.press("Enter");
  await sidebar.waitFor(hidden);
  await more.waitFor(hidden);
  await toolbar("Undo");
  await sidebar.waitFor();
  await more.waitFor();
  assert.equal(await banner.isVisible(), false);
  await pick();
  await sidebar.click();
  await toolbar("Hide 1");
  await sidebar.waitFor(hidden);
  const tab = await popup();
  await tab.locator("#enabled").uncheck();
  await sidebar.waitFor();
  await banner.waitFor();
  await tab.locator("#enabled").check();
  await sidebar.waitFor(hidden);
  const toggle = tab.getByRole("checkbox", { name: "Enable Sidebar" });
  await toggle.uncheck();
  await sidebar.waitFor();
  assert.equal(await banner.isVisible(), false);
  await toggle.check();
  await sidebar.waitFor(hidden);
  await tab.getByRole("button", { name: "Preview Sidebar" }).click();
  await sidebar.waitFor();
  assert.equal(
    await sidebar.evaluate((el) => getComputedStyle(el).outlineStyle),
    "dashed",
  );
  await tab.getByRole("button", { name: "Restore Promo banner" }).click();
  await banner.waitFor();
  await tab.getByRole("button", { name: "Restore Sidebar" }).click();
  await sidebar.waitFor();
  await tab.close();
  await pick();
  await link.click();
  await sidebar.click();
  await toolbar("Hide 2");
  await link.waitFor(hidden);
  await sidebar.waitFor(hidden);
  await page.reload();
  await link.waitFor(hidden);
  await sidebar.waitFor(hidden);
  const finalPopup = await popup();
  await finalPopup.getByRole("button", { name: "Restore all" }).click();
  await link.waitFor();
  await sidebar.waitFor();
  await finalPopup.getByText("Nothing hidden on this site.").waitFor();

  await finalPopup.close();
  await page.goto("https://news.example.test/articles?source=test");
  await pick(true);
  await sidebar.click();
  await toolbar("Hide 1");
  await sidebar.waitFor(hidden);
  await page.evaluate(() => history.pushState(null, "", "/other"));
  await sidebar.waitFor();
  await page.goto("https://news.example.test/articles");
  await sidebar.waitFor(hidden);
  await pick();
  await link.click();
  await toolbar("Hide 1");
  await link.waitFor(hidden);
  const current = await popup();
  const manifest = await current.evaluate(() => chrome.runtime.getManifest());
  assert.equal(
    await current.locator("#version").textContent(),
    `v${manifest.version_name ?? manifest.version}`,
  );
  const [manager] = await Promise.all([
    context.waitForEvent("page"),
    current.getByText("Manage sites").click(),
  ]);
  await manager.locator("summary").click();
  await manager.getByText("/articles", { exact: true }).waitFor();
  await manager.getByText("Entire website", { exact: true }).waitFor();
  if (process.env.SHOTS)
    await manager
      .locator("body")
      .screenshot({ path: `${process.env.SHOTS}-sites.png` });
  await manager.getByRole("button", { name: "Restore div.sidebar" }).click();
  await sidebar.waitFor();
  assert.equal(await link.isVisible(), false);
  await manager.getByText("1 rule", { exact: true }).waitFor();

  manager.once("dialog", (dialog) => dialog.accept("Sale link"));
  await manager.getByText("Rename").click();
  await manager.getByText("Sale link").waitFor();
  await page.bringToFront();
  await pick();
  await page.locator(".ad").first().click();
  await toolbar("Select similar (2)");
  await toolbar("Hide 2");
  await page.locator(".ad").last().waitFor(hidden);
  await page.evaluate(() =>
    document.body.insertAdjacentHTML("beforeend", '<p class="ad">New</p>'),
  );
  await page.locator(".ad").last().waitFor(hidden);
  const updated = await popup();
  await updated.getByText("Sale link").waitFor();
  await sidebar.click({ button: "right" });
  await page.keyboard.press("Escape");
  await updated.evaluate(async () => {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    await chrome.tabs.sendMessage(tab.id, { action: "context" });
  });
  await sidebar.waitFor(hidden);

  const commands = await manager.evaluate(() => chrome.commands.getAll());
  assert.ok(commands.some((c) => c.name === "pick-elements"));
  const [download] = await Promise.all([
    manager.waitForEvent("download"),
    manager.locator("#export").click(),
  ]);
  const backup = await download.path();
  await manager.getByRole("button", { name: "Restore p.ad" }).click();
  await page.locator(".ad").first().waitFor();
  const input = manager.locator("input[type=file]");
  await input.setInputFiles(backup);
  await manager.getByText("Added 1 rule.", { exact: false }).waitFor();
  await page.locator(".ad").first().waitFor(hidden);
  await input.setInputFiles(backup);
  await manager.getByText("Added 0 rules.", { exact: false }).waitFor();
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        format: "gromp-1",
        settings: { "hidden:news.example.test": ["footer", "x {color:red}"] },
      }),
    ),
  });
  await manager.getByText("Import failed.", { exact: false }).waitFor();
  await more.waitFor();
  await page.evaluate(() => document.querySelector(".sidebar").remove());
  const diagnostics = await popup();
  await diagnostics.getByText("No match on this page").waitFor();
  await manager.evaluate(() =>
    chrome.storage.local.set({ "hidden:news.example.test": ["footer"] }),
  );
  await more.waitFor(hidden);
  await link.waitFor();
});
