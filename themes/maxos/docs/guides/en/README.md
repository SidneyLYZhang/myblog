# maxos configuration guides

maxos requires Hugo **0.169.0 or newer**. The example site builds as-is:

```sh
cd exampleSite
hugo server --themesDir ../..
```

## Start here

- [Certs configuration](certs.md): every `certMeta` field, the sorting rules and the
  certifications row on About.
- [About configuration](about.md): `heading`, portrait, automatic summary rows and
  social icons.
- [Content and features](features.md): the theme overview — multiple languages, the
  home page and appearance, palettes, navigation and footer, Chinese fonts, math,
  code blocks and prose elements, media embeds, archives and search, reading
  experience, AI summaries and reading time, resume, comments, projects, reading
  shares, the photo gallery, SEO and outputs, plus rename/migration and build
  verification.

The example site's pages are themselves templates you can copy:

- `exampleSite/content/certs/example-associate.en.md`
- `exampleSite/content/about.en.md`
- `exampleSite/content/books/the-pragmatic-shelf.en.md`
- `exampleSite/content/projects/maxos.en.md`
- `exampleSite/content/gallery/city-lights/index.en.md`

Comments in these files' front matter are in English. The Chinese templates are in
the corresponding `.zh.md` files.

Data templates for the home page and resume are in
`exampleSite/data/en/quotes.yaml` and `exampleSite/data/en/resume.yaml`;
`exampleSite/content/search.en.md` and `exampleSite/content/archives.en.md` are the
matching page templates.

The full options and exit codes of the AI summary CLI are in
[`tools/README.md`](../../../tools/README.md) at the repository root. It is a
standalone tool and does not take part in the Hugo build.

Design decisions (why self-hosted, why click-to-load, why content-driven sections
and a bilingual structure, why the complete rename) are recorded in `docs/adr/`; the
glossary is in `CONTEXT.md`.

[中文版](../zh/README.md)
