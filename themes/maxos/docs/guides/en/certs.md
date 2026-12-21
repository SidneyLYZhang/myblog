# Certs (certifications) configuration

Certs pages are driven by the `content/certs/` section: the list page groups
entries by issuer, and each certification page shows its badge, dates, facts list,
body and optional verify button. All fields are ordinary front matter, so no
template changes are needed.

## Minimal example

```yaml
---
title: "Example Professional Certification"
# Short name used in the mobile list; if omitted, the theme derives one from the title.
shortTitle: "Example Pro"
date: 2026-02-20

certMeta:
  issuer: "Example Foundation"
  badgeImage: "images/badges/example-professional.png"
  earnedDate: "2026-02-20"
  expiryDate: "2029-02-20"
  status: "Active"
  level: "Professional"
  credentialId: "EXAMPLE-PRO-0001"
  credentialUrl: "https://example.com/credentials/EXAMPLE-PRO-0001"
  skills: ["Architecture", "Operations", "Cost management"]
---

This is the certification page body; ordinary Markdown works here.
```

Write one file for each language: `content/certs/example-professional.zh.md` and
`content/certs/example-professional.en.md`. Put the section title (for example
"认证" / "Certifications") in `content/certs/_index.zh.md` / `_index.en.md`.

## Field reference

| Field | Required | Description |
| --- | --- | --- |
| `title` | Yes | Full name shown in the list and on the detail page. |
| `shortTitle` | No | Short name for the mobile list; when omitted, the theme derives one from a trailing parenthesised abbreviation in the title or from the title itself. |
| `date` | Recommended | Content date and page date. When `earnedDate` is omitted, the date displayed in lists and on the detail page falls back to it; grouping and sorting still read `earnedDate`, so set that field on every entry. |
| `certMeta.issuer` | Yes (for grouping) | Issuer. The list groups by it, and the detail page uses it as both kicker and fact row. |
| `certMeta.badgeImage` | No | Badge image. Give a path under `assets/` or a remote URL; a placeholder square is shown if it cannot be found. |
| `certMeta.earnedDate` | No | Date earned (`YYYY-MM-DD`). When omitted, the displayed date falls back to the page `date`, but sorting does not use that fallback. |
| `certMeta.expiryDate` | No | Expiry date (`YYYY-MM-DD`); when omitted, the "Expires" row is not shown. |
| `certMeta.status` | No | Keep the canonical English values `Active` / `Expired`. `Active` is highlighted; `Active` and `Expired` are shown in the interface language, other values are shown as-is; when omitted, the localised "Active" label is shown without highlighting. |
| `certMeta.level` | No | Level, free text, shown in the meta row below the detail page title. |
| `certMeta.credentialId` | No | Credential ID, shown in the facts list. |
| `certMeta.credentialUrl` | No | Verification link. When set, the detail page shows both the "Verify credential" and "All certifications" buttons. |
| `certMeta.skills` | No | List of skills, shown joined with commas in the facts list. |

The body (everything after the `---`) is just Markdown, so it is the place for course
content, preparation, what you took away from it, and so on. The facts list, badge
and buttons are all generated automatically from `certMeta`.

## Lists, sorting and About

- The list page groups entries by `issuer`; groups are sorted by each group's latest
  `earnedDate` in descending order, and entries within a group are sorted by
  `earnedDate` in descending order. Sorting always reads `certMeta.earnedDate` and
  never the `date` fallback.
- When Certs pages exist, the About page generates a certifications row
  automatically, showing the certification count and the keywords in
  `params.certHighlights`. Related site parameters:
  - `params.certsSection`: the Certs section name, default `certs`; the About page
    uses it to find the section and count certifications. When renaming the section,
    update this parameter too, and add `type: certs` plus `cascade: { type: certs }` to
    the section's `_index` (or set `type: certs` on every certification page) so both
    the list and detail pages keep the certification layouts.
  - `params.certsKicker`: explanatory text appended to the list page kicker.
  - `params.certHighlights`: list of keywords shown in the About row.
- If you do not want the certifications row on About, delete or rename the Certs
  pages.

## Interface strings

The labels on Certs pages, such as "Issuer", "Earned", "Expires", "Credential ID",
"Status" and "Skills", come from `i18n/en.toml` and `i18n/zh.toml` (key names such as
`certIssuer` and `certEarned`). To add a language, copy `i18n/en.toml` and keep the
key names the same.

## Copyable annotated templates

The three certification pages in the example site annotate every front matter field
in their comments (English in the `.en.md` files, Chinese in the `.zh.md` files) and
can serve directly as templates:

- `exampleSite/content/certs/example-associate.en.md`
- `exampleSite/content/certs/example-foundations.en.md`
- `exampleSite/content/certs/example-professional.en.md`

## Bilingual notes

- A certification's `title`, `shortTitle`, `issuer`, `level` and `skills` can be
  translated per language; keep `status` at canonical values such as `Active` /
  `Expired`, because the theme uses it to decide highlighting.
- The badge image, credential ID and verification link are usually shared by both
  languages.
- Keep date fields as `YYYY-MM-DD` strings to avoid differing date-parsing formats.
