import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseDocument, isScalar } from 'yaml';
import {
  chatCompletionsUrl,
  computeBodyHash,
  detectLanguage,
  markdownToPlainText,
  mockSummarize,
  parseCliArguments,
  parseContentFile,
  runCli,
} from './ai-summary.mjs';

const EN_SENTENCES = [
  'maxos is a Hugo theme for people who write, and it keeps every page small and calm by shipping its own assets.',
  'It never adds third-party requests, computes reading time locally, and can generate summaries before the build.',
  'This third sentence should stay out of the deterministic mock summary.',
];
const EN_BODY = EN_SENTENCES.join(' ');
const EN_SUMMARY = `${EN_SENTENCES[0]} ${EN_SENTENCES[1]}`;

const ZH_SENTENCES = [
  '这是一篇用于验证摘要生成工具的文章。',
  '它说明页面正文如何被清理、内容哈希如何计算，以及摘要与生成元数据如何写回 front matter 文件。',
  '第三句不会出现在确定性的 mock 摘要里。',
];
const ZH_BODY = ZH_SENTENCES.join('');
const ZH_SUMMARY = `${ZH_SENTENCES[0]}${ZH_SENTENCES[1]}`;

function enPage({ title = 'Sample Post', extra = '', body = EN_BODY } = {}) {
  return `---\ntitle: "${title}"\ntags: ["Test"]\n${extra}---\n\n${body}\n`;
}

function zhPage({ title = '中文样本', body = ZH_BODY } = {}) {
  return `---\ntitle: "${title}"\ntags: ["测试"]\n---\n\n${body}\n`;
}

async function withSite(files, fn) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'maxos-ai-summary-'));
  try {
    for (const [relativePath, content] of Object.entries(files)) {
      const fullPath = path.join(root, relativePath);
      await mkdir(path.dirname(fullPath), { recursive: true });
      await writeFile(fullPath, content, 'utf8');
    }
    return await fn(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function capture() {
  let value = '';
  return {
    stream: {
      write(chunk) {
        value += String(chunk);
        return true;
      },
    },
    get text() {
      return value;
    },
  };
}

/**
 * Run the CLI against a temporary site. The default fetch throws, so any
 * accidental network call fails the command (and the test).
 */
async function runCliIn(root, argv = [], { env = {}, fetch = null, ...rest } = {}) {
  const stdout = capture();
  const stderr = capture();
  const fetchCalls = [];
  const fetchImpl = async (...args) => {
    fetchCalls.push(args);
    if (fetch) return fetch(...args);
    throw new Error('unexpected network request in tests');
  };
  const code = await runCli(['--content-dir', 'content', ...argv], {
    cwd: root,
    env,
    stdout: stdout.stream,
    stderr: stderr.stream,
    fetch: fetchImpl,
    ...rest,
  });
  return { code, stdout: stdout.text, stderr: stderr.text, fetchCalls };
}

function readPage(text) {
  const parsed = parseContentFile(text);
  assert.equal(parsed.status, 'ok');
  const doc = parseDocument(parsed.frontMatter);
  assert.equal(doc.errors.length, 0, doc.errors.map((error) => error.message).join('; '));
  return { data: doc.toJS(), doc, parsed };
}

test('mock mode writes summary, ai.hash, ai.model and ai.generatedAt without network', async () => {
  await withSite({ 'content/posts/sample.md': enPage() }, async (root) => {
    const file = path.join(root, 'content/posts/sample.md');
    const before = await readFile(file, 'utf8');
    const beforeBody = parseContentFile(before).body;

    const result = await runCliIn(root, ['--mock']);

    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.fetchCalls.length, 0);
    assert.match(result.stdout, /\[update\] posts\/sample\.md \(missing summary\)/);
    assert.match(result.stdout, /Summary: 1 scanned, 1 processed, 0 skipped, 0 failed\./);

    const after = await readFile(file, 'utf8');
    const { data } = readPage(after);
    assert.equal(data.title, 'Sample Post');
    assert.deepEqual(data.tags, ['Test']);
    assert.equal(data.summary, EN_SUMMARY);
    assert.equal(data.ai.hash, computeBodyHash(beforeBody));
    assert.equal(data.ai.model, 'mock');
    assert.deepEqual(Object.keys(data.ai), ['hash', 'model', 'generatedAt']);
    assert.match(data.ai.generatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.ok(!Number.isNaN(Date.parse(data.ai.generatedAt)));
    assert.equal(data.readingMinutes, undefined);
    assert.match(after, /^summary: "/m);
    assert.equal(parseContentFile(after).body, beforeBody);
  });
});

test('a manual summary without ai.hash is skipped; --force replaces it', async () => {
  const manualSummary = 'An author-written summary that must not be overwritten by default.';
  const page = enPage({ extra: `summary: "${manualSummary}"\n` });
  await withSite({ 'content/posts/manual.md': page }, async (root) => {
    const file = path.join(root, 'content/posts/manual.md');

    const skipped = await runCliIn(root, ['--mock']);
    assert.equal(skipped.code, 0, skipped.stderr);
    assert.match(skipped.stdout, /\[skip\] posts\/manual\.md \(manual summary without ai\.hash/);
    assert.equal(await readFile(file, 'utf8'), page);

    const checked = await runCliIn(root, ['--check']);
    assert.equal(checked.code, 0, checked.stderr);
    assert.match(checked.stdout, /Check passed/);

    const forced = await runCliIn(root, ['--mock', '--force']);
    assert.equal(forced.code, 0, forced.stderr);
    assert.match(forced.stdout, /\[update\] posts\/manual\.md \(forced\)/);
    const { data } = readPage(await readFile(file, 'utf8'));
    assert.equal(data.summary, EN_SUMMARY);
    assert.notEqual(data.summary, manualSummary);
    assert.equal(data.ai.model, 'mock');
    assert.equal(typeof data.ai.hash, 'string');
  });
});

test('unchanged content is skipped; a content change invalidates the hash and regenerates', async () => {
  await withSite({ 'content/posts/sample.md': enPage() }, async (root) => {
    const file = path.join(root, 'content/posts/sample.md');

    const first = await runCliIn(root, ['--mock'], {
      now: () => new Date('2026-01-01T00:00:00.000Z'),
    });
    assert.equal(first.code, 0, first.stderr);
    const afterFirst = await readFile(file, 'utf8');
    const firstPage = readPage(afterFirst);
    assert.equal(firstPage.data.ai.generatedAt, '2026-01-01T00:00:00.000Z');

    const second = await runCliIn(root, ['--mock'], {
      now: () => new Date('2026-02-01T00:00:00.000Z'),
    });
    assert.equal(second.code, 0, second.stderr);
    assert.match(second.stdout, /\[skip\] posts\/sample\.md \(summary up to date\)/);
    assert.equal(await readFile(file, 'utf8'), afterFirst);

    const newSentences = [
      'A revised opening sentence that changes the content hash immediately.',
      'It replaces the old introduction and should produce a fresh deterministic summary while keeping the same structure.',
    ];
    const newBody = `${newSentences.join(' ')} ${EN_SENTENCES[2]}`;
    const firstParsed = parseContentFile(afterFirst);
    const frontMatterPrefix = afterFirst.slice(0, afterFirst.length - firstParsed.body.length);
    const editedSource = `${frontMatterPrefix}\n${newBody}\n`;
    await writeFile(file, editedSource, 'utf8');
    const editedBody = parseContentFile(editedSource).body;

    const checked = await runCliIn(root, ['--check']);
    assert.equal(checked.code, 1, checked.stderr);
    assert.match(
      checked.stdout,
      /\[needs-update\] posts\/sample\.md \(content changed since the last generation \(hash mismatch\)\)/,
    );
    assert.equal(await readFile(file, 'utf8'), editedSource);

    const regenerated = await runCliIn(root, ['--mock'], {
      now: () => new Date('2026-03-01T00:00:00.000Z'),
    });
    assert.equal(regenerated.code, 0, regenerated.stderr);
    const { data } = readPage(await readFile(file, 'utf8'));
    assert.equal(data.summary, newSentences.join(' '));
    assert.equal(data.ai.hash, computeBodyHash(editedBody));
    assert.notEqual(data.ai.hash, firstPage.data.ai.hash);
    assert.equal(data.ai.generatedAt, '2026-03-01T00:00:00.000Z');
  });
});

test('front matter comments, key order, and unknown fields survive regeneration', async () => {
  const source = `---
# top comment
title: "Keep me" # title comment
description: "One line."
custom:
  nested: value
tags: ["A", "B"]
ai:
  promptVersion: "1"
  hash: "old-hash" # hash comment
summary: "Old generated summary." # summary comment
---
${EN_BODY}
`;
  await withSite({ 'content/posts/keep.md': source }, async (root) => {
    const file = path.join(root, 'content/posts/keep.md');
    const result = await runCliIn(root, ['--mock']);
    assert.equal(result.code, 0, result.stderr);

    const after = await readFile(file, 'utf8');
    const { data, doc } = readPage(after);
    assert.equal(data.title, 'Keep me');
    assert.equal(data.description, 'One line.');
    assert.deepEqual(data.custom, { nested: 'value' });
    assert.deepEqual(data.tags, ['A', 'B']);
    assert.equal(data.ai.promptVersion, '1');
    assert.equal(data.ai.model, 'mock');
    assert.equal(data.ai.hash, computeBodyHash(parseContentFile(source).body));
    assert.equal(data.summary, EN_SUMMARY);
    assert.equal(data.readingMinutes, undefined);

    assert.match(after, /# top comment/);
    assert.match(after, /# title comment/);
    assert.match(after, /# hash comment/);
    assert.match(after, /# summary comment/);

    const keys = doc.contents.items.map((pair) => (isScalar(pair.key) ? pair.key.value : pair.key));
    assert.deepEqual(keys, ['title', 'description', 'custom', 'tags', 'ai', 'summary']);
    assert.deepEqual(Object.keys(data.ai), ['promptVersion', 'hash', 'model', 'generatedAt']);
  });
});

test('--dry-run lists pages without writing, and real mode requires AI_API_KEY', async () => {
  const page = enPage();
  await withSite({ 'content/posts/draft.md': page }, async (root) => {
    const file = path.join(root, 'content/posts/draft.md');

    const dry = await runCliIn(root, ['--dry-run']);
    assert.equal(dry.code, 0, dry.stderr);
    assert.match(dry.stdout, /\[would-update\] posts\/draft\.md \(missing summary\)/);
    assert.match(dry.stdout, /No files were written/);
    assert.equal(await readFile(file, 'utf8'), page);
    assert.equal(dry.fetchCalls.length, 0);

    const dryMock = await runCliIn(root, ['--mock', '--dry-run']);
    assert.equal(dryMock.code, 0, dryMock.stderr);
    assert.equal(await readFile(file, 'utf8'), page);

    const missingKey = await runCliIn(root, []);
    assert.equal(missingKey.code, 2, missingKey.stderr);
    assert.match(missingKey.stderr, /AI_API_KEY is required/);
    assert.equal(await readFile(file, 'utf8'), page);
    assert.equal(missingKey.fetchCalls.length, 0);
  });
});

test('--check exits non-zero for stale pages without needing an API key, and zero once current', async () => {
  await withSite({ 'content/posts/draft.md': enPage() }, async (root) => {
    const file = path.join(root, 'content/posts/draft.md');
    const initial = await readFile(file, 'utf8');

    const stale = await runCliIn(root, ['--check']);
    assert.equal(stale.code, 1, stale.stderr);
    assert.match(stale.stdout, /\[needs-update\] posts\/draft\.md \(missing summary\)/);
    assert.match(stale.stdout, /Check failed: 1 page\(s\) need a summary update\./);
    assert.equal(stale.fetchCalls.length, 0);
    assert.equal(await readFile(file, 'utf8'), initial);

    const generate = await runCliIn(root, ['--mock']);
    assert.equal(generate.code, 0, generate.stderr);

    const current = await runCliIn(root, ['--check']);
    assert.equal(current.code, 0, current.stderr);
    assert.match(current.stdout, /Check passed/);

    const forcedCheck = await runCliIn(root, ['--check', '--force']);
    assert.equal(forcedCheck.code, 1, forcedCheck.stderr);
    assert.match(forcedCheck.stdout, /\[needs-update\] posts\/draft\.md \(forced\)/);
  });
});

test('branch bundles, missing front matter, other formats, and empty pages are skipped with reasons', async () => {
  const files = {
    'content/posts/_index.md': '---\ntitle: Posts\n---\n\nSection intro.\n',
    'content/posts/plain.md': 'Body without any front matter.\n',
    'content/posts/toml.md': '+++\ntitle = "TOML"\n+++\n\nTOML body.\n',
    'content/posts/empty.md': '---\ntitle: "Empty"\n---\n\n',
    'content/posts/code-only.md': '---\ntitle: "Code only"\n---\n\n```js\nconsole.log(1);\n```\n',
    'content/posts/ok.md': enPage({ title: 'OK' }),
  };
  await withSite(files, async (root) => {
    const result = await runCliIn(root, ['--mock']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /\[skip\] posts\/_index\.md \(branch bundle _index file is not a page\)/);
    assert.match(result.stdout, /\[skip\] posts\/plain\.md \(no YAML front matter found\)/);
    assert.match(result.stdout, /\[skip\] posts\/toml\.md \(TOML front matter is not supported/);
    assert.match(result.stdout, /\[skip\] posts\/empty\.md \(empty body\)/);
    assert.match(
      result.stdout,
      /\[skip\] posts\/code-only\.md \(no prose after removing Markdown and code\)/,
    );
    assert.match(result.stdout, /Summary: 6 scanned, 1 processed, 5 skipped, 0 failed\./);

    const ok = readPage(await readFile(path.join(root, 'content/posts/ok.md'), 'utf8'));
    assert.equal(ok.data.ai.model, 'mock');
    assert.equal(ok.data.summary, EN_SUMMARY);
    for (const untouched of ['plain.md', 'toml.md']) {
      assert.equal(
        await readFile(path.join(root, 'content/posts', untouched), 'utf8'),
        files[`content/posts/${untouched}`],
      );
    }
  });
});

test('page bundles are scanned and --lang limits processing to matching pages', async () => {
  const files = {
    'content/posts/hello.zh.md': zhPage({ title: '中文' }),
    'content/posts/hello.en.md': enPage({ title: 'English' }),
    'content/posts/default.md': enPage({ title: 'Default' }),
    'content/posts/bundle/index.zh.md': zhPage({ title: '中文 Bundle' }),
    'content/posts/bundle/index.en.md': enPage({ title: 'English Bundle' }),
  };
  await withSite(files, async (root) => {
    const result = await runCliIn(root, ['--mock', '--lang', 'zh']);
    assert.equal(result.code, 0, result.stderr);

    const zh = readPage(await readFile(path.join(root, 'content/posts/hello.zh.md'), 'utf8'));
    const bundleZh = readPage(
      await readFile(path.join(root, 'content/posts/bundle/index.zh.md'), 'utf8'),
    );
    assert.equal(zh.data.summary, ZH_SUMMARY);
    assert.equal(bundleZh.data.summary, ZH_SUMMARY);
    assert.equal(zh.data.ai.model, 'mock');
    assert.match(result.stdout, /2 processed/);
    assert.match(result.stdout, /3 filtered/);

    for (const untouched of ['hello.en.md', 'default.md', 'bundle/index.en.md']) {
      assert.equal(
        await readFile(path.join(root, 'content/posts', untouched), 'utf8'),
        files[`content/posts/${untouched}`],
      );
    }
  });
});

test('--section accepts comma-separated and repeated names, and warns about missing sections', async () => {
  const files = {
    'content/posts/a.md': enPage({ title: 'Post A' }),
    'content/notes/b.md': enPage({ title: 'Note B' }),
    'content/other/c.md': enPage({ title: 'Other C' }),
  };
  await withSite(files, async (root) => {
    const comma = await runCliIn(root, ['--mock', '--section', 'posts,notes']);
    assert.equal(comma.code, 0, comma.stderr);
    assert.match(comma.stdout, /\[update\] posts\/a\.md/);
    assert.match(comma.stdout, /\[update\] notes\/b\.md/);
    assert.match(comma.stdout, /2 processed/);
    assert.equal(
      await readFile(path.join(root, 'content/other/c.md'), 'utf8'),
      files['content/other/c.md'],
    );

    const missing = await runCliIn(root, ['--mock', '--section', 'does-not-exist']);
    assert.equal(missing.code, 0, missing.stderr);
    assert.match(missing.stderr, /section "does-not-exist" was not found/);
  });

  await withSite(
    {
      'content/posts/a.md': files['content/posts/a.md'],
      'content/notes/b.md': files['content/notes/b.md'],
    },
    async (root) => {
      const repeated = await runCliIn(root, ['--mock', '--section', 'posts', '--section', 'notes']);
      assert.equal(repeated.code, 0, repeated.stderr);
      assert.match(repeated.stdout, /2 processed/);
    },
  );
});

test('writes UTF-8 without BOM and preserves CRLF line endings', async () => {
  const body = '\r\nBody sentence one. Body sentence two.\r\n';
  const source = `\uFEFF---\r\ntitle: "CRLF"\r\n---\r\n${body}`;
  await withSite({ 'content/posts/crlf.md': source }, async (root) => {
    const file = path.join(root, 'content/posts/crlf.md');
    const result = await runCliIn(root, ['--mock']);
    assert.equal(result.code, 0, result.stderr);

    const after = await readFile(file, 'utf8');
    assert.ok(!after.startsWith('\uFEFF'));
    assert.ok(after.startsWith('---\r\n'));
    const withoutCrlf = after.replace(/\r\n/g, '');
    assert.ok(!withoutCrlf.includes('\n'));
    assert.ok(!withoutCrlf.includes('\r'));

    const { data, parsed } = readPage(after);
    assert.equal(data.title, 'CRLF');
    assert.equal(data.summary, 'Body sentence one. Body sentence two.');
    assert.equal(data.ai.hash, computeBodyHash(body));
    assert.equal(parsed.body, body);
    assert.equal(parsed.newline, '\r\n');
  });
});

test('mock summarizer cleans Markdown, is deterministic, and respects language budgets', () => {
  assert.equal(mockSummarize(EN_BODY, 'en'), EN_SUMMARY);
  assert.equal(mockSummarize(EN_BODY, 'en'), mockSummarize(EN_BODY, 'en'));
  assert.equal(mockSummarize(ZH_BODY, 'zh'), ZH_SUMMARY);
  assert.ok(!mockSummarize(EN_BODY, 'en').includes(EN_SENTENCES[2]));
  assert.ok(!mockSummarize(ZH_BODY, 'zh').includes(ZH_SENTENCES[2]));

  const enWords = EN_SUMMARY.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || [];
  assert.ok(enWords.length >= 35 && enWords.length <= 55, `en words: ${enWords.length}`);
  const zhChars = Array.from(ZH_SUMMARY.replace(/\s+/gu, '')).length;
  assert.ok(zhChars >= 60 && zhChars <= 120, `zh chars: ${zhChars}`);

  assert.equal(mockSummarize('', 'en'), '');
  assert.equal(mockSummarize('```\nonly code\n```', 'en'), '');
  assert.equal(
    mockSummarize('Only one short sentence without a period', 'en'),
    'Only one short sentence without a period',
  );

  const cleaned = markdownToPlainText([
    '# A heading',
    '',
    'First sentence with [a link](https://example.com) and ![an image](pic.png).',
    '',
    '```js',
    'console.log("code");',
    '```',
    '',
    '- list item with **bold** text',
    '',
    '| Theme | Ground |',
    '| --- | --- |',
    '| light | brown |',
  ].join('\n'));
  assert.ok(!cleaned.includes('A heading'));
  assert.ok(!cleaned.includes('console.log'));
  assert.ok(!cleaned.includes('pic.png'));
  assert.ok(!cleaned.includes('example.com'));
  assert.ok(cleaned.includes('First sentence with a link'));
  assert.ok(cleaned.includes('list item with bold text'));
  assert.ok(cleaned.includes('Theme Ground light brown'));

  const longZh = `${'这是一句很长的话，'.repeat(30)}。`;
  const truncatedZh = mockSummarize(longZh, 'zh');
  assert.ok(truncatedZh.endsWith('…'));
  assert.ok(Array.from(truncatedZh.replace(/\s+/gu, '')).length <= 120);

  const longEn = `${Array.from({ length: 80 }, (_, index) => `word${index + 1}`).join(' ')}.`;
  const truncatedEn = mockSummarize(longEn, 'en');
  assert.ok(truncatedEn.endsWith('…'));
  assert.ok((truncatedEn.match(/[\p{L}\p{N}]+/gu) || []).length <= 55);

  assert.equal(computeBodyHash('a\r\nb'), computeBodyHash('a\nb'));
  assert.equal(detectLanguage('post.zh.md'), 'zh');
  assert.equal(detectLanguage('post.en.md'), 'en');
  assert.equal(detectLanguage('post.md'), 'en');
  assert.equal(detectLanguage('bundle/index.zh.md'), 'zh');
});

test('chatCompletionsUrl normalizes trailing slashes and never duplicates /v1', () => {
  assert.equal(
    chatCompletionsUrl('https://api.deepseek.com/v1'),
    'https://api.deepseek.com/v1/chat/completions',
  );
  assert.equal(
    chatCompletionsUrl('https://api.deepseek.com/v1/'),
    'https://api.deepseek.com/v1/chat/completions',
  );
  assert.equal(
    chatCompletionsUrl('https://api.deepseek.com/v1/v1/'),
    'https://api.deepseek.com/v1/chat/completions',
  );
  assert.equal(
    chatCompletionsUrl('https://api.openai.com/v1'),
    'https://api.openai.com/v1/chat/completions',
  );
  assert.equal(
    chatCompletionsUrl('https://api.deepseek.com/v1/chat/completions'),
    'https://api.deepseek.com/v1/chat/completions',
  );
  assert.throws(() => chatCompletionsUrl('   '));
});

test('real mode calls the OpenAI-compatible endpoint with the required prompts and writes model metadata', async () => {
  await withSite({ 'content/posts/real.md': enPage() }, async (root) => {
    const file = path.join(root, 'content/posts/real.md');
    const responseBody = JSON.stringify({
      choices: [{ message: { content: 'A concise real summary. It has two sentences.' } }],
    });

    const result = await runCliIn(
      root,
      ['--model', 'cli-model', '--base-url', 'https://api.example.com/v1/'],
      {
        env: {
          AI_API_KEY: 'sk-test-secret',
          AI_BASE_URL: 'https://env.example.com/v1',
          AI_MODEL: 'env-model',
        },
        fetch: async () => new Response(responseBody, {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      },
    );

    assert.equal(result.code, 0, result.stderr);
    assert.equal(result.fetchCalls.length, 1);
    const [url, init] = result.fetchCalls[0];
    assert.equal(url, 'https://api.example.com/v1/chat/completions');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer sk-test-secret');

    const payload = JSON.parse(init.body);
    assert.equal(payload.model, 'cli-model');
    assert.equal(payload.stream, false);
    assert.ok(payload.temperature > 0 && payload.temperature <= 0.3);
    assert.equal(payload.messages.length, 2);
    assert.equal(payload.messages[0].role, 'system');
    assert.equal(payload.messages[1].role, 'user');
    assert.match(payload.messages[0].content, /2–3/);
    assert.match(payload.messages[0].content, /40–60 words/);
    assert.match(payload.messages[0].content, /Do not invent/);
    assert.match(payload.messages[1].content, /Page language: English/);
    assert.match(payload.messages[1].content, /Title: Sample Post/);
    assert.ok(payload.messages[1].content.includes(EN_SENTENCES[0]));

    assert.ok(!result.stdout.includes('sk-test-secret'));
    assert.ok(!result.stderr.includes('sk-test-secret'));

    const { data } = readPage(await readFile(file, 'utf8'));
    assert.equal(data.summary, 'A concise real summary. It has two sentences.');
    assert.equal(data.ai.model, 'cli-model');
    assert.equal(data.ai.hash, computeBodyHash(parseContentFile(enPage()).body));
  });
});

test('real mode retries 429 and 5xx responses with exponential backoff', async () => {
  await withSite({ 'content/posts/retry.md': enPage() }, async (root) => {
    const file = path.join(root, 'content/posts/retry.md');
    const sleeps = [];
    let calls = 0;

    const result = await runCliIn(root, [], {
      env: { AI_API_KEY: 'sk-test-secret' },
      fetch: async () => {
        calls += 1;
        if (calls === 1) {
          return new Response(JSON.stringify({ error: { message: 'rate limited' } }), { status: 429 });
        }
        if (calls === 2) return new Response('upstream down', { status: 503 });
        return new Response(
          JSON.stringify({ choices: [{ message: { content: 'Recovered summary.' } }] }),
          { status: 200 },
        );
      },
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      retryDelayMs: 10,
    });

    assert.equal(result.code, 0, result.stderr);
    assert.equal(calls, 3);
    assert.deepEqual(sleeps, [10, 20]);
    assert.match(result.stderr, /HTTP 429/);
    assert.match(result.stderr, /HTTP 503/);
    assert.ok(!result.stderr.includes('sk-test-secret'));

    const { data } = readPage(await readFile(file, 'utf8'));
    assert.equal(data.summary, 'Recovered summary.');
    assert.equal(data.ai.model, 'deepseek-chat');
  });
});

test('real mode surfaces final failures and leaves files untouched', async () => {
  const page = enPage();
  await withSite({ 'content/posts/fail.md': page }, async (root) => {
    const file = path.join(root, 'content/posts/fail.md');
    const sleeps = [];
    let calls = 0;

    const result = await runCliIn(root, [], {
      env: { AI_API_KEY: 'sk-test-secret' },
      fetch: async () => {
        calls += 1;
        return new Response(JSON.stringify({ error: { message: 'server error' } }), { status: 500 });
      },
      sleep: async (ms) => {
        sleeps.push(ms);
      },
      retryDelayMs: 10,
    });

    assert.equal(result.code, 1);
    assert.equal(calls, 4);
    assert.deepEqual(sleeps, [10, 20, 40]);
    assert.match(
      result.stderr,
      /\[error\] posts\/fail\.md: AI request failed with HTTP 500: server error/,
    );
    assert.match(result.stdout, /Summary: 1 scanned, 0 processed, 0 skipped, 1 failed\./);
    assert.equal(await readFile(file, 'utf8'), page);
  });
});

test('--help, --version, bad arguments, and missing content directories behave as documented', async () => {
  await withSite({}, async (root) => {
    const help = await runCliIn(root, ['--help']);
    assert.equal(help.code, 0, help.stderr);
    assert.match(help.stdout, /--content-dir <dir>/);
    assert.match(help.stdout, /AI_API_KEY/);

    const version = await runCliIn(root, ['--version']);
    assert.equal(version.code, 0, version.stderr);
    assert.match(version.stdout, /^maxos-ai-summary \d+\.\d+\.\d+/);

    const bad = await runCliIn(root, ['--nope']);
    assert.equal(bad.code, 2);
    assert.match(bad.stderr, /Unknown option|unknown option/i);

    const invalidLang = await runCliIn(root, ['--lang', 'fr']);
    assert.equal(invalidLang.code, 2);
    assert.match(invalidLang.stderr, /--lang must be "zh" or "en"/);

    assert.equal(parseCliArguments(['--', '--mock', '--lang', 'zh']).mock, true);
    assert.equal(parseCliArguments(['--', '--mock', '--lang', 'zh']).lang, 'zh');

    const missingDir = await runCliIn(root, ['--mock']);
    assert.equal(missingDir.code, 2);
    assert.match(missingDir.stderr, /content directory not found/);

    assert.equal(help.fetchCalls.length, 0);
    assert.equal(version.fetchCalls.length, 0);
  });
});
