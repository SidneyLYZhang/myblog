# maxos theme

maxos is a Hugo theme for a personal site, forked from nuno. It ships the theme itself and a Simplified Chinese / English example site. This glossary fixes the vocabulary for the content model and authoring surface.

## Content and pages

**Theme (maxos)**:
The Hugo theme maintained in this repository.
_Avoid_: template, nuno (when referring to this fork; nuno is only the upstream project)

**Example site**:
The bilingual demonstration site under `exampleSite/`.
_Avoid_: demo, test site

**Post**:
An entry in the writing section (`posts`) with a date, tags, optional series, and optional math or embedded media.
_Avoid_: article, blog entry

**Summary**:
The 2–3 sentence overview of a post, stored for the page. It may be written by the author or produced by AI enrichment. It is shown at the top of the article and used when the page has no description.
_Avoid_: abstract, excerpt, blurb

**Description**:
The author-written one-line subtitle of a page. It takes precedence over the summary in cards, meta descriptions, and other compact contexts, and AI enrichment never overwrites it.
_Avoid_: summary, lead paragraph

**Reading time**:
The estimated minutes needed to read a post, calculated locally from its prose with an optional manual override.
_Avoid_: read duration, reading estimate

**Reading share**:
The personal prose on a book entry — what the reader thought, quoted, or recommends. It may link to a Douban review or other external notes.
_Avoid_: review, book report, bookshelf item

**Book entry**:
A book in the reading collection, carrying its reading status, rating, reading dates, links, and reading share.
_Avoid_: shelf item, book review

**Book status**:
The lifecycle of a book entry: `Want to Read`, `Reading`, `Read`, or `Abandoned`. The values are canonical in content; the UI translates their labels.
_Avoid_: shelf, done

**Project**:
A personal project shown in the project showcase, optionally with its own detail page and links to demos, repositories, or writing.
_Avoid_: portfolio item, work

**Photo album**:
A collection in the photo gallery. It is a page bundle whose photos share the album's language, captions, and lightbox navigation.
_Avoid_: gallery folder, slideshow

**Certification**:
A credential shown in the certifications section and referenced from the About page.
_Avoid_: badge, certificate item

**Media embed**:
An external video or music player placed in a page. Its placeholder is shown first and the third-party player loads only after the reader activates it.
_Avoid_: iframe, video widget

## Authoring and behavior

**Content-driven**:
Content sections whose entries are Hugo content files or page bundles rather than data files. It allows per-language content and per-entry pages.
_Avoid_: data-driven (for projects, books, certificates, or photos)

**Bilingual page**:
A page with Simplified Chinese and English variants stored as `.zh.md` and `.en.md`. Chinese is served at the site root and English under `/en/`; both variants use English URL slugs.
_Avoid_: translated duplicate, localized copy

**AI enrichment**:
The opt-in, pre-build step that writes summaries into content files. It is not part of the Hugo build and never runs in the reader's browser.
_Avoid_: runtime AI, auto-summary pipeline

**Self-hosted first**:
The default of serving fonts, math rendering, and theme assets from the site itself. Third-party requests happen only for user-activated embeds.
_Avoid_: offline-only (the site still links to external embeds)
