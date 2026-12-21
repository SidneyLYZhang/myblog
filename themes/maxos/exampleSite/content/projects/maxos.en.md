---
# Project card title.
title: "maxos theme"
# One-line description shown on the card and the detail page.
description: "A minimalist, dark-first, self-hosted bilingual Hugo theme — and this site itself."
# Lists sort by date descending; the card shows this date.
date: 2026-05-04
# projectMeta quick reference:
#   status: Active / WIP / Archived; other values render as-is
#   stack: array of technologies, joined with · on the card
#   coverImage: path under assets/
#   links: [{label, url}]; without a body the card opens the first link
projectMeta:
  status: "Active"
  stack: ["Hugo", "JavaScript", "CSS"]
  coverImage: "images/projects/maxos-theme.jpg"
  links:
    - label: "GitHub"
      url: "https://github.com/SidneyLYZhang/maxos"
    - label: "Live demo"
      url: "https://sidneylzhang.github.io/maxos/"
---

maxos is the personal-site theme I rebuilt after forking nuno. It keeps the
typed masthead, numbered post cards and restrained palette system, and adds
Chinese typography, bilingual content, KaTeX, AI summaries, click-to-load media,
a project showcase and a photo gallery.

It is self-hosted first: fonts, math rendering and the lightbox ship with the
site, so ordinary pages make no third-party requests. YouTube, Bilibili and QQ
Music load only after the reader clicks.
