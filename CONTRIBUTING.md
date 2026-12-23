# Contributing to Gromp

For bugs and feature ideas, [open an issue](https://github.com/boomNDS/gromp/issues/new/choose). For a possible vulnerability, follow [SECURITY.md](SECURITY.md) before sharing details.

## Run Gromp locally

Use Git with SHA-256 repository support, Node.js 24 and the Bun version pinned in [`.tool-versions`](.tool-versions). Fork the repository and clone your fork.

If you use asdf with the Bun plugin, run `asdf install bun` in the project root. Check `bun --version` against the pin. If a standalone installation takes precedence, run `export PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"` in that terminal or use `asdf exec bun` for each command.

```sh
bun install --frozen-lockfile
bun run dev
```

For a production build, run `bun run build`. Load `.output/chrome-mv3` as an unpacked extension in Chrome or Brave. After rebuilding, reload the extension and refresh your test tabs. Use a separate browser profile with sample rules.

## Make a change

Create a branch from the latest `main`. Keep each pull request focused on one behavior.

- The picker lives in `lib/picker.ts`. Page interaction lives in `entrypoints/content.ts`.
- Rule storage lives in `lib/rules.ts`. Preserve existing rules and keep data on the device.
- The popup and site manager live in `entrypoints/popup/` and `entrypoints/options/`.
- Add coverage in `tests/` for behavior changes. Use local fixtures and invented hostnames.

## Verify and submit

Install Playwright's Chromium once with `bunx playwright install chromium`. On Linux, use `bunx playwright install --with-deps chromium`. You can also set `CHROMIUM_PATH` to a Chrome for Testing executable.

```sh
bun run format
bun run check
bun run test
```

Review the diff after formatting. Commit related changes together with a short subject such as `fix(picker): keep the toolbar visible after resize`. Include the lockfile if dependencies changed. Leave generated files, browser profiles, private keys and personal rule backups out of Git.

Open a pull request against `main`. Describe how to verify it and include redacted screenshots for UI changes. Flag new permissions, changes to stored data, and any manual checks you skipped.

## Release process for maintainers

1. Update the version in `package.json`, the README badge and release notes. Merge the changes into `main` and wait for CI to pass.
2. From the verified commit, push a new tag matching the package version.

   ```sh
   version=$(node -p "require('./package.json').version")
   git tag -a "v$version" -m "Gromp v$version"
   git push origin "v$version"
   ```

3. Check the [Release workflow](https://github.com/boomNDS/gromp/actions/workflows/release.yml) and the published ZIP. Only stable `vMAJOR.MINOR.PATCH` tags qualify. The workflow uses GitHub's built-in token. It does not submit the extension to a browser store.

If a published build needs a fix, ship a new version so the previous download stays reproducible.
