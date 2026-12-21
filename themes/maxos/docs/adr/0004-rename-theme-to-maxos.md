---
status: accepted
---
# Rename the theme to maxos, including internal identifiers

The fork is now **maxos**: theme metadata, module path, CSS filename, CSS classes, data attributes, storage keys, JavaScript globals, and active documentation use `maxos`, with no `nuno` compatibility aliases. Site-facing configuration and front matter stay backward compatible. Attribution to nuno remains in the README and NOTICE.

Existing sites that override `.nuno-*` styles or scripts, or that rely on `nuno-*` localStorage keys, must update those references; browser theme preferences may reset once. A metadata-only rename was rejected to avoid carrying a second vocabulary through the codebase indefinitely. Historical material (old upstream info, licence notices, `old.github/`) keeps nuno references as provenance; the nuno changelog was replaced by the maxos v0.1.0 changelog and remains only in git history.
