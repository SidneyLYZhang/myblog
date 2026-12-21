# Security Policy

## Supported versions

The `main` branch is the only supported version. Fixes are not backported.

## Reporting a vulnerability

Please **do not open a public issue** for a security problem.

Use GitHub's private vulnerability reporting:
[**Report a vulnerability**](https://github.com/SidneyLYZhang/maxos/security/advisories/new).
That opens a private thread visible only to you and the maintainer.

Expect an initial response within a week. This is a spare-time project, so please
be patient — and if the issue is being actively exploited somewhere, say so up
front and it will be prioritised.

## Scope

maxos is a Hugo theme: templates, CSS and a little JavaScript. It has no server
component and no database. Ordinary pages make no third-party requests: fonts,
KaTeX and the lightbox code are self-hosted, and YouTube, Bilibili, QQ Music and
generic iframes load only after the reader clicks. The following are genuinely in
scope:

- **Cross-site scripting.** The theme uses `safeHTML`, `safeJS` and `safeCSS` in
  a few places where Go's contextual escaping gets in the way — the typed
  masthead payload, the speculation-rules block, the inlined stylesheet, the
  `heading` front matter, and media/embed attributes. A way to get script
  execution from ordinary post content, front matter or shortcode parameters is
  a vulnerability.
- **Content injection through the search index.** `layouts/index.json` and
  `assets/js/search.js` build and render results from page titles, descriptions
  and tags. The renderer escapes these; a bypass is a vulnerability.
- **Build-time file disclosure** — anything that causes Hugo to publish a file
  from outside the site that the author did not intend.
- **The AI summary CLI** in `tools/`: command injection, leaking an API key in
  logs or error output, path traversal while scanning content, or writing outside
  the content file being updated.

Out of scope:

- Vulnerabilities in Hugo itself. Report those to
  [gohugoio/hugo](https://github.com/gohugoio/hugo/security).
- Vulnerabilities in the third-party platforms embedded through the shortcodes.
- Anything requiring the attacker to already control the site's source, config
  or `data/` files. A site owner writing `<script>` into their own
  `params.masthead` is a documented capability, not a vulnerability.
- The site owner opting into `params.mediaDirect = true` or `direct="true"` and
  loading a third-party iframe eagerly. That is their choice.
- The site owner running the AI CLI against a chosen endpoint; the tool sends
  page content to that endpoint when explicitly run, and that is its purpose.
- Missing hardening headers. A theme cannot set HTTP headers; those belong to
  your host.
- Reports from automated scanners with no demonstrated impact.
