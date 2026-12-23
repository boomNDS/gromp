import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";

export default defineBackground(() => {
  browser.commands.onCommand.addListener(async (command) => {
    if (command !== "pick-elements") return;
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.id !== undefined)
      await browser.tabs
        .sendMessage(tab.id, { action: "pick" })
        .catch(() => {});
  });
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.removeAll().then(() =>
      browser.contextMenus.create({
        id: "hide",
        title: "Hide this element on this website",
        contexts: ["all"],
        documentUrlPatterns: ["https://*/*", "http://*/*"],
      }),
    );
  });
  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === "hide" && tab?.id !== undefined && !info.frameId)
      void browser.tabs
        .sendMessage(tab.id, { action: "context" })
        .catch(() => {});
  });
});
