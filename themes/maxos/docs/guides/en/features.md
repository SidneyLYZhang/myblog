# Content and features configuration

This guide covers the theme's main content and site features: multiple languages,
the home page and appearance, Chinese fonts, math, code blocks and prose elements,
media embeds, archives and search, reading experience, AI summaries and reading
time, the resume, comments, projects, reading shares, the photo gallery and SEO.
Certs and About have their own guides:

- [Certs configuration](certs.md)
- [About configuration](about.md)

The main configuration and example content live in `exampleSite/`; some optional
parameters below use template defaults and are not all set in the example site.

## Multiple languages

The example site uses Chinese as the default language and puts English under `/en/`:

```toml
defaultContentLanguage = "zh"
defaultContentLanguageInSubdir = false

[languages]
  [languages.zh]
    label = "简体中文"
    locale = "zh-CN"
    weight = 1
    [languages.zh.params]
      DateFormat = "2006年1月2日"
    [[languages.zh.menus.main]]
      identifier = "posts"
      name = "写作"
      pageRef = "/posts"
      weight = 10

  [languages.en]
    label = "English"
    locale = "en-GB"
    weight = 2
    [languages.en.params]
      DateFormat = "2 January 2006"
    [[languages.en.menus.main]]
      identifier = "posts"
      name = "Writing"
      pageRef = "/posts"
      weight = 10
```

Key points:

- Use `label` and `locale`; the older `languageName` / `languageCode` keys produce
  deprecation warnings in new Hugo versions.
- Write every page as a pair of files, `foo.zh.md` and `foo.en.md`, with
  `_index.zh.md` / `_index.en.md` for a section's home page. English file names and
  URL slugs stay the same; English URLs automatically get the `/en/` prefix.
- Each language has its own menu; the example menu order is Writing, Projects,
  Reading, Photos, Certs, Resume, About.
- Interface strings live in `i18n/en.toml` and `i18n/zh.toml`, and the two files must
  have the same set of keys. Strings needed by JavaScript are passed to
  `window.MAXOS.i18n` by `layouts/partials/scripts.html`.
- The resume and home page quotes can be loaded per language from
  `data/<lang>/resume.yaml` and `data/<lang>/quotes.yaml`, falling back to
  `data/resume.yaml` / `data/quotes.yaml` when not found.
- Category, tag and series names are also taxonomy URL keys. The example site keeps
  English taxonomy names so that both languages share taxonomy URLs; if you translate
  them into Chinese, the Chinese taxonomy pages use Chinese URLs and no longer link
  to the English taxonomies.
- For internal links, prefer `{{< relref "/archives" >}}` or relative paths rather
  than hard-coding absolute paths that include the baseURL subpath.
- The language switcher shows only the translations that actually exist for the
  current page.

## Home page and appearance

The home page, navigation, footer and palettes are configured under `[params]`.
Keys whose values should differ by language — such as `masthead`, `tagline`,
`profileBio` and the date formats — can be overridden under
`[languages.<lang>.params]`.

### Home page

```toml
[params]
  homeHeader = "masthead"   # masthead | profile
  homeStyle = "grid"        # grid | ledger
  postsOnHome = 6
  postsOnHomeMax = 12       # optional; omit or set <= postsOnHome to disable Show more
  homeGroupByYear = false   # ledger only
  mainSections = ["posts"]
```

- `homeHeader = "masthead"` (the default) renders `masthead` (HTML allowed) and
  `tagline`, plus a typed line from the quotes file. Without `masthead` it falls
  back to the site title. `homeHeader = "profile"` switches to the portrait, author
  name, `profileBio` and social row instead: the name comes from `params.author`
  (a string or `{ name = "..." }`), falling back to the site title when unset;
  `profileBio` falls back to `description`; the portrait follows the same lookup as
  About, and the home page's `_index` front matter can override it with `portrait`.
- `homeStyle = "grid"` (the default) shows three columns of post cards; `ledger`
  shows one full-width row per post. `homeGroupByYear = true` affects the ledger
  only, grouping its rows under year headings.
- `postsOnHome` is the number of posts shown initially (default 6). Setting a
  larger `postsOnHomeMax` renders extra posts and a "Show more" button reveals them
  in place, without another request; with JavaScript disabled those posts are
  simply visible. An unknown `homeHeader` or `homeStyle` triggers a build warning
  and falls back to the default.
- Posts are the regular pages in `mainSections` (default `posts`), in Hugo's default
  order: newest first by date unless a manual `weight` is set. The home page's
  archive link prefers `/archives/`; without an archive page it points to the first
  main section's list page.

The typed masthead reads `data/<lang>/quotes.yaml` first, then `data/quotes.yaml`
(a site file wins, with the theme's placeholder as the fallback). Each line has a
`pre` part and an `accent` part, and `\n` forces a line break:

```yaml
lines:
  - pre: "Write the thing.\n"
    accent: "Then make it shorter."
```

With reduced motion enabled, the typed line is shown static instead of rotating.

### Palettes and controls

```toml
[params]
  accent = "#e8b04b"      # dark-mode accent
  accentLight = ""        # light-mode accent
  ground = "brown"        # brown | green
  defaultTheme = "auto"   # auto | light | dark
```

- Theme (dark/light) and ground (brown/green) are independent switches that
  combine into four palettes. A first visit uses `defaultTheme` and `ground`, where
  `auto` follows `prefers-color-scheme`. A reader's manual choice is remembered
  and overrides the configured defaults.
- `accent` is used in dark mode and `accentLight` in light mode. When `accentLight`
  is empty, the four built-in `accent` values (`#e8b04b`, `#d97b4f`, `#0f766e`,
  `#8fb8d6`) have paired light-mode colours; any other custom `accent` falls back
  to `#9a5b12`. Set `accentLight` explicitly for a custom accent and check its
  contrast on light backgrounds.
- The theme and ground are applied before first paint, so the page does not flash
  in the wrong colours.

### Navigation, footer and dates

- `params.brand` is the site name at the left of the navigation. When omitted, it
  is the `baseURL` with its scheme and surrounding slashes removed. Main menus come
  from each language's `[[languages.<lang>.menus.main]]`; the language switcher
  lists only translations that actually exist.
- `params.copyright` sets the footer text. When omitted it shows the current year
  and author name, or the site title when no author is configured.
- `params.socialIcons` is used by the footer links and by the icon row on About and
  the profile home header. For the available icons and `aboutElsewhereRow`, see
  [About configuration](about.md#social-icons). RSS is appended automatically, so
  do not list `rss` in `socialIcons` again.
- Date formats live under `[languages.<lang>.params]` and use Hugo's (Go's) time
  layouts: `DateFormat` for long dates such as the post byline, `dateFormatShort`
  for cards and lists, `dateFormatMonth` for index metadata and albums, and
  `dateFormatDay` for the archive page. The example site sets all four for both
  languages.

## Chinese fonts

- Chinese text uses a self-hosted **Noto Sans SC Variable**, split into 101 subsets
  by `unicode-range`, so the browser downloads only the characters used on the
  current page; Latin letters continue to use Nunito.
- The font CSS file is `assets/css/noto-sans-sc.css`, and the font files are in
  `static/fonts/noto-sans-sc/`. The theme loads it when the current language is
  Chinese, when the site has Chinese configured as a language, or when the page body
  contains Han characters; it does not fetch fonts from third parties such as Google
  Fonts.
- The font fallback stack is `Nunito → Noto Sans SC Variable → system-ui`. When the
  font CSS is not loaded, Chinese falls back to the system font.
- Licence: Noto Sans SC is licensed under SIL OFL 1.1; see
  `static/fonts/noto-sans-sc/OFL.txt`.

## Math

Formulas are rendered in the browser by a self-hosted KaTeX; the theme only preserves
the raw TeX and loads KaTeX on the pages that need it.

1. Enable Goldmark passthrough in the site configuration (if the site defines its own
   `[markup]` table, merge this into it; the theme's root `hugo.toml` has the same
   default configuration):

   ```toml
   [markup.goldmark.extensions.passthrough]
     enable = true
     [markup.goldmark.extensions.passthrough.delimiters]
       block = [['\[', '\]'], ['$$', '$$']]
       inline = [['\(', '\)'], ['$', '$']]
   ```

2. Write formulas in the body, with four supported delimiters:

   ```markdown
   Inline: $E = mc^2$ or \(e^{i\pi} + 1 = 0\)

   Block:

   $$
   \int_{-\infty}^{\infty} e^{-x^2}\,\mathrm{d}x = \sqrt{\pi}
   $$

   \[
   \mathbb{R}^n \text{ is a vector space for } n \ge 1.
   \]
   ```

3. Pages containing `$` / `$$` / `\(` / `\[` load KaTeX automatically; you can also
   set `math: true` or `math: false` explicitly in front matter. KaTeX's CSS, JS and
   fonts are self-hosted by the theme, so there are no third-party requests.
- To define custom macros, add them in `data/katex.yaml`:

  ```yaml
  macros:
    '\RR': '\mathbb{R}'
    '\dd': '\mathrm{d}'
  ```

  Macro names are case-sensitive, so the data file is recommended;
  `params.katex.macros` is also read, but Hugo lower-cases the keys of site parameter
  maps.
- Extensions such as mhchem are not loaded by default; add them in your own templates
  if you need them.
- A `$` can also be triggered by a currency symbol in Markdown; when in doubt, use
  `\(...\)`, or write currency as `\$`. Code blocks and inline code are not processed
  by KaTeX.

## Prose elements and shortcodes

### Code blocks

Naming a language on the opening fence makes Hugo's Chroma add syntax highlighting,
and the theme puts a language label and a Copy button above the block. Without a
language the label falls back to "code", but the copy button remains. Long lines
scroll inside the block and the `pre` is keyboard-focusable; inline code uses
backticks.

Keep this in the site config:

```toml
[markup.highlight]
  noClasses = false
```

That lets the theme's light and dark token colours apply to Chroma's classes. The
copy button uses the Clipboard API first and falls back to `execCommand("copy")`
when it is unavailable or denied. On success it briefly reads "Copied" and the
fallback path restores focus.

### Callouts

The `callout` shortcode takes `type`: `note`, `tip` or `warning` (default `note`),
and an optional `title` that replaces the localised label. Its body is rendered as
block Markdown, so paragraphs, lists and inline code work:

```markdown
{{< callout type="warning" title="Before publishing" >}}
Confirm the **backup** has finished before continuing.
{{< /callout >}}
```

A `type` outside those three values is rendered as `note`. To show shortcode markup
inside a code block, use Hugo's escaped form `{{</* callout ... */>}}`.

### Images, captions and quotations

Markdown images and the `figure` shortcode share one image pipeline:

- Local images are read from `assets/`; ordinary bitmaps are converted to WebP,
  resized to 1360px wide when wider than that, and given their real width and
  height. GIF, SVG and `data:` URLs are passed through untouched, and WebP files
  that are already small enough are not re-encoded. Images use `loading="lazy"` and
  `decoding="async"` by default.
- Remote images are fetched at build time; if the fetch fails, the theme warns and
  falls back to hotlinking. A missing local path also keeps the original link and
  emits a warning, so watch the build log.
- `figure` accepts `src`, `alt` (falling back to the plain text of `caption`),
  `title` (bold text at the start of the caption), `caption` (Markdown supported),
  `link`, `target` and `class`:

```markdown
{{< figure src="images/example-figure.png" alt="Build pipeline diagram"
    title="Done at build time" caption="Captions support **Markdown**."
    link="https://example.com/article/" >}}
```

Other prose conventions:

- If the last paragraph of a blockquote starts with `—`, the theme renders it as a
  `<cite>` attribution, for example `> — Author`. The theme consumes only the first
  `—`, so `——Author` leaves a stray `—`; one em dash is recommended.
- Every heading gets an anchor link (`.heading-anchor`) that can be focused from the
  keyboard, making it easy to copy a section URL.
- Footnotes use Goldmark's `[^1]` syntax; the theme moves the notes to the end of
  the post and highlights the target after a jump.

## Media embeds

The theme provides four shortcodes: `youtube`, `bilibili`, `qqmusic` and the generic
`iframe`. By default they are **click-to-load**: a placeholder card is rendered first,
and the third-party iframe is inserted only after the reader clicks, so opening an
ordinary page by itself does not contact any video or music platform.

```markdown
{{< youtube id="M7lc1UVf-VE" title="Inside the YouTube IFrame Player API" >}}
{{< youtube "https://www.youtube.com/watch?v=M7lc1UVf-VE" >}}

{{< bilibili id="BV1GJ411x7h7" page="1" title="A Bilibili video" >}}
{{< bilibili "https://www.bilibili.com/video/BV1GJ411x7h7" >}}

{{< qqmusic id="127570280" title="A QQ Music track" >}}

{{< iframe src="https://example.com/embed" title="Embedded page" ratio="16 / 9" >}}
```

Arguments and behaviour:

- `youtube`: `id` / `url` (video ID or full URL), `title`, `start` (seconds),
  `ratio`, `poster` (a local cover under `assets/`), `direct`. It uses
  `youtube-nocookie.com`.
- `bilibili`: `id` / `bvid` / `aid` (BV or av ID, or full URL), `page`, `danmaku`
  (default `0`), `title`, `ratio`, `poster`, `direct`.
- `qqmusic`: `id` / `songid` / the numeric song ID in a URL, `title`, `poster`,
  `direct`, `height` (default `86px`). The official QQ Music out-chain player is
  currently a single-song bar; for playlists, use an `iframe` URL you can embed, or
  link out directly.
- `iframe`: `src` (`https://`, or a `//` URL that is completed to HTTPS), `title`,
  `ratio` (a CSS `aspect-ratio` value), `height` (takes precedence over `ratio`),
  `label`, `kind`, `allow`, `poster`, `direct`. For other platforms that allow
  iframes.
- Global placeholder bypass: `[params] mediaDirect = true`; a single embed can
  override it with `direct="true"` or `direct="false"`. Direct mode outputs the
  `iframe` immediately, although it still has `loading="lazy"`.
- `poster` is a local image path; the theme does not request third-party thumbnails
  for placeholders.
- `title` is the visible title on placeholder cards and also the accessible name;
  the compact QQ Music bar hides the visible title but still uses it as the
  accessible name. Fill in `title` whenever you can.
- On post pages, embed blocks are styled by `.prose` alongside code blocks and
  callouts; no extra container is needed.
- There is no self-hosted video or audio player.

## Archives, search and reading experience

### Archive page

Create the pair `content/archives.zh.md` / `content/archives.en.md` and put
`layout: archives` in the front matter; `title` and a prose introduction are
optional. The archive lists every post in `mainSections`, grouped by year, with its
excerpt, date and reading time. Ordinary list pages such as `/posts/` paginate
according to `[pagination] pagerSize`; a section's `_index` can set `kicker` for the
small label above the list page.

Posts can be classified with `categories`, `tags` and `series`; declare those
taxonomies under `[taxonomies]` (the example uses `category = "categories"`,
`tag = "tags"` and `series = "series"`). Hugo then generates a terms overview page
and a post list for each term.

### Search

Search runs entirely in the browser. The home output must include JSON so that the
theme can generate the search index:

```toml
[outputs]
  home = ["HTML", "RSS", "JSON"]
```

- Click the search button in the navigation, or press `⌘K` (`Ctrl+K` on
  Windows/Linux), to open the search overlay; `/` also opens it when focus is not in
  an input. Use the arrow keys to select a result, `Enter` to open it and `Esc` to
  close.
- The search script and `index.json` load only on first use. The index covers only
  posts in `mainSections` and stores titles, `description` or `summary` excerpts,
  tags and categories — never body text. Up to 12 results are returned, with title
  matches first.
- For a bookmarkable search URL, create `content/search.zh.md` /
  `content/search.en.md` with `layout: search`. The page opens the search overlay on
  load; without JavaScript it still shows the introduction and a link back to the
  home page.

### Contents, reading progress and update date

- The table of contents is on by default (`showToc`); set `showToc: false` in a page's
  front matter to hide it.
  Entries follow the heading levels in `[markup.tableOfContents]` (levels 2–3 in the
  example). A table of contents appears only when there are at least two entries, and
  it highlights the current section as you scroll.
- Setting `readingProgress = true` under `[params]` shows a reading progress bar on
  posts in `mainSections` (off by default).
- Setting `showLastmod = true` shows an "Updated" date in the post byline when
  `Lastmod` and `Date` fall on different days (off by default). The date comes from
  the `lastmod` front matter field, or from commit time when Hugo's Git info is
  enabled. This switch controls only the visible byline date; the page head's
  `article:modified_time` and the BlogPosting JSON-LD `dateModified` are output
  independently of it.

```toml
[params]
  readingProgress = true
  showLastmod = true
  relatedCount = 3   # default 3
```

### Related posts

The "Related reading" block at the foot of a post uses Hugo's related-content index,
restricted to `mainSections`, and shows up to 3 posts by default. Adjust the count
with `params.relatedCount`. Example configuration:

```toml
[related]
  threshold = 80
  includeNewer = true
  toLower = true

  [[related.indices]]
    name = "tags"
    weight = 100
  [[related.indices]]
    name = "categories"
    weight = 60
  [[related.indices]]
    name = "series"
    weight = 40
  [[related.indices]]
    name = "date"
    weight = 10
```

Without a `[related]` section Hugo matches only on `keywords`; the example posts do
not use that field, so no related block appears.

### Series navigation

First enable the `series` taxonomy in the site configuration (Hugo includes only tags
and categories by default):

```toml
[taxonomies]
  category = "categories"
  tag = "tags"
  series = "series"
```

Then give every post in a set the same `series` value to turn on series navigation:

```yaml
series: ["Getting to know maxos"]
seriesOrder: 1
seriesGroup: "Design"
```

- A series appears only when it has at least 2 posts. If **every** post sets
  `seriesOrder`, the parts are sorted by that number; if even one omits it, the
  whole series falls back to chronological order (oldest first).
- `seriesGroup` is optional and adds group headings to the chapter list.
- On wide screens the aside shows a Chapters / Contents tab panel by default; on
  narrow screens it moves into a floating panel. Set `params.seriesPanel = false` to
  turn the panel off and keep a normal contents list and the inline series
  navigation above the post.
- Previous/next post links at the bottom of a post are generated automatically
  within the same section; nothing needs configuring.

## AI summaries and reading time

Summaries are generated before the build by a standalone tool and are not part of the
Hugo build. The tool lives in `tools/` and supports OpenAI-compatible endpoints and an
offline mock:

```sh
cd tools
pnpm install

# Offline generation (no network, no API key)
node ai-summary.mjs --content-dir ../exampleSite/content --mock --dry-run
node ai-summary.mjs --content-dir ../exampleSite/content --mock

# Real endpoint: DeepSeek by default; switch to OpenAI or another compatible service
export AI_API_KEY=sk-...
export AI_BASE_URL=https://api.openai.com/v1
export AI_MODEL=gpt-4o-mini
node ai-summary.mjs --content-dir ../exampleSite/content
```

In PowerShell, use `$env:AI_API_KEY = 'sk-...'`. For all options, see
[`tools/README.md`](../../../tools/README.md) (the tool documentation is currently in
English).

Fields written to the front matter:

```yaml
summary: "A two- or three-sentence summary in the page's language."
ai:
  hash: "body content hash"
  model: "deepseek-chat"
  generatedAt: "2026-12-17T08:00:00.000Z"
readingMinutes: 8   # Optional manual reading-time override; not written by the AI
```

Behaviour:

- By default it scans only the `posts` section; use `--section` to extend it to other
  sections.
- A page with a `summary` but no `ai.hash` is treated as an author-written summary and
  skipped by default; only `--force` rewrites it.
- It regenerates only when changed body content makes `ai.hash` disagree; unchanged
  pages are skipped.
- `--mock` uses deterministic summaries and makes no network requests; `--dry-run`
  only prints; `--check` exits non-zero when an update is needed, which makes it
  suitable for CI.
- Summaries follow the page language. `--mock` targets about 60–120 Chinese
  characters and 35–55 English words; the real-API prompt asks for about 80–120
  Chinese characters and 40–60 English words. Both require neutral text with no
  fabricated claims and no Markdown.
- The theme never calls a model during the Hugo build and never puts an API key on the
  site.

Display rules:

- A page's `description` (the author's subtitle) still takes precedence for cards,
  lists and SEO descriptions; `summary` is used only when there is no `description`.
  At the top of a post, `summary` is shown separately (with the "Summary" label).
- `summary` is a native Hugo 0.169+ summary field, which the theme reads through
  `.RawSummary`.
- `readingMinutes` overrides the reading time; otherwise the theme calculates it at
  roughly 300 Chinese characters per minute and 220 English words per minute,
  excluding code blocks, rounding up, with a minimum of 1 minute. No reading time is
  shown when no CJK characters or Latin words are counted (for example, a body made
  only of code blocks). Adjust the two rates with `params.readingCjkPerMinute` and
  `params.readingWordsPerMinute`.
- Site search still indexes only `mainSections` (default `posts`); the summary enters
  the index as a fallback for the excerpt, but new sections such as projects and
  gallery do not automatically become search entries.

## Project showcase

Projects live in the `content/projects/` section; write each project as a pair of
`.zh.md` / `.en.md` files:

```yaml
---
title: "maxos theme"
description: "A one-line introduction."
date: 2026-05-04
projectMeta:
  status: "Active"              # Active / WIP / Archived; other values are shown as-is
  stack: ["Hugo", "JavaScript", "CSS"]
  coverImage: "images/projects/maxos-theme.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/maxos"
    - label: "Live demo"
      url: "https://sidneylzhang.github.io/maxos/"
---

Optional detail body.
```

- When there is a body, the list card opens an on-site detail page; without a body,
  the card opens the first entry in `links` (`links[0].url`) directly. Both use the
  same two-column cover-card layout (single column on phones).
- Without a `coverImage`, the card shows a placeholder block with an arrow.
- The detail page aggregates `links`: the first is the accent button and the rest are
  outline buttons.
- If you rename the section, add `type: projects` to its `_index.zh.md` /
  `_index.en.md` files and also add `cascade: { type: projects }` (or set
  `type: projects` on each project page); changing only `_index` does not change the
  type inherited by its child pages.
- Point the menu entry at it with `pageRef = "/projects"`.

## Reading shares

In the `content/books/` section, the body of each entry is a reading share
(first-person notes, recommendations or book excerpts). Metadata lives in `bookMeta`:

```yaml
---
title: "The Pragmatic Shelf"
description: "A one-line recommendation."
date: 2026-03-14
bookMeta:
  author: "A. Placeholder"
  coverImage: "images/covers/the-pragmatic-shelf.png"
  rating: 5
  status: "Read"                 # Want to Read / Reading / Read / Abandoned
  started: "2026-01-18"
  finished: "2026-03-11"
  publisher: "Example Press"
  published: "2024"
  isbn: "9780000000001"
  pages: 312
  genre: ["Craft"]
  goodreadsUrl: "https://www.goodreads.com/"
  links:
    - label: "Douban"
      url: "https://book.douban.com/subject/90000002/"
---

## Notes

Write your personal reading share here.
```

- `status` uses canonical English values, and the interface displays them in the
  current language; non-`Read` books carry a status badge on the card, and books
  marked `Reading` are also placed first in the shelf and given the accent ring.
- `links` is a general-purpose array of external links for Douban, Goodreads, a blog
  post or your own review; the older `goodreadsUrl` still renders as an extra button.
- `rating` is a personal score (1–5); when omitted, no star rating is rendered.
- `started` / `finished` are optional reading dates (`YYYY-MM-DD`), shown as "Started"
  and "Finished" respectively.
- The section title and menu label can be "Reading share" or "Reading"; keep the path
  as `/books/`. If you rename the section, add `type: books` to `_index` and
  `cascade: { type: books }` there (or set `type: books` on each book page), so both
  the list and child pages keep the reading-share layouts.
- Every book in the example site has Chinese and English versions, with comments in
  the front matter; the new book `a-theory-of-small-tools` demonstrates the
  `Want to Read` status.

## Photo gallery

Photos are album page bundles under `content/gallery/`. One directory per album:

```text
content/gallery/city-lights/
├── index.zh.md
├── index.en.md
├── city-01.jpg
├── city-02.jpg
└── ...
```

`index.zh.md` / `index.en.md` provide the title, description and photo captions for
their respective languages:

```yaml
---
title: "City Lights"
description: "A short one-line description."
date: 2026-02-14
coverImage: "city-01.jpg"      # Optional; when omitted, the first photo is used
photos:
  - src: "city-01.jpg"
    caption: "After midnight, the buildings are still awake."
    alt: "A city skyline with lit windows at night"
  - src: "city-02.jpg"
    caption: "Vertical streets slice the night into strips."
    alt: "A portrait city night scene"
---
```

- Images must be resources in the same page bundle. Ordinary bitmaps get 900px-wide
  WebP thumbnails; a 1600px-wide WebP lightbox image is generated only when the
  original is wider than 1600px, otherwise the original file is used. Covers for
  ordinary bitmaps are cropped to 900×675. GIF and SVG files pass through untouched:
  they are neither converted nor cropped.
- If `photos` is omitted, every image in the bundle is used in resource order with
  no caption and with `alt` falling back to the resource's Title or Name. For a
  finished album, list each photo individually. The order of `photos` is the display
  order.
- Captions are displayed in a masonry layout on the album page, and `alt` is used for
  accessibility; it is worth writing an `alt` for every photo.
- Clicking a photo opens a native `<dialog>` lightbox with keyboard ←/→, Esc, a close
  button and focus restoration; without JavaScript, the link opens the lightbox image
  directly. The lightbox script is loaded only on album pages.
- The album list shows the cover, title, description, photo count and date.
- If you rename the section, add `type: gallery` to `_index` and
  `cascade: { type: gallery }` there (or set `type: gallery` on each album page), so
  the list and album pages keep their gallery layouts. Use `pageRef = "/gallery"` for
  the menu.

## Resume

Set `layout: resume` in the front matter of `content/resume.zh.md` /
`content/resume.en.md`. The theme reads `data/<lang>/resume.yaml` first and falls back
to `data/resume.yaml`; when data exists it renders the structured resume, and only
when there is none does it show the page body. `params.resumePath` (default
`/resume`) is the page the About row links to, and `params.resumeLabel` is the text
of that row.

`exampleSite/data/en/resume.yaml` (Chinese at `data/zh/resume.yaml`) lists every field:

```yaml
name: "Example Author" # defaults to the page title
role: "Platform engineer"
summary: "A one-sentence introduction."
location: "Somewhere on Earth"
pdf: "resume.pdf" # resolved through relURL, relative to static/; adds a download button
contact:
  - label: "Email"
    value: "hello@example.com"
    url: "mailto:hello@example.com" # optional
highlights: # headline figures
  - figure: "8 yrs"
    label: "Building platforms"
achievements:
  - title: "Halved deployment time"
    body: "Explanatory text."
experience:
  - role: "Senior platform engineer"
    company: "Example Corp"
    from: "2022"
    to: "Present"
    current: true # shows the "Current" badge
    bullets: ["One responsibility"]
    stack: "Kubernetes · Go" # optional
skills:
  - group: "Platform"
    items: "Kubernetes, AWS"
education:
  - school: "Example University"
    award: "BSc Computer Science"
    years: "2013 — 2017"
languages: ["English", "Chinese"]
```

Every top-level key is optional, and sections with no data are omitted; `contact[].url`,
`experience[].current`, `bullets` and `stack` are optional too. In `highlights`,
`figure` is the figure and `label` its explanation.

## Comments

Comments use Giscus and are off by default. After configuring `[params.giscus]`,
comments render only on article pages in `mainSections`; the script loads when the
comment area approaches the viewport and follows light/dark theme changes.

```toml
[params]
  # comments = false              # site-wide off; comments: false in page front matter turns off one page
  [params.giscus]
    repo = "owner/repo"
    repoId = "R_..."
    category = "Announcements"
    categoryId = "DIC_..."
    # mapping = "pathname"
    # strict = "1"
    # reactionsEnabled = "1"
    # emitMetadata = "0"
    # inputPosition = "bottom"
    # lang = "en"                 # defaults to the language part of the site locale
    # themeLight = "light"
    # themeDark = "dark"
```

`repo`, `repoId`, `category` and `categoryId` are required. A missing value emits a
build warning and no comment area is rendered. The other values can be overridden
after reading their descriptions at giscus.app.

## SEO and outputs

- A page's `<title>` is "Page title · Site title"; the home page uses the site title
  alone. `description` is the author's subtitle and is used for cards, lists, the
  meta description and similar summaries. On a post, a missing `description` falls
  back to `summary` and then Hugo's generated summary; other page kinds fall back to
  the site `description`. `summary` itself is still shown separately at the top of a
  post.
- Social preview images follow this order: the page's `cover.image` (`cover` must be
  a map) → the first item in the page's `images` → the first item in the site's
  `images` → `params.ogImage`. Local resources are processed into 1200×630 WebP; when
  a file cannot be found, the theme warns and omits the preview. Covers are only used
  for share metadata and are not rendered in the post:

```yaml
cover:
  image: "images/share-card.png"
# Or images: ["images/share-card.png"]
```

- The theme emits canonical URLs, Open Graph, Twitter Cards, multilingual `hreflang`
  links, WebSite JSON-LD on the home page and BlogPosting JSON-LD for dated posts in
  `mainSections`, plus RSS links. For the home-page JSON output that search needs,
  see [Search](#search).
- `params.favicon` sets the site icon. When omitted, the theme looks for
  `favicon.ico`, `favicon.svg` and then `favicon.png` under `assets/` and emits the
  first one it finds. `params.appleTouchIcon` sets the Apple Touch icon; the older
  `params.label.icon` is still read as an alias.
- Setting `params.webmentionDomain` adds a Webmention endpoint at
  `https://webmention.io/<domain>/webmention` to the page head.
- `params.prefetch` is on by default and prefetches same-origin links; set it to
  `false` to turn that off.

## Theme rename and migration

This fork has been renamed maxos, and all internal identifiers have been changed to
maxos as well:

- The `theme.toml` name, the Hugo module path, the CSS file (`assets/css/maxos.css`),
  `maxos-*` classes, `data-maxos-*` attributes, localStorage keys (`maxos-theme`,
  `maxos-ground`, `maxos-panel`) and JS globals (`window.MAXOS`, `window.maxosSearch`).
- Site configuration and content front matter stay compatible; when migrating from
  nuno, you usually only need to set `theme = "maxos"` correctly.
- If you have customised `.nuno-*` styles or scripts, or code that reads `nuno-*`
  localStorage keys, rename them too; old theme preferences in the browser do not
  migrate automatically.
- References to nuno in historical files (`OLD_INFO.md`, `NOTICE`, `old.github/`)
  document the upstream origin; maxos's `CHANGELOG.md` starts at v0.1.0, and the
  old nuno changelog remains in git history.

The minimum supported Hugo version is **0.169.0** (the theme uses newer Hugo
interfaces such as `.RawSummary`).

## Build and verification

In `exampleSite/`:

```sh
hugo --themesDir ../.. --printPathWarnings --printI18nWarnings
hugo server --themesDir ../..   # Local preview
```

- The build command above generates both the Chinese site (at the root) and the
  English site (under `/en/`).
- The theme requires its directory to be named `maxos`; if you use a git submodule,
  put it at `themes/maxos`, with `theme = "maxos"` in the example configuration.
- The example site's `baseURL` includes the `/maxos/` subpath; for links inside posts,
  prefer `relref` rather than hard-coded root paths such as `/posts/...` that omit the
  baseURL.
- After changing templates, check at least once in Chinese and once in English, and
  check all four combinations of light/dark and brown/green as well as mobile.
