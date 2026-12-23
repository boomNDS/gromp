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

Enable **Allow GitHub Actions to create and approve pull requests** under [Settings → Actions → General](https://github.com/boomNDS/gromp/settings/actions) if it is disabled. Release Please uses the built-in GitHub token. Review and merge release PRs yourself.

1. Merge changes into `main` with [Conventional Commit](https://www.conventionalcommits.org/) subjects. Use `fix(picker): keep the toolbar visible` for a patch, `feat(rules): add search` for a minor version, or `feat(rules)!: replace the backup format` for a breaking major version. Use the same format for squash commit titles.
2. After checks pass, [Release Please](https://github.com/googleapis/release-please-action) opens or updates a release PR for releasable changes. Documentation and CI changes alone do not trigger a version bump.
3. Review the proposed `package.json` version, `.release-please-manifest.json` and `CHANGELOG.md`. If GitHub requests approval to run checks, review the changes before approving. Squash and merge the release PR when ready.
4. The [release workflow](https://github.com/boomNDS/gromp/actions/workflows/release.yml) tests the merged build, creates the tag and a draft, then attaches the verified ZIP and SHA-256 checksum before publishing. Check [Releases](https://github.com/boomNDS/gromp/releases) for both downloads. Browser store submission stays manual.

If publishing fails after the draft is created, rerun only the failed jobs on that run. Avoid moving an existing tag. For an emergency manual release, the workflow also accepts a new stable `vMAJOR.MINOR.PATCH` tag on a commit whose package and release manifest versions both match. Use only one release path per version.

### Manual release

Go to [Actions → CI and release](https://github.com/boomNDS/gromp/actions/workflows/release.yml), select **Run workflow** and choose `main`. Use this instead of merging a Release Please PR for the same version. Close any superseded release PR.

| Input                    | Behavior                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| Release type             | Patch by default. From 0.6.1, patch gives 0.6.2, minor gives 0.7.0 and major gives 1.0.0.           |
| Release title            | Leave blank for `Gromp vX.Y.Z`.                                                                     |
| Additional release notes | Optional Markdown appended to the generated notes.                                                  |
| Pre-release              | Creates a beta tag such as `v0.6.2-beta.42` using the workflow run number. Leaves `main` unchanged. |
| Keep as draft            | Leaves the GitHub release unpublished. The tag and any stable version commit are still pushed.      |

After checks pass, a stable manual release pushes the version commit and tag together. This requires permission to push to `main`. If branch protection requires pull requests, use the Release Please PR flow for stable versions. To preview without changing `main`, select both **Pre-release** and **Keep as draft**. The beta tag will still be visible.
