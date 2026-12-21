---
# Full name shown in the list and on the detail page.
title: "Example Associate Certification"
# Short name for the mobile list; optional. Without it the theme derives one from
# a trailing acronym in the title, or trims the vendor prefix.
shortTitle: "Example Assoc."
# Content date; the credential's own earned date is certMeta.earnedDate below.
date: 2025-09-08
# Structured certification data. Everything except issuer is optional; omitted
# fields render nothing (earnedDate and status have fallbacks).
certMeta:
  # Issuer: groups the list page and shows as the kicker and a fact row; required.
  issuer: "Example Foundation"
  # Badge image: a path under assets/ or a remote URL; optional. An omitted or
  # unresolved badge falls back to a placeholder square.
  badgeImage: "images/badges/example-associate.png"
  # Date earned (YYYY-MM-DD); optional, falls back to the page date.
  earnedDate: "2025-09-08"
  # Expiry date (YYYY-MM-DD); optional. Unset here, so no Expires row appears.
  # Status: Active gets the accent pill; Active and Expired are shown in the UI
  # language, other values render as-is; omitting it shows the localised Active
  # label without the pill. Keep canonical English values.
  status: "Active"
  # Level: free text shown in the detail page's meta row; optional.
  level: "Associate"
  # Credential ID: shown in the facts list; optional.
  credentialId: "EXAMPLE-ASC-0042"
  # Verify link: optional; when set, the Verify and All certifications buttons
  # both render.
  credentialUrl: "https://example.com/credentials/EXAMPLE-ASC-0042"
  # Skills: a list joined with commas in the facts list; optional.
  skills: ["Deployment", "Monitoring", "Troubleshooting"]
---

This one has no `expiryDate`, so the Expires row is simply absent. Most of the
facts list is optional: omit a field and its row disappears.
