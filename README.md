<img src="docs/gromp.png" width="96" height="96" alt="Gromp, a yellow pixel monster with two fangs">

# Gromp

[![CI](https://github.com/boomNDS/gromp/actions/workflows/ci.yml/badge.svg)](https://github.com/boomNDS/gromp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Version 0.6.1](https://img.shields.io/badge/version-0.6.1-FFDA64?style=flat)](#releases)
[![WXT](https://img.shields.io/badge/WXT-087F5B?style=flat)](https://wxt.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Bun](https://img.shields.io/badge/Bun-24231F?style=flat&logo=bun&logoColor=white)](https://bun.sh/)
[![Biome](https://img.shields.io/badge/Biome-60A5FA?style=flat&logo=biome&logoColor=white)](https://biomejs.dev/)
[![Chrome](https://img.shields.io/badge/Chrome-4285F4?style=flat&logo=googlechrome&logoColor=white)](#install-locally)
[![Brave](https://img.shields.io/badge/Brave-FB542B?style=flat&logo=brave&logoColor=white)](#install-locally)

Pick and hide distracting elements in Chrome and Brave. Save rules for a single page or an entire website, and restore them anytime.

![Gromp popup showing two hidden elements and their restore controls](docs/popup.png)

## Install locally

Download the Chrome ZIP from [GitHub Releases](https://github.com/boomNDS/gromp/releases) when available. Extract it into a permanent folder. Follow steps 2–4 below, selecting the extracted folder containing `manifest.json` in step 3.

For a source build, use Node.js 24 and the Bun version in [`.tool-versions`](.tool-versions). See [local setup](CONTRIBUTING.md#run-gromp-locally) for asdf instructions.

1. Run `bun install` and `bun run build` if you don't already have the build output.
2. Open `brave://extensions` or `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.
3. Choose `.output/chrome-mv3`. On macOS, press Command + Shift + G in the folder picker to enter the path.
4. Refresh any already-open tabs. Pin Gromp from Chrome's Extensions menu for quick access.

To update an existing unpacked install, rebuild and click **Reload** on the extension card. Refresh your website tabs. Check the footer in the popup for the installed version.

## Hide and restore

Choose **Entire website** (default) or **This page only**, then **Pick elements to hide**. Click each element you want to hide. Selected areas dim and stay in place while you scroll. Click a selected area again to deselect it.

![Gromp toolbar with two elements selected](docs/picker.png)

- Drag the dotted Gromp handle to uncover a target, or click it to switch between the top and bottom of the window. Your selections stay intact. Each new session starts at the bottom.
- Press Option + Shift + H on macOS or Alt + Shift + H elsewhere to start a website-wide selection. Check **Manage sites** for the assigned shortcut. Change it at `brave://extensions/shortcuts` or `chrome://extensions/shortcuts`.
- Right-click a target and choose **Hide this element on this website** to create a website-wide rule immediately.
- When a selected element shares its tag and classes with others, **Select similar** previews the group. Confirm to save one rule that also matches future elements.
- Use ↑ and ↓ over an element to preview a larger or smaller region before clicking.
- Choose **Undo** or press Command + Z (Ctrl + Z on Windows or Linux) to reverse the last selection change.
- Choose **Cancel** or press Esc to leave the page unchanged.
- Choose **Hide** or press Enter to save the selection. For six seconds, **Undo** restores the whole batch. Later, reopen Gromp to restore individual elements or all rules for the current site.

Use **Hide on this website** to pause or resume all hiding for that hostname across tabs. The setting persists until you turn it back on. Individual checkboxes toggle a single rule. **View** shows the original page for four seconds and outlines the matches. **No match on this page** means the selector found nothing when the popup checked. Try the relevant page after its content loads before removing a rule.

## Manage sites

Open **Manage sites** in the popup to search saved websites. Expand a hostname to review the selectors for the entire website and each saved page. Use **Rename** to label a rule. Restore one rule or clear the rules for a single scope. Changes apply to open pages immediately.

![Website and page rules](docs/sites.png)

Page rules match the exact hostname and path, ignoring query parameters and fragments. Existing rules remain website-wide. Website rules apply to matching elements across the exact hostname. For example, a rule on news.example.com also applies to news.example.com/sports but leaves www.example.com alone. The extension stores hostnames, selected page paths, and CSS selectors locally. It runs on HTTP and HTTPS pages so saved rules can apply automatically, including to elements added after load.

Chrome restricts extensions on internal pages and the Chrome Web Store. Picking works in the main document. It cannot reach inside frames or shadow roots. Selectors can match a different element or stop working when a site's layout changes. Restore the rule and pick again if that happens.

## Backups

In **Manage sites**, choose **Export JSON** to save a local backup. The file contains hostnames, paths, selectors, labels, and toggle states. Keep it private. **Import JSON** merges a Gromp backup with your settings. Existing rules with the same scope and selector keep their current names and states.

## Releases

- **0.6.1** introduces the Gromp monster in the browser toolbar, popup, picker, and site manager.
- **0.6.0** adds a draggable picker toolbar and a one-click top/bottom switch.
- **0.5.0** adds JSON backups, unmatched rule indicators, and the picker keyboard shortcut.
- **0.4.0** adds labels, similar element selection, and the right-click action.
- **0.3.0** adds site and rule toggles and highlighted previews. Earlier selector lists load automatically.

## Development

- `bun run dev` starts WXT in development mode.
- `bun run format` formats files with Biome. `bun run lint` runs the linter.
- `bun run check` checks formatting, lint rules, imports, and TypeScript.
- `bunx playwright install chromium` installs the test browser. Alternatively set `CHROMIUM_PATH` to an existing Chrome for Testing executable.
- `bun run test` builds and runs the extension in an isolated Chromium profile against local test fixtures.
- `bun run zip` packages the extension in `.output/`.

## Community

Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, pull requests and the release process. [Report a bug or request a feature](https://github.com/boomNDS/gromp/issues/new/choose). For sensitive reports, follow the [security policy](SECURITY.md). The [privacy policy](PRIVACY.md) explains permissions, local data and backups.

## License

Gromp is licensed under the [MIT License](LICENSE).
