# Working in gromp-ex

Make the smallest complete change that leaves the next change easy. Before editing, trace the behavior through its callers, tests, and configuration. Keep unrelated cleanup separate.

## Recommended skills

Use the relevant skills when available. The guidance below also applies without them.

- `ponytail` for everyday implementation and review. Reuse existing patterns and platform features before adding dependencies. Preserve validation, error handling, accessibility, and data safety.
- Matt Pocock’s `codebase-design` when creating or reshaping modules. Hide complex rules behind a small interface that callers can use correctly without knowing the implementation.
- `domain-modeling` when terms are ambiguous. Resolve them with concrete examples and use the same names in code, tests, and documentation.
- `tdd` for test-first work. Start with one failing example through the public interface, make it pass, then repeat for the next behavior.

## Design for the next change

- Ask where a change to one rule would land. If several callers would need the same edit, give that rule one home.
- Before adding a wrapper, imagine deleting it. Keep it if callers would have to recover meaningful logic. Skip it if the complexity disappears.
- Introduce a seam when behavior actually varies. Wait for a concrete need before adding another layer, configuration option, or dependency.
- Check existing callers and stored data before changing an interface or format. Include a migration path when compatibility would break.
- Capture settled domain terms in `GLOSSARY.md`. Record a decision in `docs/adr/` when it is hard to reverse, surprising without context, and involves a real trade-off. Create these files only as needed.

## Before finishing

Cover nontrivial behavior with a focused test. For bugs, reproduce the failure and verify the fix through the same interface. Run relevant project checks and review the diff. Report what changed, what passed, and any remaining risk or unverified behavior.

Keep this guide current as the project grows. Add setup and verification commands once they exist and have been run successfully.

## Project workflow

- Use Bun and keep `bun.lock` in sync. Run `bun install` for setup.
- Keep page interaction and hostname-scoped storage in `entrypoints/content.ts` and popup UI in `entrypoints/popup/`. Treat page content as untrusted. Keep rules local.
- Run `bun run format` and `bun run check`. For extension behavior, run `bun run test` with Chromium installed as described in the README.
- Use `bun run build` for Chrome. WXT generates `.wxt/` and `.output/`. Edit the sources instead of generated files.
- Use Conventional Commits. Release Please updates `package.json`, `.release-please-manifest.json`, and `CHANGELOG.md` in a release PR. Verify the generated manifest and ZIP match. The popup and site manager read the version from the manifest.
