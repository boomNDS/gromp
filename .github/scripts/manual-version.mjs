import { readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const manifest = JSON.parse(
  readFileSync(".release-please-manifest.json", "utf8"),
);
const previous = pkg.version;
if (manifest["."] !== previous || !/^\d+\.\d+\.\d+$/.test(previous)) {
  throw Error("Expected matching stable package and release manifest versions");
}

const [bump, beta] = process.argv.slice(2);
const index = ["major", "minor", "patch"].indexOf(bump);
if (index < 0 || (beta && !/^\d+$/.test(beta)))
  throw Error("Invalid release inputs");
const parts = previous.split(".").map(Number);
parts[index]++;
parts.fill(0, index + 1);
if (parts.some((n) => n > 65535))
  throw Error("Version exceeds Chrome's numeric limit");
const version = parts.join(".") + (beta ? `-beta.${beta}` : "");
pkg.version = manifest["."] = version;
const changelog = readFileSync("CHANGELOG.md", "utf8");
const header = "# Changelog\n";
if (!changelog.startsWith(header)) throw Error("Missing changelog heading");
const url = `https://github.com/${process.env.GITHUB_REPOSITORY}/compare/v${previous}...v${version}`;
const entry = `\n## [${version}](${url})\n\n- [View changes since v${previous}](${url}).\n`;

writeFileSync("CHANGELOG.md", header + entry + changelog.slice(header.length));
writeFileSync("package.json", `${JSON.stringify(pkg, null, 2)}\n`);
writeFileSync(
  ".release-please-manifest.json",
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`v${version}`);
