# maxos AI summaries

> 中文概览见
> [`docs/guides/zh/features.md`](../docs/guides/zh/features.md#ai-摘要与阅读时间)。

A standalone, pre-build CLI that writes a short summary into each content page's YAML
front matter. It lives in `tools/`, is independent of the Hugo theme, and never runs
during a Hugo build: Hugo only reads the stored `summary` and `ai` values.

## Requirements

- Node.js 18 or newer
- pnpm, to install the single `yaml` dependency

## Install

```sh
cd tools
pnpm install
```

`tools/pnpm-workspace.yaml` sets `nodeLinker: hoisted` so installation also works on
filesystems that cannot create pnpm's default symlinks.

## Quick start

From the repository root:

```sh
# Preview what a mock run would change (writes nothing, needs no API key)
node tools/ai-summary.mjs --content-dir exampleSite/content --mock --dry-run

# Write deterministic offline summaries for posts
node tools/ai-summary.mjs --content-dir exampleSite/content --mock
```

From `tools/`:

```sh
pnpm ai --content-dir ../exampleSite/content --mock
```

Real mode talks to DeepSeek's OpenAI-compatible endpoint by default:

```sh
export AI_API_KEY=sk-...
node tools/ai-summary.mjs --content-dir exampleSite/content
```

For OpenAI or another OpenAI-compatible provider, set the base URL (include the version
prefix) and model:

```sh
export AI_API_KEY=sk-...
export AI_BASE_URL=https://api.openai.com/v1
export AI_MODEL=gpt-4o-mini
node tools/ai-summary.mjs --content-dir exampleSite/content
```

In PowerShell, set variables with `$env:AI_API_KEY = 'sk-...'` instead of `export`.
Command-line flags override the environment: `--base-url` beats `AI_BASE_URL` and
`--model` beats `AI_MODEL`.

## Options

| Option | Description |
| --- | --- |
| `--content-dir <dir>` | Hugo content directory, resolved from the current working directory. Default: `content`. |
| `--section <name>` | Section to scan. Repeat the flag or use a comma-separated list. Default: `posts`. |
| `--lang <zh\|en>` | Only process pages in this language. |
| `--mock` | Use the deterministic offline summarizer. No API key and no network. |
| `--dry-run` | Print the files that would be updated and write nothing. |
| `--force` | Regenerate summaries, including author-written summaries. |
| `--check` | Exit non-zero when any page needs a summary update. Writes nothing and needs no API key. |
| `--base-url <url>` | Override `AI_BASE_URL` for this run. |
| `--model <name>` | Override `AI_MODEL` for this run. |
| `--help`, `-h` | Show usage. |
| `--version` | Show the version. |

### Environment

| Variable | Description |
| --- | --- |
| `AI_API_KEY` | Required in real generation mode. Not needed for `--mock`, `--dry-run`, or `--check`. |
| `AI_BASE_URL` | OpenAI-compatible API base URL including the version prefix. Default: `https://api.deepseek.com/v1`. |
| `AI_MODEL` | Model name. Default: `deepseek-chat`. |

The API key is only sent in the `Authorization` header. It is never printed, logged, or
included in error messages.

## What gets written

A new or regenerated page gets a top-level `summary` string and an `ai` map:

```yaml
summary: "Two or three neutral sentences about the page."
ai:
  hash: "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08" # SHA-256 hex digest
  model: "deepseek-chat"
  generatedAt: "2026-01-01T00:00:00.000Z"
```

- `ai.hash` is the SHA-256 of the body after the front matter, with line endings
  normalized to `\n`. The front matter itself is not part of the hash, so editing the
  title or tags does not invalidate a summary.
- `ai.model` is the configured model in real mode and always `mock` in mock mode.
- `ai.generatedAt` is an ISO 8601 timestamp.
- Other keys already present in `ai` are preserved. Unrelated front matter, comments, key
  order, and the body are preserved as far as the YAML document round-trip allows. The
  body itself is never rewritten.
- Reading time is deliberately not generated: the theme calculates it locally, and the
  tool never writes or changes `readingMinutes`.
- Files are written as UTF-8 without a BOM. The original newline style is kept for the
  front matter and the body.

### Skip and regeneration rules

| Page state | Default behavior |
| --- | --- |
| No `summary` (or an empty one) and no `ai.hash` | Generate. |
| Non-empty `summary` present, no `ai.hash` | Treat as an author-written summary; skip. `--force` overwrites it. |
| `ai.hash` matches the current body hash and `summary` exists | Skip. |
| `ai.hash` matches but `summary` is missing or empty | Generate. |
| `ai.hash` differs from the current body hash | Regenerate. |
| `--force` | Regenerate regardless of the state above. |

### Pages that are scanned

- `<content-dir>/<section>/**/*.md`, including page bundles such as
  `my-post/index.md`, `my-post/index.zh.md`, and `my-post/index.en.md`.
- Page language comes from the file name: `.zh.md` is `zh`, `.en.md` is `en`, and any
  other `.md` file defaults to `en`. `--lang` filters by that language.
- Branch bundles (`_index.md` and language variants), files without YAML front matter,
  files using TOML or JSON front matter, pages with an empty body, and pages with no
  prose left after Markdown cleanup are skipped and reported with a reason.
- Running from the repository root needs `--content-dir exampleSite/content`; the default
  `content` is relative to the current working directory.

## Modes

- **Mock mode (`--mock`)** is deterministic and offline. It removes code blocks, headings,
  images, HTML comments, shortcodes, and table markup from the body, keeps link and
  emphasis text, and uses the first one or two complete sentences. Chinese targets about
  60–120 characters and English about 35–55 words; shorter pages use the text they have.
  A single sentence longer than the budget is cut at the budget with an ellipsis.
- **Dry run (`--dry-run`)** lists each page that would be updated and its reason. It never
  writes files, never calls the API, and needs no API key.
- **Check mode (`--check`)** is meant for CI. It runs the same decision logic without
  writing or calling the API, lists pages that need an update, and exits with code `1` if
  any page needs one. `--check --force` reports every eligible page as needing an update.
  Malformed front matter also fails the check.
- **Real mode** is the default when `--mock` is not passed. If at least one page needs an
  update and `AI_API_KEY` is missing, the command exits with code `2` before writing any
  file. Files are processed sequentially; a failure on one page is reported and does not
  stop the remaining pages.

## Real mode API details

The CLI sends `POST {baseUrl}/chat/completions` with a low temperature (`0.2`), two
messages (system and user), and the configured model. The system prompt asks the model to:

- write in the page language;
- give a neutral 2–3 sentence overview (about 80–120 Chinese characters or 40–60 English
  words);
- rely only on the page content and never invent facts;
- return only the summary text, with no Markdown, headings, lists, quotes, or prefixes.

The user message contains the page language, title, and raw Markdown body. Trailing
slashes on the base URL are removed and an accidental repeated trailing `/v1` is collapsed
before `/chat/completions` is appended. The base URL must include the version prefix that
the provider expects (the default DeepSeek URL already does); the CLI does not add a
second `/v1`.

HTTP `429` and `5xx` responses are retried up to three times with exponential backoff
(0.5 s, 1 s, and 2 s by default). Other HTTP errors, network failures, invalid JSON, and
responses without summary text are not retried; they are reported with a non-zero exit
code. Common model artifacts (a wrapping code fence, a leading `Summary:` label, or
wrapping quotes) are removed, and line breaks are collapsed into a single-line summary.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success, nothing to update, or `--check` passed. |
| `1` | At least one page failed, malformed front matter was found, or `--check` found pages needing an update. |
| `2` | Invalid arguments, configuration problems (such as a missing `AI_API_KEY` in real mode), or a missing content directory. |

## Tests

```sh
cd tools
node --test        # or: pnpm test
```

The suite uses `node:test` and temporary directories. It never touches the network: mock
mode, `--dry-run`, and `--check` are checked with a fetch stub that throws on any call,
and real-mode request, retry, and failure paths use an in-memory fake `fetch`.
