---
# Page title.
title: "About"
# Use the About layout: prose and summary rows on the left, portrait and social
# icons on the right.
layout: about
# Rendered as HTML: use separate about__title-part spans (accent highlights one)
# rather than <br>; they stack on desktop and reflow on a phone. Falls back to
# params.aboutHeading.
heading: '<span class="about__title-part">Minimal.</span> <span class="about__title-part">Fast.</span> <span class="about__title-part accent">Yours.</span>'
# Optional: set portrait here to override params.portrait for this page only. The
# value is resolved as a page resource first, then under assets/; unset shows the
# empty frame.
---

This is the About layout. It puts your prose and a couple of summary rows in the
left column, and a portrait with a row of social icons on the right.

`params.portrait` is deliberately unset on this demo site, so what you see to the
right is the empty frame. Point it at an image under `assets/` (a page resource
works too), or set `portrait` in this page's front matter to override the site
value for this page. The theme resizes the image to 800px wide, converts it to
WebP, and emits real dimensions so the page never shifts as it loads.

The heading above comes from this page's `heading` front matter, falling back to
`params.aboutHeading` and then to the page title with an accent dot. The parts are
separate spans rather than one line with `<br>` tags: on a wide screen they stack,
and on a phone they reflow into a single sentence. A `<br>` cannot do both.

The rows below link to the certifications section and the resume. Each one appears
only if that page exists, so a site without a certifications section never shows an
empty Certs row.

The social icons under the portrait come from `params.socialIcons` in the site
config (for example `hugo.toml`); an RSS link is appended automatically, so do not
list `rss` yourself.
