---
status: accepted
---
# Use content-driven sections and bilingual page pairs

Projects, books, certifications, and photo albums are content sections or page bundles. Photo albums are page bundles so images and per-language captions travel together. Bilingual pages use `.zh.md` and `.en.md` pairs; Chinese is the default at the site root, English is served under `/en/`, and both use English URL slugs. Resume and home quotes remain data-driven, but with language-scoped lookup and a default fallback.

Content files were chosen over data-file catalogs because they support per-entry pages, per-language content, images as page resources, and a normal editor workflow. The cost is duplicated translation files and visibly more content files. Data files remain appropriate for site-wide structured details that are not individual pages.
