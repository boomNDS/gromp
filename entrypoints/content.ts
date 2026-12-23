import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { pick, selectorFor } from "../lib/picker";
import {
  decode,
  editRule,
  pauseKey,
  readRules,
  restoreRules,
  ruleKey,
} from "../lib/rules";

export default defineContentScript({
  matches: ["http://*/*", "https://*/*"],
  runAt: "document_start",
  main(ctx) {
    const host = location.hostname;
    const pausedKey = pauseKey(host);
    const siteKey = ruleKey(host);
    const pageKey = () => ruleKey(host, location.pathname);
    const sheet = new CSSStyleSheet();
    document.adoptedStyleSheets.push(sheet);
    let revision = 0;
    let timer: number | undefined;
    async function apply(preview?: string) {
      clearTimeout(timer);
      const version = ++revision;
      const keys = [siteKey, pageKey()];
      const data = await browser.storage.local.get([...keys, pausedKey]);
      if (version !== revision) return;
      const active = data[pausedKey]
        ? []
        : keys.flatMap((key) => decode(data[key])).filter((r) => r.enabled);
      sheet.replaceSync(
        active.map((r) => `${r.selector} {display:none!important}`).join("\n"),
      );
      if (preview) {
        sheet.replaceSync(
          `${preview} {outline:4px dashed #f90!important;outline-offset:-4px!important;background-color:#ffda6455!important}`,
        );
        document
          .querySelector(preview)
          ?.scrollIntoView({ block: "center", inline: "nearest" });
        timer = window.setTimeout(() => void apply(), 4000);
      }
    }
    browser.storage.onChanged.addListener((changes, area) => {
      if (
        area === "local" &&
        (changes[pausedKey] || changes[siteKey] || changes[pageKey()])
      )
        void apply();
    });
    let cancel: (() => void) | undefined;
    let currentPath = location.pathname;
    function updatePath() {
      if (currentPath === location.pathname) return;
      currentPath = location.pathname;
      cancel?.();
      void apply();
    }
    if (window.navigation)
      window.navigation.addEventListener("currententrychange", updatePath, {
        signal: ctx.signal,
      });
    else ctx.addEventListener(window, "wxt:locationchange", updatePath);
    void apply();
    let clicked: Element | null = null;
    ctx.addEventListener(
      window,
      "contextmenu",
      (event) => {
        const node = event.target;
        clicked =
          event.isTrusted &&
          node instanceof Element &&
          node !== document.body &&
          document.body?.contains(node)
            ? node
            : null;
      },
      { capture: true },
    );
    async function save(key: string, selectors: string[]) {
      const rules = await readRules(key);
      const added = selectors.filter(
        (s) => !rules.some((r) => r.selector === s),
      );
      await browser.storage.local.set({
        [key]: [
          ...rules,
          ...added.map((selector) => ({ selector, enabled: true })),
        ],
      });
      cancel = showUndo(added.length, () => restoreRules(key, added));
    }
    browser.runtime.onMessage.addListener((msg, _sender, reply) => {
      async function handle() {
        cancel?.();
        const key = msg.pageOnly ? pageKey() : siteKey;
        if (msg.action === "pause") {
          await browser.storage.local.set({ [pausedKey]: msg.paused });
        } else if (msg.action === "toggle") {
          await editRule(key, msg.selector, { enabled: msg.enabled });
        } else if (msg.action === "preview") {
          await apply(msg.selector);
        } else if (msg.action === "pick") {
          if ((await browser.storage.local.get(pausedKey))[pausedKey]) return;
          await apply();
          cancel = pick((selectors) => save(key, selectors));
        } else if (msg.action === "context" && clicked?.isConnected) {
          if ((await browser.storage.local.get(pausedKey))[pausedKey]) return;
          await save(siteKey, [selectorFor(clicked)]);
          clicked = null;
        } else if (msg.action === "restore") {
          await restoreRules(key, [msg.selector]);
        } else if (msg.action === "clear") {
          await restoreRules(key);
        }
        const rules = await readRules(key);
        return {
          host,
          path: location.pathname,
          paused: !!(await browser.storage.local.get(pausedKey))[pausedKey],
          rules: rules.map((rule) => ({
            ...rule,
            matches: document.querySelectorAll(rule.selector).length,
          })),
        };
      }
      handle().then(reply, () => reply(null));
      return true;
    });
  },
});

function showUndo(count: number, restore: () => Promise<void>) {
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial!important;position:fixed!important;bottom:24px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important";
  const shadow = host.attachShadow({ mode: "closed" });
  const toast = document.createElement("div");
  toast.setAttribute("role", "status");
  toast.style.cssText =
    "display:flex;align-items:center;gap:16px;white-space:nowrap;background:#faf7ed;color:#24231f;border:2px solid #24231f;padding:6px 10px 6px 18px;font:600 14px monospace;box-shadow:3px 3px #24231f";
  toast.textContent = `${count} ${count === 1 ? "rule" : "rules"} added`;
  const undo = document.createElement("button");
  undo.textContent = "Undo";
  undo.style.cssText =
    "background:#ffda64;border:1px solid #24231f;padding:9px;color:#24231f;font:700 14px monospace;cursor:pointer";
  const close = () => host.remove();
  undo.onclick = async (event) => {
    if (!event.isTrusted) return;
    await restore();
    close();
  };
  toast.append(undo);
  shadow.append(toast);
  document.documentElement.append(host);
  setTimeout(close, 6000);
  return close;
}
