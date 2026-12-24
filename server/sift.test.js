import test from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl, normalizeCheckInput, runSiftCheck } from './sift.js';

test('accepts a public HTTP URL and normalizes it', () => {
  const input = normalizeCheckInput({ url: 'https://example.com/ein-beitrag' });
  assert.equal(input.url, 'https://example.com/ein-beitrag');
  assert.equal(input.platform, 'auto');
});

test('extracts a URL from a shared text payload', () => {
  const input = normalizeCheckInput({ text: 'Schau dir diesen Beitrag an: https://example.com/post.' });
  assert.equal(input.url, 'https://example.com/post');
  assert.match(input.text, /Schau dir/);
});

test('rejects missing input and private destinations', () => {
  assert.throws(() => normalizeCheckInput({}), /Füge einen Link/);
  assert.throws(() => normalizeCheckInput({ url: 'http://127.0.0.1/admin' }), /nicht zulässig/);
  assert.equal(isSafeUrl('https://example.com'), true);
  assert.equal(isSafeUrl('file:///etc/passwd'), false);
  assert.equal(isSafeUrl('http://[::1]/'), false);
  assert.equal(isSafeUrl('http://localhost./'), false);
});

test('an unsupported positive AI verdict is downgraded', async () => {
  const originalFetch = globalThis.fetch;
  const previous = {
    search: process.env.SEARCH_ENABLED,
    key: process.env.AI_API_KEY,
    base: process.env.AI_BASE_URL,
    model: process.env.AI_MODEL,
  };
  process.env.SEARCH_ENABLED = 'false';
  process.env.AI_API_KEY = 'test-key';
  process.env.AI_BASE_URL = 'https://ai.example.test';
  process.env.AI_MODEL = 'test-model';
  globalThis.fetch = async () => new Response(JSON.stringify({
    choices: [{ message: { content: JSON.stringify({ verdict: 'supported', confidence: 0.95, summary: 'Ohne Beleg', evidence: [] }) } }],
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  try {
    const report = await runSiftCheck({ text: 'Eine Behauptung ohne Quelle' });
    assert.equal(report.verdict, 'unclear');
    assert.equal(report.aiUsed, true);
    assert.ok(report.confidence <= 0.2);
    assert.match(report.caveats.join(' '), /zurückgestuft/);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({ SEARCH_ENABLED: previous.search, AI_API_KEY: previous.key, AI_BASE_URL: previous.base, AI_MODEL: previous.model })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('fallback is explicitly uncertain and does not invent a verdict', async () => {
  const previousSearchSetting = process.env.SEARCH_ENABLED;
  process.env.SEARCH_ENABLED = 'false';
  try {
    const report = await runSiftCheck({ text: 'Eine zu prüfende Behauptung' });
    assert.equal(report.verdict, 'unclear');
    assert.equal(report.confidence, 0);
    assert.equal(report.aiUsed, false);
    assert.equal(report.moves.length, 4);
    assert.match(report.summary, /belastbare Wahrheitseinschätzung/);
  } finally {
    if (previousSearchSetting === undefined) delete process.env.SEARCH_ENABLED;
    else process.env.SEARCH_ENABLED = previousSearchSetting;
  }
});

test('canonical context is fetched and source research is prepared', async () => {
  const originalFetch = globalThis.fetch;
  const previousSearchSetting = process.env.SEARCH_ENABLED;
  const previousKey = process.env.AI_API_KEY;
  process.env.SEARCH_ENABLED = 'false';
  delete process.env.AI_API_KEY;
  globalThis.fetch = async (value) => {
    const url = String(value);
    const html = url.endsWith('/original')
      ? '<html><head><title>Originalquelle</title></head><body>Originaltext</body></html>'
      : '<html><head><title>Geteilter Beitrag</title><link rel="canonical" href="/original"></head><body>Kurzversion</body></html>';
    return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html' } });
  };
  try {
    const report = await runSiftCheck({ url: 'https://example.com/post' });
    assert.equal(report.page.fetched, true);
    assert.equal(report.contextPage.fetched, true);
    assert.equal(report.sourceQuery, 'example.com Wikipedia');
    assert.equal(report.moves.find((move) => move.id === 'context').status, 'done');
    assert.ok(report.evidence.some((item) => item.type === 'Originalkontext'));
  } finally {
    globalThis.fetch = originalFetch;
    if (previousSearchSetting === undefined) delete process.env.SEARCH_ENABLED;
    else process.env.SEARCH_ENABLED = previousSearchSetting;
    if (previousKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previousKey;
  }
});
