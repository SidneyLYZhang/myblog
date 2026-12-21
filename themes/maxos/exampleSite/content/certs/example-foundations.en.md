---
# Full name shown in the list and on the detail page.
title: "Example Foundations Certification"
# Short name for the mobile list; optional.
shortTitle: "Example Found."
# Content date; the credential's own earned date is certMeta.earnedDate below.
date: 2024-06-11
# Structured certification data. Everything except issuer is optional.
certMeta:
  # Issuer: groups the list page and shows as the kicker and a fact row; required.
  issuer: "Another Issuer"
  # Badge image: a path under assets/ or a remote URL; optional.
  badgeImage: "images/badges/example-foundations.png"
  # Date earned (YYYY-MM-DD); optional, falls back to the page date.
  earnedDate: "2024-06-11"
  # Expiry date (YYYY-MM-DD); optional. Set here, so the Expires row renders.
  expiryDate: "2027-06-11"
  # Status: Active gets the accent pill; Active and Expired are shown in the UI
  # language, other values render as-is; omitting it shows the localised Active
  # label without the pill. Keep canonical English values.
  status: "Expired"
  # Level: free text shown in the detail page's meta row; optional.
  level: "Foundations"
  # Credential ID: shown in the facts list; optional.
  credentialId: "ANOTHER-FND-1138"
  # Verify link: optional. Unset here, so the Verify and All certifications buttons
  # do not render.
  # Skills: a list joined with commas in the facts list; optional.
  skills: ["Fundamentals"]
---

A second issuer, so the list page has two groups to sort. Issuers are ordered by
their most recent credential, which puts the track you are actively certifying on
above the ones you have moved past.

This credential is also marked `Expired` and has no `credentialUrl`, so it loses
the accent status pill and the verify button.
