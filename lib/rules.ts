import { browser } from "wxt/browser";

export type Rule = { selector: string; enabled: boolean; name?: string };
export const prefix = "hidden:";
export const pauseKey = (host: string) => `paused:${host}`;
export const ruleKey = (host: string, path = "") => prefix + host + path;

// v0.2 stored plain selectors. Upgrade only when a scope is edited.
export function decode(value: unknown): Rule[] {
  return Array.isArray(value)
    ? value.map((item) =>
        typeof item === "string" ? { selector: item, enabled: true } : item,
      )
    : [];
}
export async function readRules(key: string) {
  return decode((await browser.storage.local.get(key))[key]);
}
export async function editRule(
  key: string,
  selector: string,
  patch: Partial<Omit<Rule, "selector">>,
) {
  const rules = await readRules(key);
  const rule = rules.find((r) => r.selector === selector);
  if (!rule) return;
  Object.assign(rule, patch);
  await browser.storage.local.set({ [key]: rules });
}
export async function restoreRules(key: string, selectors?: string[]) {
  if (selectors) {
    const remaining = (await readRules(key)).filter(
      (r) => !selectors.includes(r.selector),
    );
    if (remaining.length)
      return browser.storage.local.set({ [key]: remaining });
  }
  await browser.storage.local.remove(key);
}
