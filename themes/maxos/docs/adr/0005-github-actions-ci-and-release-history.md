---
status: accepted
---
# GitHub Actions CI and a fresh release history

maxos uses three GitHub Actions workflows. The build workflow tests the bilingual example site on standard Hugo 0.169.0 and latest with `--panicOnWarning`, and runs the tools CLI tests on Node 26 with pnpm 12. The pages workflow publishes the example site and its three home-style variants on every push to `main`. The release workflow extracts the matching version section from a bilingual `CHANGELOG.md` on a `v*` tag, appends bilingual install requirements, and creates the release with the `gh` CLI. Actions stay on major-version tags and Dependabot updates both Actions and the tools npm dependency.

The fork starts a new changelog and tag series at v0.1.0; the nuno changelog was overwritten and remains only in the repository's earlier git history. The trade-off is that release notes are coupled to CHANGELOG sections and the old history is less prominent, but there is one place to write notes, the workflow rejects tags without a matching section, and maxos's own version history is unambiguous. Pages deployment requires the repository to be public and Pages to be enabled with GitHub Actions as the source.
