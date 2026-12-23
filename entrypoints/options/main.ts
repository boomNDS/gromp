import "./backup";
import { browser } from "wxt/browser";
import {
  decode,
  editRule,
  pauseKey,
  prefix,
  restoreRules,
} from "../../lib/rules";

const sites = document.querySelector("#sites") as HTMLElement;
const search = document.querySelector("input[type=search]") as HTMLInputElement;
const version = document.querySelector("small") as HTMLElement;
const manifest = browser.runtime.getManifest();
version.textContent = `v${manifest.version_name ?? manifest.version}`;
function append<K extends keyof HTMLElementTagNameMap>(
  parent: HTMLElement,
  tag: K,
  text: string,
) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
async function render() {
  const data = await browser.storage.local.get(null);
  const groups = new Map<string, HTMLDetailsElement>();
  const open = new Set(
    Array.from(sites.querySelectorAll("details[open]"), (node) => node.id),
  );
  sites.replaceChildren();
  for (const key of Object.keys(data).sort()) {
    const rules = decode(data[key]);
    if (!key.startsWith(prefix) || !Array.isArray(rules) || !rules.length)
      continue;
    const scope = key.slice(prefix.length);
    const host = scope.split("/")[0] ?? "";
    const path = scope.slice(host.length);
    let group = groups.get(host);
    if (!group) {
      group = append(sites, "details", "");
      group.id = host;
      group.open = open.has(host);
      append(group, "summary", host);
      const toggle = append(
        group,
        "button",
        data[pauseKey(host)] ? "Resume website" : "Pause website",
      );
      toggle.onclick = () =>
        browser.storage.local.set({ [pauseKey(host)]: !data[pauseKey(host)] });
      groups.set(host, group);
    }
    const section = append(group, "section", "");
    const heading = append(section, "h2", path || "Entire website");
    if (rules.length > 1) {
      const clear = append(heading, "button", "Restore all");
      clear.onclick = () => {
        if (window.confirm(`Restore all ${rules.length} rules for ${scope}?`))
          void restoreRules(key);
      };
    }
    for (const { selector, enabled, name } of rules) {
      const row = append(section, "div", "");
      const checkbox = append(row, "input", "");
      checkbox.type = "checkbox";
      checkbox.checked = enabled;
      checkbox.setAttribute("aria-label", `Enable ${selector}`);
      checkbox.onchange = () =>
        editRule(key, selector, { enabled: checkbox.checked });
      const info = append(row, "article", "");
      if (name) append(info, "strong", name);
      append(info, "code", selector);
      const rename = append(row, "button", "Rename");
      rename.onclick = () => {
        const label = window.prompt(
          "Rule name (leave blank to reset)",
          name ?? "",
        );
        if (label !== null)
          void editRule(key, selector, { name: label.trim().slice(0, 80) });
      };
      const restore = append(row, "button", "Restore");
      restore.setAttribute("aria-label", `Restore ${selector}`);
      restore.onclick = () => restoreRules(key, [selector]);
    }
  }
  for (const group of groups.values()) {
    const total = group.querySelectorAll("code").length;
    const summary = group.querySelector("summary");
    if (summary)
      append(summary, "span", `${total} ${total === 1 ? "rule" : "rules"}`);
  }
  filter();
}
function filter() {
  let visible = 0;
  for (const group of sites.querySelectorAll("details")) {
    group.hidden = !group.id.includes(search.value.trim().toLowerCase());
    if (!group.hidden) visible++;
  }
  sites.querySelector("p")?.remove();
  if (!visible)
    append(
      sites,
      "p",
      sites.querySelector("details")
        ? "No matching websites."
        : "No hidden elements yet. Open Gromp on a website to get started.",
    );
}
search.oninput = filter;
browser.storage.onChanged.addListener(() => void render());
void render();

browser.commands.getAll().then((commands) => {
  const shortcut = document.querySelector("#shortcut") as HTMLElement;
  const key = commands.find(
    (command) => command.name === "pick-elements",
  )?.shortcut;
  shortcut.textContent = key
    ? `Picker shortcut: ${key}`
    : "Picker shortcut unassigned";
});
