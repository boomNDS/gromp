# Gromp privacy policy

This policy covers the Gromp browser extension. Gromp runs on your device. It has no account system, analytics, advertising service or remote rule server. It does not send your browsing activity or saved rules to the developer or third parties.

## What the extension uses

| Access                  | Purpose                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| HTTP and HTTPS pages    | Read the hostname and path, inspect elements you select, and apply matching rules automatically in the main document. |
| Local extension storage | Keep rules and website pause settings across visits.                                                                  |
| Context menus           | Offer the right-click command to hide the selected element.                                                           |
| Active tab messaging    | Send picker, preview and rule commands from the popup or keyboard shortcut to the current page.                       |

Gromp stores website hostnames, optional page paths, CSS selectors, custom labels, enable switches and website pause settings in your browser profile. Rules use the path without the query string or fragment. Paths and element IDs or classes can still contain personal information. Gromp does not keep a visit log or store copies of page contents. It does not use browser sync.

## Your controls

- Open **Manage sites** to review your rules. **Restore** deletes one rule. **Restore all** deletes the rules in the selected scope. Pausing a website or disabling a rule keeps the configuration.
- Site pause settings can remain after you restore the last rule. Remove the extension to clear its local extension storage.
- **Export JSON** creates a readable file containing rules and settings. Anyone with the file can see that information. **Import JSON** reads the selected file locally and merges it with your rules. Delete exported files separately, including any copies in synced folders or backups.
- Hiding an element changes what you see. The website can still load that element and make network requests.

For privacy questions, [open an issue](https://github.com/boomNDS/gromp/issues/new/choose) without personal information. Follow [SECURITY.md](SECURITY.md) if you suspect unintended data exposure.
