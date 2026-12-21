# Contributing to maxos

Thanks for looking. This is a small Hugo theme with a deliberately narrow scope,
plus one optional Node tool for AI summaries, so the most useful thing you can
do before writing code is open an issue and check that the idea fits.

## What is most welcome

- **Translations.** Keep `i18n/en.toml` and `i18n/zh.toml` in step; copy the
  English file for another language and translate the values. JavaScript strings
  are passed through `window.MAXOS.i18n` in `layouts/partials/scripts.html`.
- **Accessibility fixes.** Contrast, focus order, screen-reader labels, keyboard
  traps, the lightbox and the click-to-load media buttons are all in scope.
- **Bug fixes**, especially anything that breaks on a Hugo version in the
  supported range (0.169.0 or newer).
- **Documentation** where the guides or the example site are wrong.
- **Tests** for the AI summary CLI in `tools/`.

## Scope

The theme is self-hosted first: fonts, KaTeX and the lightbox ship with the site;
YouTube, Bilibili, QQ Music and generic iframes load only after the reader
clicks. Please keep that property:

- No third-party requests on ordinary pages. A new CDN, analytics snippet or
  eagerly loaded iframe will be declined.
- Media embeds default to click-to-load; do not make autoplay or direct loading
  the default.
- No local video/audio player or third-party lightbox library in the current
  scope.
- New sections stay content-driven (Hugo content files or page bundles), not
  data-file catalogues.

If you want one of these for your own site, fork it — that is what MIT is for.

## Getting set up

You need Hugo **0.169.0 or newer**. The `exampleSite/` directory is a complete,
self-contained bilingual demo:

```sh
git clone https://github.com/SidneyLYZhang/maxos.git
cd maxos/exampleSite
hugo server --themesDir ../..
```

The AI summary CLI is separate:

```sh
cd tools
pnpm install
pnpm test
```

## Before you open a pull request

Build the example site and make sure both languages are clean:

```sh
cd exampleSite
hugo --themesDir ../.. --panicOnWarning --printPathWarnings --printI18nWarnings
```

The AI CLI tests are part of CI too:

```sh
cd tools
pnpm install
pnpm test
```

Please also:

- Check all four palettes (light/dark × brown/green); most visual regressions only
  show in one of them.
- Check mobile. The layout changes at `max-width: 760px`.
- Add new user-facing strings to both `i18n/en.toml` and `i18n/zh.toml`. If
  JavaScript renders the string, add it to `window.MAXOS.i18n` too — JS cannot
  call `i18n`.
- If you add a field that authors set in front matter, document it in both
  `docs/guides/zh/` and `docs/guides/en/` and, where useful, add a commented
  example under `exampleSite/`.
- Keep CSS in `assets/css/maxos.css` and in its existing order. The theme has no
  build step; the JS is bundled by Hugo's `js.Build` at build time.
- Keep `theme.toml`'s `min_version` and the root `hugo.toml`'s module minimum in
  step when raising the Hugo floor.

## Continuous integration

- `build.yml` runs on pushes to `main`, pull requests, and manual dispatch. It
  builds `exampleSite/` on standard Hugo 0.169.0 and latest with warnings fatal,
  and runs the `tools/` tests on Node 26 with pnpm 12.
- `pages.yml` publishes `exampleSite/` and the `ledger`, `profile`, `grouped`
  home-style variants to GitHub Pages on pushes to `main`. Pages must be enabled
  with "GitHub Actions" as the source.
- `release.yml` runs on `v*` tags and creates a GitHub Release from the matching
  `CHANGELOG.md` section.
- Dependabot updates the actions and the `tools/` npm dependency monthly.

## House style

- Templates explain *why*, not *what*. If a line looks wrong but is deliberate,
  the comment saying so is the valuable part — please do not delete those while
  tidying.
- JavaScript is plain, feature-detected and must never be required for content
  to be readable. The theme's JS is built with Hugo's `js.Build`.
- The example site is part of the documentation. When you add a feature, add a
  realistic bilingual example rather than only a changelog entry.

## Releasing

Release notes live in `CHANGELOG.md` in English and Chinese; the release workflow
reads the matching version section.

1. Move `Unreleased` entries into a new `## X.Y.Z — YYYY-MM-DD` section, keeping
   both the `### English` and `### 中文` sections.
2. Commit and push to `main`; wait for the build to pass.
3. Tag the commit and push the tag:

   ```sh
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```

A tag with no matching section fails the workflow rather than publishing an
empty release. The release workflow appends bilingual install links and the
minimum Hugo version from `theme.toml`. Pages deploys on `main` without a tag.

## Commits and licensing

There is no CLA and no DCO sign-off requirement; by contributing you agree your
work is licensed under the repository's [MIT licence](LICENSE).

`main` is the only active branch. The historical files under `old.github/` and
`OLD_INFO.md` describe the original nuno project and are kept for provenance;
the nuno changelog remains only in git history after maxos v0.1.0 reset
`CHANGELOG.md`.
