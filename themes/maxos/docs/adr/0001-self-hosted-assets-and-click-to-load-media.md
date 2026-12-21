---
status: accepted
---
# Self-host theme assets and load external media on click

maxos serves its own fonts, math rendering, and lightbox code. Nunito stays the Latin face; Chinese uses self-hosted Noto Sans SC subsets keyed by `unicode-range`, so only the characters a page needs are fetched. LaTeX is rendered by self-hosted KaTeX, and the gallery lightbox uses the browser's native `<dialog>` with no library. YouTube, Bilibili, QQ Music, and the generic iframe shortcode default to a placeholder; the third-party player loads only after the reader activates it.

The trade-off is a larger theme and one extra click for media. It keeps ordinary pages free of third-party requests, which is the theme's defining promise, and keeps media loading under the reader's control. CDN-hosted math and eagerly loaded iframes were rejected for the default path; direct loading remains available per embed when a site explicitly wants it.
