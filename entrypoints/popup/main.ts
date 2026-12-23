import { browser } from "wxt/browser";
import type { Rule } from "../../lib/rules";

const enabled = document.querySelector("#enabled") as HTMLInputElement;
const siteSwitch = document.querySelector("#switch") as HTMLElement;
enabled.onchange = () => run("pause", undefined, enabled.checked);
const version = document.querySelector("#version") as HTMLElement;
const manifest = browser.runtime.getManifest();
version.textContent = `v${manifest.version_name ?? manifest.version}`;
const scope = document.querySelector("#scope") as HTMLSelectElement;
scope.onchange = () => run("list");
const site = document.querySelector("#site") as HTMLElement;
const pick = document.querySelector("#pick") as HTMLButtonElement;
const clear = document.querySelector("#clear") as HTMLButtonElement;
const count = document.querySelector("#count") as HTMLElement;
const section = document.querySelector("section") as HTMLElement;
const list = document.querySelector("ul") as HTMLUListElement;
const status = document.querySelector("#status") as HTMLElement;

async function run(action: string, selector?: string, active?: boolean) {
  try {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.id === undefined) throw Error();
    const result: {
      host: string;
      path: string;
      paused: boolean;
      rules: (Rule & { matches: number })[];
    } = await browser.tabs.sendMessage(tab.id, {
      action,
      selector,
      enabled: active,
      paused: !active,
      pageOnly: scope.value === "page",
    });
    if (!result) throw Error();
    if (action === "pick") {
      window.close();
      return;
    }
    enabled.checked = !result.paused;
    siteSwitch.hidden = false;
    scope.disabled = false;
    site.title = site.textContent =
      result.host + (scope.value === "page" ? result.path : "");
    pick.disabled = result.paused;
    const rules = result.rules;
    section.hidden = !rules.length;
    status.textContent = result.paused
      ? "Paused on this website."
      : rules.length
        ? ""
        : scope.value === "page"
          ? "No page-specific rules."
          : "Nothing hidden on this site.";
    count.textContent = `${scope.value === "page" ? "Page" : "Site"} rules (${rules.length})`;
    clear.hidden = rules.length < 2;
    list.replaceChildren();
    for (const {
      selector: rule,
      enabled: active,
      matches,
      name: custom,
    } of rules) {
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = active;
      checkbox.onchange = () => run("toggle", rule, checkbox.checked);
      const preview = document.createElement("button");
      preview.type = "button";
      preview.textContent = "View";
      preview.disabled = !matches;
      preview.title =
        "Show the original page and highlight matches for 4 seconds";
      preview.onclick = () => run("preview", rule);
      const row = document.createElement("li");
      const label = document.createElement("code");
      label.textContent = rule;
      label.title = rule;
      const restore = document.createElement("button");
      restore.type = "button";
      restore.textContent = "Restore";
      restore.onclick = () => run("restore", rule);
      const details = document.createElement("div");
      const name = document.createElement("span");
      const last = rule.split(" > ").at(-1) ?? rule;
      const readable = last
        .replace(/^[^.]*[.#]/, "")
        .replace(/:nth-of-type\((\d+)\)/, " $1")
        .replace(/[-_]+/g, " ");
      const tags: Record<string, string> = {
        a: "Link",
        div: "Block",
        span: "Text",
        img: "Image",
        p: "Paragraph",
        nav: "Navigation",
      };
      const title =
        last.includes(":nth-of-type(") && !last.includes(".")
          ? readable.replace(/^[a-z]+/, (tag) => tags[tag] ?? tag)
          : readable;
      name.textContent =
        custom || title.charAt(0).toUpperCase() + title.slice(1);
      restore.setAttribute("aria-label", `Restore ${name.textContent}`);
      details.append(name, label);
      if (!matches) {
        const warning = document.createElement("small");
        warning.textContent = "No match on this page";
        details.append(warning);
      }
      checkbox.setAttribute("aria-label", `Enable ${name.textContent}`);
      preview.setAttribute("aria-label", `Preview ${name.textContent}`);
      row.append(checkbox, details, preview, restore);
      list.append(row);
    }
  } catch {
    site.textContent = "Unavailable on this page";
    scope.disabled = true;
    pick.disabled = true;
    section.hidden = true;
    status.textContent =
      "Open a regular website and refresh it. Chrome restricts access to some pages.";
  }
}
pick.onclick = () => run("pick");
clear.onclick = () => run("clear");
void run("list");
