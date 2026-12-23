import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

test("manual releases keep package, release manifest and changelog in sync", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "gromp-version-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (bump, beta = "") =>
    execFileSync(
      process.execPath,
      [resolve(".github/scripts/manual-version.mjs"), bump, beta],
      {
        cwd,
        encoding: "utf8",
        env: { ...process.env, GITHUB_REPOSITORY: "example/gromp" },
        stdio: "pipe",
      },
    ).trim();
  const read = (name) => readFileSync(join(cwd, name), "utf8");
  for (const [bump, beta, expected] of [
    ["patch", "", "0.6.2"],
    ["minor", "", "0.7.0"],
    ["major", "", "1.0.0"],
    ["minor", "42", "0.7.0-beta.42"],
  ]) {
    writeFileSync(join(cwd, "package.json"), '{"version":"0.6.1"}');
    writeFileSync(join(cwd, ".release-please-manifest.json"), '{".":"0.6.1"}');
    writeFileSync(join(cwd, "CHANGELOG.md"), "# Changelog\n\n## 0.6.1\n");
    assert.throws(() => run("invalid"));
    assert.equal(run(bump, beta), `v${expected}`);
    assert.equal(JSON.parse(read("package.json")).version, expected);
    assert.equal(
      JSON.parse(read(".release-please-manifest.json"))["."],
      expected,
    );
    assert.ok(read("CHANGELOG.md").includes(`compare/v0.6.1...v${expected}`));
    assert.ok(read("CHANGELOG.md").endsWith("## 0.6.1\n"));
  }
});
