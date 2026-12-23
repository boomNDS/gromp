import { browser } from "wxt/browser";
import { decode, prefix, type Rule } from "../../lib/rules";

const download = document.querySelector("#export") as HTMLButtonElement;
const upload = document.querySelector("#import") as HTMLButtonElement;
const file = document.querySelector("input[type=file]") as HTMLInputElement;
const status = document.querySelector("[role=status]") as HTMLElement;

download.onclick = async () => {
  const data = await browser.storage.local.get(null);
  const entries = Object.entries(data).filter(
    ([key]) => key.startsWith(prefix) || key.startsWith("paused:"),
  );
  const json = JSON.stringify({
    format: "gromp-1",
    settings: Object.fromEntries(entries),
  });
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "gromp-rules.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

function validate(rule: Rule) {
  if (
    !rule ||
    typeof rule.selector !== "string" ||
    typeof rule.enabled !== "boolean" ||
    (rule.name !== undefined &&
      (typeof rule.name !== "string" || rule.name.length > 80))
  )
    throw Error();
  // Only accept selectors. Never interpolate imported declarations or at-rules.
  document.createDocumentFragment().querySelector(rule.selector);
  const sheet = new CSSStyleSheet();
  sheet.insertRule(`${rule.selector} {display:none!important}`);
  if (!(sheet.cssRules[0] instanceof CSSStyleRule)) throw Error();
  return {
    selector: rule.selector,
    enabled: rule.enabled,
    name: rule.name ?? "",
  };
}

async function merge(text: string) {
  const backup = JSON.parse(text);
  if (
    backup?.format !== "gromp-1" ||
    !backup.settings ||
    typeof backup.settings !== "object" ||
    Array.isArray(backup.settings)
  )
    throw Error();
  const current = await browser.storage.local.get(null);
  const changes: Record<string, Rule[] | boolean> = {};
  let count = 0;
  for (const [key, value] of Object.entries(backup.settings)) {
    const paused = key.startsWith("paused:");
    if (!paused && !key.startsWith(prefix)) throw Error();
    const scope = key.slice(key.indexOf(":") + 1);
    const url = new URL(`https://${scope}`);
    if (
      scope !== url.hostname &&
      (paused || scope !== url.hostname + url.pathname)
    )
      throw Error();
    if (paused) {
      if (typeof value !== "boolean") throw Error();
      if (!(key in current)) changes[key] = value;
      continue;
    }
    if (!Array.isArray(value)) throw Error();
    const rules = decode(current[key]);
    const known = new Set(rules.map((r) => r.selector));
    for (const item of decode(value)) {
      const rule = validate(item);
      if (known.has(rule.selector)) continue;
      known.add(rule.selector);
      rules.push(rule);
      count++;
      changes[key] = rules;
    }
  }
  await browser.storage.local.set(changes);
  return count;
}

upload.onclick = () => file.click();
file.onchange = async () => {
  const selected = file.files?.[0];
  if (!selected) return;
  file.value = "";
  try {
    if (selected.size > 12 * 1024 * 1024) throw Error();
    const added = await merge(await selected.text());
    status.textContent = `Added ${added} ${added === 1 ? "rule" : "rules"}. Existing rules kept.`;
  } catch {
    status.textContent =
      "Import failed. Check the Gromp backup file and available storage.";
  }
};
