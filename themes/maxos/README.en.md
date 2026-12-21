# maxos

maxos is a minimalist, dark-first, self-hosted Hugo theme for personal sites. It
was rebuilt from [nuno](https://github.com/that-daniel/nuno) and ships both the
theme and a working Chinese / English example site.

- Demo: <https://sidneylyzhang.github.io/maxos/>
- Guides: [English](docs/guides/en/README.md) · [简体中文](docs/guides/zh/README.md)
- [中文 README](README.md)

## Features

- **Chinese and English**: Chinese at the site root, English under `/en/`;
  content files come in `.zh.md` / `.en.md` pairs, with per-language menus, dates,
  search, UI strings, resume data and home quotes.
- **Chinese typography**: self-hosted Noto Sans SC Variable, split into 101
  `unicode-range` subsets; Latin still uses Nunito and no request goes to Google
  Fonts.
- **LaTeX**: self-hosted KaTeX with `$...$`, `$$...$$`, `\(...\)` and `\[...\]`,
  optional macros in `data/katex.yaml`, loaded only on pages that contain math.
- **AI summaries**: a standalone pre-build Node CLI calls an OpenAI-compatible
  endpoint or a deterministic mock, and writes `summary` plus `ai` metadata to
  front matter. Hugo never calls a model during a build.
- **Better reading time**: local CJK-aware counting with a separate English word
  rate, code blocks excluded, and an optional `readingMinutes` override.
- **Click-to-load media**: YouTube (privacy-enhanced domain), Bilibili, QQ Music
  and a generic iframe shortcode. The third-party player loads only after the
  reader clicks, so ordinary pages make no third-party requests.
- **Project showcase**: two-column cover cards, optional detail pages, or cards
  that link straight to an external project.
- **Personal reading shares**: books keep their shelf metadata and gain external
  links, reading status, started/finished dates and first-person notes.
- **Photo gallery**: album page bundles, a masonry layout, a native `<dialog>`
  lightbox, responsive images and keyboard navigation, with no lightbox library.
- **Everything nuno already did**: dark-first palettes, ⌘K search, table of
  contents, code copy, series chapter navigation, certifications, resume, giscus
  comments (off by default), RSS and a JSON search index.

## Requirements

- Hugo **0.169.0 or newer**. The standard Hugo binary is enough; the extended
  build is not required.
- Node.js 18+ and pnpm are needed only for the AI summary CLI. The theme itself
  has no Node build step.
- The example site's `baseURL` is `https://sidneylzhang.github.io/maxos/`. Change
  it in `exampleSite/hugo.toml` when deploying elsewhere.

## Run the example site

```sh
git clone https://github.com/SidneyLYZhang/maxos.git
cd maxos/exampleSite
hugo server --themesDir ../..
```

Production build:

```sh
cd exampleSite
hugo --themesDir ../.. --panicOnWarning --printPathWarnings --printI18nWarnings
```

<a id="install"></a>

## Use as a theme

### Git submodule

```sh
git submodule add https://github.com/SidneyLYZhang/maxos.git themes/maxos
```

Then in the site configuration:

```toml
theme = "maxos"
```

### Hugo Modules

```sh
hugo mod init github.com/<you>/<site>
hugo mod get github.com/SidneyLYZhang/maxos
```

```toml
[module]
  [[module.imports]]
    path = "github.com/SidneyLYZhang/maxos"
```

You can also copy `exampleSite/hugo.toml` as the starting point for a site.
Field-by-field documentation is in the [English guides](docs/guides/en/README.md)
or the [Chinese guides](docs/guides/zh/README.md).

## Content and configuration at a glance

Bilingual content files:

```text
content/
├── _index.zh.md / _index.en.md
├── about.zh.md / about.en.md
├── posts/example.zh.md / example.en.md
├── books/example.zh.md / example.en.md
├── certs/example.zh.md / example.en.md
├── projects/example.zh.md / example.en.md
└── gallery/album/index.zh.md / index.en.md
```

Copyable field templates live in:

- Certs: `exampleSite/content/certs/example-associate.en.md`
- About: `exampleSite/content/about.en.md`
- Reading shares: `exampleSite/content/books/the-pragmatic-shelf.en.md`
- Projects: `exampleSite/content/projects/maxos.en.md`
- Photo albums: `exampleSite/content/gallery/city-lights/index.en.md`

AI summary CLI:

```sh
cd tools
pnpm install

# Offline preview
node ai-summary.mjs --content-dir ../exampleSite/content --mock --dry-run

# Real endpoint (DeepSeek by default, OpenAI-compatible)
export AI_API_KEY=sk-...
node ai-summary.mjs --content-dir ../exampleSite/content
```

See [`tools/README.md`](tools/README.md) for all options, environment variables
and exit codes.

## Design decisions and limits

- **Self-hosted first**: fonts, KaTeX and the lightbox ship with the site.
  YouTube, Bilibili, QQ Music and generic iframes load only after a click.
  `params.mediaDirect = true` or `direct="true"` on one shortcode opts into
  immediate loading.
- **Reading time is not AI-generated**: the model writes summaries only; reading
  time stays a local, reproducible calculation.
- **Content-driven**: projects, books, certifications and galleries are content
  files or page bundles, not data files. Resume and home quotes remain data files
  with language-scoped lookup.
- **QQ Music**: the official out-chain player is a single-song bar. For a
  playlist, use a generic `iframe` URL that you know can be embedded.
- **Search scope**: site search still indexes `mainSections` (posts by default);
  new sections do not become search results automatically.
- **Full rename**: the theme's public name and internal identifiers are maxos. If
  you migrate from nuno and your custom CSS/JS selected `.nuno-*` or
  `window.NUNO`, rename those references to `maxos` / `window.MAXOS`. Site
  configuration and content front matter stay compatible.

Design records are in [`docs/adr/`](docs/adr/) and the glossary is
[`CONTEXT.md`](CONTEXT.md).

## Licence and credits

- maxos is MIT licensed; see [`LICENSE`](LICENSE).
- Rebuilt from [nuno](https://github.com/that-daniel/nuno) (MIT); thanks to its
  original author.
- Third-party font and KaTeX licences are listed in [`NOTICE`](NOTICE).

[中文 README](README.md)
