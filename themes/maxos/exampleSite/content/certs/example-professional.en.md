---
# Full name shown in the list and on the detail page.
title: "Example Professional Certification"
# Short name for the mobile list; optional.
shortTitle: "Example Pro"
# Content date; the credential's own earned date is certMeta.earnedDate below.
date: 2026-02-20
# Structured certification data. Everything except issuer is optional.
certMeta:
  # Issuer: groups the list page and shows as the kicker and a fact row; required.
  issuer: "Example Foundation"
  # Badge image: a path under assets/ or a remote URL; optional.
  badgeImage: "images/badges/example-professional.png"
  # Date earned (YYYY-MM-DD); optional, falls back to the page date.
  earnedDate: "2026-02-20"
  # Expiry date (YYYY-MM-DD); optional. Set here, so the Expires row renders.
  expiryDate: "2029-02-20"
  # Status: Active gets the accent pill; Active and Expired are shown in the UI
  # language, other values render as-is; omitting it shows the localised Active
  # label without the pill. Keep canonical English values.
  status: "Active"
  # Level: free text shown in the detail page's meta row; optional.
  level: "Professional"
  # Credential ID: shown in the facts list; optional.
  credentialId: "EXAMPLE-PRO-0001"
  # Verify link: optional; when set, the Verify and All certifications buttons
  # both render.
  credentialUrl: "https://example.com/credentials/EXAMPLE-PRO-0001"
  # Skills: a list joined with commas in the facts list; optional.
  skills: ["Architecture", "Operations", "Cost management"]
---

The body of a certification page is ordinary Markdown, so this is the place for
what the credential actually meant rather than what the syllabus said.

Everything else on this page — the issuer kicker, the badge, the dates, the facts
list and the verify button — comes from the `certMeta` block in the front matter.
