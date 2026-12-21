#!/usr/bin/env node
/**
 * maxos AI summary generator.
 *
 * Scans Hugo content pages, asks an OpenAI-compatible chat completions
 * endpoint for a short summary, and stores the result in YAML front matter:
 *
 *   summary: "Two or three sentences."
 *   ai:
 *     hash: "<sha256 of the body with normalized line endings>"
 *     model: "<model id or 'mock'>"
 *     generatedAt: "<ISO timestamp>"
 *
 * It never touches `readingMinutes` and never calls AI during a Hugo build.
 * A page that has a `summary` but no `ai.hash` is an author-written summary
 * and is left alone unless `--force` is used.
 */

import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isMap, isScalar, parseDocument, Scalar } from 'yaml';

export const DEFAULT_BASE_URL = 'https://api.deepseek.com/v1';
export const DEFAULT_MODEL = 'deepseek-chat';
export const DEFAULT_SECTION = 'posts';

const MOCK_LIMITS = Object.freeze({
  zh: Object.freeze({ min: 60, max: 120 }),
  en: Object.freeze({ min: 35, max: 55 }),
});

const TEMPERATURE = 0.2;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 500;
const REQUEST_TIMEOUT_MS = 60_000;

const BRANCH_BUNDLE_RE = /^_index(?:\..+)?\.md$/i;
const CJK_CHAR_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
const WORD_RE = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;

export class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

function readVersion() {
  try {
    const packageJson = JSON.parse(
      readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
    );
    return typeof packageJson.version === 'string' ? packageJson.version : '0.0.0';
  } catch {
    return '0.0.0';
  }
}

export const VERSION = readVersion();

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function toPosix(filePath) {
  return filePath.split(path.sep).join('/');
}

function pickConfig(cliValue, envValue, fallback, label) {
  if (typeof cliValue === 'string') {
    const value = cliValue.trim();
    if (!value) throw new UsageError(`${label} must not be empty`);
    return value;
  }
  const env = typeof envValue === 'string' ? envValue.trim() : '';
  return env || fallback;
}

function validateBaseUrl(baseUrl) {
  let parsed;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new UsageError(`invalid base URL: ${baseUrl} (set --base-url or AI_BASE_URL)`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UsageError('base URL must use http or https');
  }
}

const HELP_TEXT = `Usage: maxos-ai-summary [options]

Generate summaries for maxos content pages and store them in YAML front matter.
Hugo builds only read the stored values; no AI call happens during a build.

Options:
  --content-dir <dir>   Hugo content directory (default: content)
  --section <name>      Section to scan; repeatable or comma-separated (default: ${DEFAULT_SECTION})
  --lang <zh|en>        Only process pages in this language
  --mock                Offline, deterministic summaries; no API key or network
  --dry-run             List pages that would be updated; write nothing
  --force               Regenerate summaries, including manual ones
  --check               Exit non-zero if any page needs an update; write nothing
  --base-url <url>      OpenAI-compatible API base URL, including the version
                        prefix (default: AI_BASE_URL or ${DEFAULT_BASE_URL})
  --model <name>        Model name (default: AI_MODEL or ${DEFAULT_MODEL})
  --help, -h            Show this help
  --version             Show the version

Environment:
  AI_API_KEY   API key for real mode (required unless --mock, --dry-run or --check)
  AI_BASE_URL  API base URL, including the version prefix
  AI_MODEL     Model name

Summary rules:
  - A page with a summary but no ai.hash is a manual summary: skipped unless --force.
  - A page whose ai.hash matches the current body hash is skipped.
  - A page whose ai.hash differs from the body hash is regenerated.
  - readingMinutes and description are never generated or modified.

Examples:
  node tools/ai-summary.mjs --content-dir exampleSite/content --mock --dry-run
  node tools/ai-summary.mjs --content-dir exampleSite/content --section posts,notes
  AI_API_KEY=... AI_BASE_URL=https://api.openai.com/v1 AI_MODEL=gpt-4o-mini \\
    node tools/ai-summary.mjs --content-dir exampleSite/content --check

Exit codes:
  0  success, or nothing to update
  1  a page failed, or --check found pages that need an update
  2  invalid arguments or missing configuration`;

export function parseCliArguments(argv) {
  // npm-style invocations (`pnpm ai -- --mock`) forward the separator to the
  // script, while pnpm passes extra arguments through without it. Accept both.
  const args = argv[0] === '--' ? argv.slice(1) : argv;
  let parsed;
  try {
    parsed = parseArgs({
      args,
      options: {
        'content-dir': { type: 'string' },
        section: { type: 'string', multiple: true },
        lang: { type: 'string' },
        mock: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        force: { type: 'boolean' },
        check: { type: 'boolean' },
        'base-url': { type: 'string' },
        model: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean' },
      },
      strict: true,
      allowPositionals: false,
    });
  } catch (error) {
    throw new UsageError(errorMessage(error));
  }

  const { values } = parsed;
  if (values.help) return { help: true };
  if (values.version) return { version: true };

  const contentDir = values['content-dir'] ?? 'content';
  if (contentDir.trim() === '') throw new UsageError('--content-dir must not be empty');

  const sections = [];
  const rawSections = values.section ?? [];
  for (const value of rawSections) {
    for (const part of value.split(',')) {
      const name = part.trim();
      if (name && !sections.includes(name)) sections.push(name);
    }
  }
  if (rawSections.length > 0 && sections.length === 0) {
    throw new UsageError('--section needs a non-empty section name');
  }
  if (sections.length === 0) sections.push(DEFAULT_SECTION);

  let lang = null;
  if (values.lang !== undefined) {
    lang = values.lang.trim().toLowerCase();
    if (lang !== 'zh' && lang !== 'en') {
      throw new UsageError('--lang must be "zh" or "en"');
    }
  }

  return {
    contentDir,
    sections,
    lang,
    mock: Boolean(values.mock),
    dryRun: Boolean(values['dry-run']),
    force: Boolean(values.force),
    check: Boolean(values.check),
    baseUrl: values['base-url'],
    model: values.model,
  };
}

/* ------------------------------------------------------------------ */
/* Content scanning and front matter handling                          */
/* ------------------------------------------------------------------ */

export function detectLanguage(filePath) {
  const base = path.basename(String(filePath)).toLowerCase();
  if (base.endsWith('.zh.md')) return 'zh';
  if (base.endsWith('.en.md')) return 'en';
  return 'en';
}

function detectNewline(text) {
  const crlf = (text.match(/\r\n/g) || []).length;
  const totalLf = (text.match(/\n/g) || []).length;
  const lf = totalLf - crlf;
  return crlf > 0 && crlf >= lf ? '\r\n' : '\n';
}

/**
 * Split a content file into YAML front matter and body. The body is returned
 * byte-for-byte (minus a leading BOM from the file), so line endings in the
 * body survive a write untouched.
 */
export function parseContentFile(source) {
  if (typeof source !== 'string') throw new TypeError('source must be a string');
  let text = source;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  const firstNewline = text.indexOf('\n');
  const firstLineRaw = firstNewline === -1 ? text : text.slice(0, firstNewline);
  const firstLine = firstLineRaw.endsWith('\r') ? firstLineRaw.slice(0, -1) : firstLineRaw;

  if (!/^---[ \t]*$/.test(firstLine)) {
    let format = null;
    if (firstLine === '+++') format = 'TOML';
    else if (text.startsWith('{')) format = 'JSON';
    return { status: 'no-front-matter', format };
  }
  if (firstNewline === -1) return { status: 'unterminated' };

  const contentStart = firstNewline + 1;
  let lineStart = contentStart;
  while (lineStart <= text.length) {
    const newlineIndex = text.indexOf('\n', lineStart);
    const rawLineEnd = newlineIndex === -1 ? text.length : newlineIndex;
    const lineEnd = rawLineEnd > lineStart && text[rawLineEnd - 1] === '\r'
      ? rawLineEnd - 1
      : rawLineEnd;
    const line = text.slice(lineStart, lineEnd);

    if (/^(?:---|\.\.\.)[ \t]*$/.test(line)) {
      let frontMatterEnd = lineStart;
      if (frontMatterEnd > contentStart && text[frontMatterEnd - 1] === '\n') {
        frontMatterEnd -= 1;
        if (frontMatterEnd > contentStart && text[frontMatterEnd - 1] === '\r') {
          frontMatterEnd -= 1;
        }
      }
      const frontMatter = text.slice(contentStart, frontMatterEnd);
      const bodyStart = newlineIndex === -1 ? text.length : newlineIndex + 1;
      return {
        status: 'ok',
        frontMatter,
        body: text.slice(bodyStart),
        newline: detectNewline(text),
        closingDelimiter: line.startsWith('...') ? '...' : '---',
      };
    }
    if (newlineIndex === -1) break;
    lineStart = newlineIndex + 1;
  }
  return { status: 'unterminated' };
}

export function computeBodyHash(body) {
  const normalized = String(body).replace(/\r\n?/g, '\n');
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

function parseFrontMatterDocument(frontMatter) {
  let doc;
  try {
    doc = parseDocument(frontMatter);
  } catch (error) {
    throw new Error(`invalid YAML front matter: ${errorMessage(error)}`);
  }
  if (doc.errors.length > 0) {
    throw new Error(`invalid YAML front matter: ${doc.errors[0].message}`);
  }
  if (doc.contents == null) {
    doc.contents = doc.createNode({});
  } else if (!isMap(doc.contents)) {
    throw new Error('YAML front matter must be a mapping');
  }
  return doc;
}

function pairKey(pair) {
  return isScalar(pair.key) ? pair.key.value : pair.key;
}

function findPair(map, key) {
  if (!isMap(map)) return undefined;
  return map.items.find((pair) => pairKey(pair) === key);
}

function copyCommentProps(from, to) {
  if (!from || !to || typeof from !== 'object' || typeof to !== 'object') return;
  for (const prop of ['comment', 'commentBefore', 'spaceBefore']) {
    if (from[prop] != null) to[prop] = from[prop];
  }
}

function setScalarValue(doc, map, key, value, { doubleQuote = false } = {}) {
  const node = doc.createNode(value);
  if (doubleQuote) node.type = Scalar.QUOTE_DOUBLE;
  const pair = findPair(map, key);
  if (pair) {
    copyCommentProps(pair.value, node);
    pair.value = node;
  } else {
    map.set(key, node);
  }
  return node;
}

function applyGeneratedMetadata(doc, { summary, hash, model, generatedAt }) {
  if (!isMap(doc.contents)) throw new Error('YAML front matter must be a mapping');
  setScalarValue(doc, doc.contents, 'summary', summary, { doubleQuote: true });

  let aiPair = findPair(doc.contents, 'ai');
  let aiMap;
  if (aiPair && isMap(aiPair.value)) {
    aiMap = aiPair.value;
  } else {
    aiMap = doc.createNode({});
    if (aiPair) {
      copyCommentProps(aiPair.value, aiMap);
      aiPair.value = aiMap;
    } else {
      doc.contents.set('ai', aiMap);
    }
  }
  setScalarValue(doc, aiMap, 'hash', hash);
  setScalarValue(doc, aiMap, 'model', model);
  setScalarValue(doc, aiMap, 'generatedAt', generatedAt);
}

function serializeContentFile(doc, body, newline, closingDelimiter = '---') {
  let serialized = doc
    .toString({ lineWidth: 0, flowCollectionPadding: false })
    .replace(/\r\n?/g, '\n');
  // Drop only the single trailing newline that ends the YAML document; any
  // further blank lines may belong to a trailing block scalar or comment.
  if (serialized.endsWith('\n')) serialized = serialized.slice(0, -1);
  const frontMatter = serialized ? `${serialized.replace(/\n/g, newline)}${newline}` : '';
  return `---${newline}${frontMatter}${closingDelimiter}${newline}${body}`;
}

function isSummaryPresent(value) {
  if (value == null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

function analyzeSource(source, { force }) {
  const parsed = parseContentFile(source);
  if (parsed.status === 'no-front-matter') {
    return {
      status: 'skip',
      reason: parsed.format
        ? `${parsed.format} front matter is not supported (only YAML front matter can be summarized)`
        : 'no YAML front matter found',
    };
  }
  if (parsed.status === 'unterminated') {
    throw new Error('front matter starts with "---" but has no closing delimiter');
  }

  const doc = parseFrontMatterDocument(parsed.frontMatter);
  if (parsed.body.trim() === '') return { status: 'skip', reason: 'empty body' };
  const prose = markdownToPlainText(parsed.body);
  if (!prose) return { status: 'skip', reason: 'no prose after removing Markdown and code' };

  const hash = computeBodyHash(parsed.body);
  const summaryPresent = isSummaryPresent(doc.get('summary'));
  const aiHashValue = doc.getIn(['ai', 'hash']);
  const aiHash = typeof aiHashValue === 'string' && aiHashValue.length > 0 ? aiHashValue : null;
  const rawTitle = doc.get('title');
  const title = typeof rawTitle === 'string' || typeof rawTitle === 'number'
    ? String(rawTitle)
    : '';

  let needsUpdate;
  let reason;
  if (force) {
    needsUpdate = true;
    reason = 'forced';
  } else if (aiHash === null) {
    if (summaryPresent) {
      return { status: 'skip', reason: 'manual summary without ai.hash (use --force to overwrite)' };
    }
    needsUpdate = true;
    reason = 'missing summary';
  } else if (aiHash !== hash) {
    needsUpdate = true;
    reason = 'content changed since the last generation (hash mismatch)';
  } else if (!summaryPresent) {
    needsUpdate = true;
    reason = 'missing summary';
  } else {
    return { status: 'skip', reason: 'summary up to date' };
  }

  return {
    status: 'pending',
    reason,
    record: {
      doc,
      body: parsed.body,
      hash,
      newline: parsed.newline,
      closingDelimiter: parsed.closingDelimiter,
      title,
    },
  };
}

function resolveSectionDir(contentDir, section) {
  if (section.includes('\0')) throw new UsageError('--section contains an invalid character');
  if (path.isAbsolute(section)) {
    throw new UsageError(`--section must be relative to the content directory: ${section}`);
  }
  const target = path.resolve(contentDir, section);
  const relative = path.relative(contentDir, target);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new UsageError(`--section must stay inside the content directory: ${section}`);
  }
  return target;
}

async function collectMarkdownFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectMarkdownFiles(fullPath)));
    } else if (entry.isFile() && /\.md$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

function deriveFallbackTitle(file) {
  let name = path.basename(file).replace(/\.md$/i, '').replace(/\.(?:zh|en)$/i, '');
  if (name.toLowerCase() === 'index') name = path.basename(path.dirname(file));
  const title = name.replace(/[-_]+/g, ' ').trim();
  return title || 'Untitled';
}

/* ------------------------------------------------------------------ */
/* Markdown cleanup, sentence splitting, and mock summaries            */
/* ------------------------------------------------------------------ */

function decodeHtmlEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower === 'amp') return '&';
    if (lower === 'lt') return '<';
    if (lower === 'gt') return '>';
    if (lower === 'quot') return '"';
    if (lower === 'apos') return "'";
    if (lower === 'nbsp') return ' ';
    if (lower.startsWith('#x')) {
      const codePoint = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }
    if (lower.startsWith('#')) {
      const codePoint = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }
    return match;
  });
}

function normalizeProseWhitespace(text) {
  let result = text.replace(/\s+/gu, ' ').trim();
  result = result.replace(/([\u3400-\u9FFF\uF900-\uFAFF]) +(?=[\u3400-\u9FFF\uF900-\uFAFF])/g, '$1');
  result = result.replace(/ +([，。！？；：、）】》」』…])/gu, '$1');
  result = result.replace(/([，。！？；：、）】》」』…]) +/gu, '$1');
  result = result.replace(/([（【《「『]) +/gu, '$1');
  return result;
}

/**
 * Turn Markdown body text into plain prose for the offline mock.
 * Code blocks, fences, images, HTML comments, shortcodes, tables markup, and
 * headings are dropped; link text and emphasis text are kept.
 */
export function markdownToPlainText(markdown) {
  if (typeof markdown !== 'string') return '';
  let text = markdown.replace(/\r\n?/g, '\n');
  text = text.replace(/<!--[\s\S]*?-->/g, ' ');
  text = text.replace(/\{\{[<%][\s\S]*?[>%]\}\}/g, ' ');

  const lines = text.split('\n');
  const output = [];
  let fence = null;

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const fenceMatch = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/.exec(rawLine);
    if (fence) {
      if (
        fenceMatch
        && fenceMatch[1][0] === fence.char
        && fenceMatch[1].length >= fence.length
        && /^[ \t]*$/.test(fenceMatch[2])
      ) {
        fence = null;
      }
      continue;
    }
    if (fenceMatch && !(fenceMatch[1][0] === '`' && fenceMatch[2].includes('`'))) {
      fence = { char: fenceMatch[1][0], length: fenceMatch[1].length };
      continue;
    }

    // Setext heading underline: drop the heading text line above it as well.
    if (/^[ \t]{0,3}(?:=+|-+)[ \t]*$/.test(rawLine)) {
      const previousRaw = index > 0 ? lines[index - 1] : '';
      if (previousRaw.trim() !== '' && output.length > 0) output.pop();
      continue;
    }
    // Thematic break made of stars or underscores.
    if (/^[ \t]{0,3}(?:(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})[ \t]*$/.test(rawLine)) continue;
    // Reference link and footnote definitions.
    if (/^[ \t]{0,3}\[(?!\^)[^\]]+\]:[ \t]*\S/.test(rawLine)) continue;
    if (/^[ \t]{0,3}\[\^[^\]]+\]:/.test(rawLine)) continue;
    // Table delimiter row.
    if (
      /^[ \t]{0,3}\|?[ \t]*:?-{3,}:?[ \t]*(?:\|[ \t]*:?-{3,}:?[ \t]*)+\|?[ \t]*$/.test(rawLine)
    ) {
      continue;
    }

    let line = rawLine;
    line = line.replace(/^[ \t]{0,3}(?:>[ \t]?)+/, '');
    line = line.replace(/^[ \t]{0,3}(?:[-*+]|\d+[.)])[ \t]+/, '');
    line = line.replace(/^\[[ xX]\][ \t]+/, '');

    // ATX headings are dropped along with their markers.
    if (/^[ \t]{0,3}#{1,6}(?:[ \t]|$)/.test(line)) continue;

    // Images are dropped completely; links keep their text.
    line = line.replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, ' ');
    line = line.replace(/!\[[^\]]*\]\[[^\]]*\]/g, ' ');
    line = line.replace(/!\[[^\]]*\]/g, ' ');
    line = line.replace(/\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g, '$1');
    line = line.replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
    line = line.replace(/\[\^[^\]]+\]/g, '');

    // Autolinks and bare URLs.
    line = line.replace(/<(?:(?:https?|mailto|ftp):[^>\s]+)>/gi, ' ');
    line = line.replace(/\b(?:https?|ftp):\/\/[^\s<>"'`]+/gi, ' ');
    // Inline HTML.
    line = line.replace(/<\/?[A-Za-z][^>]*>/g, ' ');
    // Table cells.
    line = line.replace(/\|/g, ' ');
    // Inline code and emphasis markers, keeping the text inside.
    line = line.replace(/`+([^`]*)`+/g, '$1');
    line = line.replace(/`/g, '');
    line = line.replace(/\*\*([^*\n]+)\*\*/g, '$1');
    line = line.replace(/__([^_\n]+)__/g, '$1');
    line = line.replace(/~~([^~\n]+)~~/g, '$1');
    line = line.replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,!?:;])/g, '$1$2');
    line = line.replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,!?:;])/g, '$1$2');
    line = decodeHtmlEntities(line);
    line = line.replace(/[ \t]+/g, ' ').trim();
    if (line) output.push(line);
  }

  const plain = normalizeProseWhitespace(output.join(' '));
  return /[\p{L}\p{N}]/u.test(plain) ? plain : '';
}

const SENTENCE_ABBREVIATIONS = new Set([
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'fig', 'no', 'al',
  'e.g', 'i.e', 'u.s', 'u.k', 'a.m', 'p.m', 'ph.d', 'inc', 'ltd', 'co', 'approx',
  'dept', 'est', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept',
  'oct', 'nov', 'dec',
]);

const CLOSING_PUNCTUATION = new Set(['”', '’', '"', "'", '」', '』', '）', ')', ']']);

function isAbbreviationAt(text, periodIndex) {
  const before = text.slice(Math.max(0, periodIndex - 12), periodIndex);
  const match = /(?:^|[\s(\["'“‘])([A-Za-z][A-Za-z.]*)$/.exec(before);
  if (!match) return false;
  const token = match[1];
  if (token.length === 1 && /[A-Z]/.test(token)) return true;
  return SENTENCE_ABBREVIATIONS.has(token.toLowerCase());
}

export function splitSentences(text) {
  const input = String(text ?? '');
  const sentences = [];
  let start = 0;
  let index = 0;

  const pushSentence = (end) => {
    const sentence = input.slice(start, end).trim();
    if (sentence) sentences.push(sentence);
    start = end;
  };

  while (index < input.length) {
    const char = input[index];
    const isCjkTerminator = char === '。' || char === '！' || char === '？' || char === '…';
    const isAsciiTerminator = char === '.' || char === '!' || char === '?';
    if (!isCjkTerminator && !isAsciiTerminator) {
      index += 1;
      continue;
    }

    let end = index + 1;
    while (end < input.length) {
      const next = input[end];
      const repeats = next === '…'
        || (isCjkTerminator && (next === '。' || next === '！' || next === '？'))
        || (isAsciiTerminator && (next === '.' || next === '!' || next === '?'));
      if (!repeats) break;
      end += 1;
    }
    while (end < input.length && CLOSING_PUNCTUATION.has(input[end])) end += 1;

    const nextChar = input[end];
    const followedByBoundary = end >= input.length
      || /\s/u.test(nextChar)
      || CJK_CHAR_RE.test(nextChar);

    let split = false;
    if (isCjkTerminator) {
      split = true;
    } else if (char === '!' || char === '?') {
      split = followedByBoundary;
    } else if (char === '.') {
      split = followedByBoundary && !isAbbreviationAt(input, index);
    }

    if (split) {
      pushSentence(end);
    }
    index = end;
  }

  if (start < input.length) {
    const tail = input.slice(start).trim();
    if (tail) sentences.push(tail);
  }
  return sentences;
}

function countSummaryUnits(text, lang) {
  if (lang === 'zh') return Array.from(text.replace(/\s+/gu, '')).length;
  return (text.match(WORD_RE) || []).length;
}

function joinSummarySentences(sentences, lang) {
  let result = '';
  for (const sentence of sentences) {
    if (!sentence) continue;
    if (!result) {
      result = sentence;
      continue;
    }
    const lastChar = result[result.length - 1];
    const needsSpace = !(lang === 'zh' && /[，。！？；：、）】》」』…”’]/.test(lastChar));
    result += needsSpace ? ` ${sentence}` : sentence;
  }
  return result;
}

function truncateSummarySentence(sentence, lang, maxUnits) {
  if (countSummaryUnits(sentence, lang) <= maxUnits) return sentence;
  if (lang === 'zh') {
    let output = '';
    let count = 0;
    for (const char of Array.from(sentence)) {
      if (!/\s/u.test(char)) {
        if (count >= maxUnits - 1) break;
        count += 1;
      }
      output += char;
    }
    output = output.trim().replace(/[\s,;:.!?，。；：！？、]+$/u, '');
    return output ? `${output}…` : '';
  }

  const matches = [...sentence.matchAll(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)];
  const lastWord = matches[maxUnits - 1];
  if (!lastWord) return '';
  let output = sentence.slice(0, lastWord.index + lastWord[0].length);
  output = output.trim().replace(/[\s,;:.!?，。；：！？、]+$/u, '');
  return output ? `${output}…` : '';
}

/**
 * Deterministic offline summary: clean the Markdown, take the first one or two
 * complete sentences, and stop before the mock length budget is exceeded.
 */
export function mockSummarize(body, lang = 'en') {
  const language = lang === 'zh' ? 'zh' : 'en';
  const plain = markdownToPlainText(body);
  if (!plain) return '';
  const sentences = splitSentences(plain);
  if (sentences.length === 0) return '';
  const limits = MOCK_LIMITS[language];
  const selected = [];

  for (const sentence of sentences) {
    if (selected.length >= 2) break;
    const candidate = joinSummarySentences([...selected, sentence], language);
    if (countSummaryUnits(candidate, language) <= limits.max) {
      selected.push(sentence);
      continue;
    }
    if (selected.length === 0) {
      const truncated = truncateSummarySentence(sentence, language, limits.max);
      if (truncated) selected.push(truncated);
    }
    break;
  }

  return joinSummarySentences(selected, language);
}

/* ------------------------------------------------------------------ */
/* Real mode: OpenAI-compatible chat completions                       */
/* ------------------------------------------------------------------ */

/**
 * Build the chat completions endpoint from an API base URL. Trailing slashes
 * are removed and an accidental repeated `/v1` suffix is collapsed, so the
 * default DeepSeek base URL never becomes `/v1/v1/...`.
 */
export function chatCompletionsUrl(baseUrl) {
  if (typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    throw new Error('base URL must not be empty');
  }
  let url = baseUrl.trim().replace(/\/+$/u, '');
  url = url.replace(/(?:\/v1){2,}$/iu, '/v1');
  if (/\/chat\/completions$/iu.test(url)) return url;
  return `${url}/chat/completions`;
}

const PROMPTS = {
  zh: {
    system: [
      '你是一个谨慎的编辑，负责为网页撰写摘要。',
      '请使用简体中文，用 2–3 句完整、中性的句子概括页面内容，约 80–120 字。',
      '只依据页面内容，不要编造或补充页面中不存在的信息。',
      '只输出摘要正文：不要 Markdown、标题、列表、引号、代码块，也不要添加“摘要：”之类的前缀。',
    ].join('\n'),
    user: (title, body) => `页面语言：简体中文（zh）\n标题：${title}\n\n正文：\n${body}`,
  },
  en: {
    system: [
      'You are a careful editor who writes summaries for web pages.',
      'Write in English, in 2–3 complete, neutral sentences, about 40–60 words.',
      'Use only the page content. Do not invent or add facts that are not on the page.',
      'Output only the summary text: no Markdown, headings, lists, quotes, code fences, or prefixes such as "Summary:".',
    ].join('\n'),
    user: (title, body) => `Page language: English (en)\nTitle: ${title}\n\nContent:\n${body}`,
  },
};

export function buildPromptMessages(lang, title, body) {
  const language = lang === 'zh' ? 'zh' : 'en';
  const cleanTitle = String(title ?? '').replace(/\s+/g, ' ').trim() || '(untitled)';
  const prompt = PROMPTS[language];
  return [
    { role: 'system', content: prompt.system },
    { role: 'user', content: prompt.user(cleanTitle, String(body ?? '')) },
  ];
}

/**
 * Remove common labels, fences, and line breaks from model output so it can be
 * written as a single YAML string. Returns '' when nothing usable remains.
 */
export function normalizeGeneratedSummary(raw) {
  if (typeof raw !== 'string') return '';
  let text = raw.replace(/\r\n?/g, '\n').trim();
  const fenced = /^```[A-Za-z0-9_-]*[ \t]*\n([\s\S]*?)\n?```$/u.exec(text);
  if (fenced) text = fenced[1].trim();
  if (!text) return '';
  text = text.replace(/^(?:摘要|总结|概要|Summary|Abstract|TL;DR)\s*[:：]\s*/iu, '');
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if (
      (first === '"' && last === '"')
      || (first === '“' && last === '”')
      || (first === "'" && last === "'")
    ) {
      text = text.slice(1, -1).trim();
    }
  }
  text = text.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, '');
  text = text.replace(/\*\*([^*\n]+)\*\*/g, '$1');
  return normalizeProseWhitespace(text);
}

function extractApiErrorMessage(data) {
  if (typeof data === 'string') return data;
  if (data && typeof data === 'object') {
    const error = data.error;
    if (typeof error === 'string') return error;
    if (error && typeof error === 'object' && typeof error.message === 'string') {
      return error.message;
    }
    if (typeof data.message === 'string') return data.message;
  }
  return '';
}

function extractCompletionContent(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        return part && typeof part.text === 'string' ? part.text : '';
      })
      .join('');
  }
  return null;
}

function formatHttpFailure(status, responseText) {
  let detail = '';
  try {
    const data = JSON.parse(responseText);
    detail = extractApiErrorMessage(data);
    if (!detail && data && typeof data.error === 'object' && data.error) {
      detail = JSON.stringify(data.error);
    }
  } catch {
    detail = responseText;
  }
  if (typeof detail !== 'string') detail = JSON.stringify(detail);
  detail = detail.replace(/\s+/g, ' ').trim().slice(0, 300);
  return `AI request failed with HTTP ${status || 'unknown status'}${detail ? `: ${detail}` : ''}`;
}

async function fetchWithTimeout(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`AI request timed out after ${timeoutMs}ms`);
    }
    throw new Error(`AI request failed: ${errorMessage(error)}`);
  } finally {
    clearTimeout(timer);
  }
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Call `POST {baseUrl}/chat/completions` and return the raw assistant content.
 * HTTP 429 and 5xx responses are retried up to three times with exponential
 * backoff. Other errors are thrown and never include the API key.
 */
export async function requestChatSummary({
  baseUrl,
  model,
  apiKey,
  lang,
  title,
  body,
  fetchImpl = globalThis.fetch,
  sleep = defaultSleep,
  retryDelayMs = RETRY_BASE_DELAY_MS,
  timeoutMs = REQUEST_TIMEOUT_MS,
  maxRetries = MAX_RETRIES,
  warn = () => {},
}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('global fetch is not available; Node 18 or newer is required');
  }
  if (!apiKey) throw new Error('AI_API_KEY is required for real mode');

  const endpoint = chatCompletionsUrl(baseUrl);
  const messages = buildPromptMessages(lang, title, body);
  const payload = JSON.stringify({ model, messages, temperature: TEMPERATURE, stream: false });

  for (let attempt = 0; ; attempt += 1) {
    const response = await fetchWithTimeout(
      fetchImpl,
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: payload,
      },
      timeoutMs,
    );
    const status = typeof response.status === 'number' ? response.status : 0;
    const responseText = await response.text();
    const ok = typeof response.ok === 'boolean' ? response.ok : status >= 200 && status < 300;

    if (ok) {
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error('AI endpoint returned a response that is not valid JSON');
      }
      const content = extractCompletionContent(data);
      if (typeof content !== 'string' || content.trim() === '') {
        const detail = extractApiErrorMessage(data);
        throw new Error(`AI response did not include summary text${detail ? `: ${detail}` : ''}`);
      }
      return content;
    }

    const failure = formatHttpFailure(status, responseText);
    const retryable = status === 429 || status >= 500;
    if (!retryable || attempt >= maxRetries) throw new Error(failure);
    const delay = retryDelayMs * 2 ** attempt;
    warn(`${failure}; retrying in ${delay}ms (retry ${attempt + 1}/${maxRetries})`);
    await sleep(delay);
  }
}

/* ------------------------------------------------------------------ */
/* CLI                                                                 */
/* ------------------------------------------------------------------ */

function formatStats(stats, processedCount, processedLabel) {
  const parts = [
    `${stats.scanned} scanned`,
    `${processedCount} ${processedLabel}`,
    `${stats.skipped} skipped`,
    `${stats.failed} failed`,
  ];
  if (stats.filtered > 0) parts.push(`${stats.filtered} filtered`);
  return parts.join(', ');
}

async function executeAiSummary(args, context) {
  const { cwd, env, writeOut, writeErr, warn, now, options } = context;

  const baseUrl = pickConfig(args.baseUrl, env.AI_BASE_URL, DEFAULT_BASE_URL, '--base-url');
  const model = pickConfig(args.model, env.AI_MODEL, DEFAULT_MODEL, '--model');
  const apiKey = typeof env.AI_API_KEY === 'string' ? env.AI_API_KEY.trim() : '';
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const sleep = options.sleep ?? defaultSleep;
  const retryDelayMs = options.retryDelayMs ?? RETRY_BASE_DELAY_MS;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? MAX_RETRIES;

  const contentDir = path.resolve(cwd, args.contentDir);
  let contentStat;
  try {
    contentStat = await stat(contentDir);
  } catch {
    throw new UsageError(`content directory not found: ${contentDir}`);
  }
  if (!contentStat.isDirectory()) {
    throw new UsageError(`content path is not a directory: ${contentDir}`);
  }

  const files = [];
  const seen = new Set();
  for (const section of args.sections) {
    const sectionDir = resolveSectionDir(contentDir, section);
    let sectionStat;
    try {
      sectionStat = await stat(sectionDir);
    } catch {
      warn(`section "${section}" was not found under ${contentDir}; skipping`);
      continue;
    }
    if (!sectionStat.isDirectory()) {
      warn(`section "${section}" is not a directory; skipping`);
      continue;
    }
    for (const file of await collectMarkdownFiles(sectionDir)) {
      const key = process.platform === 'win32' ? file.toLowerCase() : file;
      if (seen.has(key)) continue;
      seen.add(key);
      files.push(file);
    }
  }

  files.sort((a, b) => {
    const relativeA = toPosix(path.relative(contentDir, a));
    const relativeB = toPosix(path.relative(contentDir, b));
    return relativeA < relativeB ? -1 : relativeA > relativeB ? 1 : 0;
  });

  const stats = { scanned: 0, filtered: 0, skipped: 0, failed: 0, updated: 0 };
  const pending = [];

  for (const file of files) {
    const rel = toPosix(path.relative(contentDir, file));
    const lang = detectLanguage(file);
    if (args.lang && lang !== args.lang) {
      stats.filtered += 1;
      continue;
    }
    stats.scanned += 1;

    if (BRANCH_BUNDLE_RE.test(path.basename(file))) {
      stats.skipped += 1;
      writeOut(`[skip] ${rel} (branch bundle _index file is not a page)`);
      continue;
    }

    let source;
    try {
      source = await readFile(file, 'utf8');
    } catch (error) {
      stats.failed += 1;
      writeErr(`[error] ${rel}: cannot read file: ${errorMessage(error)}`);
      continue;
    }

    let analysis;
    try {
      analysis = analyzeSource(source, { force: args.force });
    } catch (error) {
      stats.failed += 1;
      writeErr(`[error] ${rel}: ${errorMessage(error)}`);
      continue;
    }

    if (analysis.status === 'skip') {
      stats.skipped += 1;
      writeOut(`[skip] ${rel} (${analysis.reason})`);
      continue;
    }

    pending.push({
      file,
      rel,
      lang,
      reason: analysis.reason,
      ...analysis.record,
      title: analysis.record.title || deriveFallbackTitle(file),
    });
  }

  if (args.check) {
    for (const record of pending) {
      writeOut(`[needs-update] ${record.rel} (${record.reason})`);
    }
    writeOut(`Check: ${formatStats(stats, pending.length, 'need updates')}.`);
    if (pending.length === 0 && stats.failed === 0) {
      writeOut('Check passed: all processed pages are up to date.');
      return 0;
    }
    if (pending.length > 0) {
      writeOut(`Check failed: ${pending.length} page(s) need a summary update.`);
    }
    if (stats.failed > 0) {
      writeOut(`Check failed: ${stats.failed} page(s) could not be read or parsed.`);
    }
    return 1;
  }

  if (args.dryRun) {
    for (const record of pending) {
      writeOut(`[would-update] ${record.rel} (${record.reason})`);
    }
    writeOut(`Dry run: ${formatStats(stats, pending.length, 'would be updated')}. No files were written.`);
    return stats.failed > 0 ? 1 : 0;
  }

  if (pending.length > 0) {
    if (!args.mock) {
      if (!apiKey) {
        writeErr('error: AI_API_KEY is required in real mode; set it, or use --mock, --dry-run or --check.');
        writeOut(`Summary: ${formatStats(stats, 0, 'processed')}.`);
        return 2;
      }
      validateBaseUrl(baseUrl);
      if (typeof fetchImpl !== 'function') {
        writeErr('error: global fetch is not available; Node 18 or newer is required.');
        return 2;
      }
    }

    for (const record of pending) {
      try {
        let summary;
        let summaryModel;
        if (args.mock) {
          summary = mockSummarize(record.body, record.lang);
          if (!summary) throw new Error('mock summarizer could not extract any prose');
          summaryModel = 'mock';
        } else {
          const rawSummary = await requestChatSummary({
            baseUrl,
            model,
            apiKey,
            lang: record.lang,
            title: record.title,
            body: record.body,
            fetchImpl,
            sleep,
            retryDelayMs,
            timeoutMs,
            maxRetries,
            warn: (warning) => writeErr(`[warn] ${warning}`),
          });
          summary = normalizeGeneratedSummary(rawSummary);
          if (!summary) throw new Error('model returned an empty summary');
          summaryModel = model;
        }

        const generatedAt = now().toISOString();
        applyGeneratedMetadata(record.doc, {
          summary,
          hash: record.hash,
          model: summaryModel,
          generatedAt,
        });
        const output = serializeContentFile(
          record.doc,
          record.body,
          record.newline,
          record.closingDelimiter,
        );
        await writeFile(record.file, output, 'utf8');
        stats.updated += 1;
        writeOut(`[update] ${record.rel} (${record.reason})`);
      } catch (error) {
        stats.failed += 1;
        writeErr(`[error] ${record.rel}: ${errorMessage(error)}`);
      }
    }
  }

  writeOut(`Summary: ${formatStats(stats, stats.updated, 'processed')}.`);
  return stats.failed > 0 ? 1 : 0;
}

export async function runCli(argv = process.argv.slice(2), options = {}) {
  const cwd = options.cwd ?? process.cwd();
  const env = options.env ?? process.env;
  const stdout = options.stdout ?? process.stdout;
  const stderr = options.stderr ?? process.stderr;
  const now = options.now ?? (() => new Date());
  const writeOut = (line = '') => {
    stdout.write(`${line}\n`);
  };
  const writeErr = (line = '') => {
    stderr.write(`${line}\n`);
  };
  const warn = (message) => writeErr(`[warn] ${message}`);

  let args;
  try {
    args = parseCliArguments(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      writeErr(`error: ${error.message}`);
      writeErr('Run with --help for usage.');
      return 2;
    }
    throw error;
  }

  if (args.help) {
    writeOut(HELP_TEXT);
    return 0;
  }
  if (args.version) {
    writeOut(`maxos-ai-summary ${VERSION}`);
    return 0;
  }

  try {
    return await executeAiSummary(args, {
      cwd,
      env,
      writeOut,
      writeErr,
      warn,
      now,
      options,
    });
  } catch (error) {
    if (error instanceof UsageError) {
      writeErr(`error: ${error.message}`);
      writeErr('Run with --help for usage.');
      return 2;
    }
    writeErr(`error: ${errorMessage(error)}`);
    return 1;
  }
}

function isMainModule() {
  if (!process.argv[1]) return false;
  try {
    const entry = path.resolve(process.argv[1]);
    const self = fileURLToPath(import.meta.url);
    if (entry === self) return true;
    const normalize = (value) => (process.platform === 'win32' ? value.toLowerCase() : value);
    return normalize(realpathSync(entry)) === normalize(realpathSync(self));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isMainModule()) {
  try {
    process.exitCode = await runCli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`error: ${errorMessage(error)}\n`);
    process.exitCode = 1;
  }
}
