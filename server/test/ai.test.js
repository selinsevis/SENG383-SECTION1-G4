const request = require('supertest');
const { openDatabase, seedDatabase, DEMO_PASSWORD } = require('../src/database');
const { createApp } = require('../src/app');
const { generateSummary, buildPrompt, DEFAULT_GEMINI_MODEL } = require('../src/ai');

const week = { start: '2026-11-16', end: '2026-11-23' };
const stats = { total: 2, done: 1, completionRate: 50 };
const sources = [
  { type: 'task', id: 1, record: { title: 'Read a book', description: 'Synthetic', area: 'language', due_date: '2026-11-17', completed_at: '2026-11-17T10:00', password_hash: 'x' } },
  { type: 'entry', id: 2, record: { entry_date: '2026-11-16', content: 'Synthetic note', is_edited: 1 } },
  { type: 'event', id: 3, record: { title: 'Therapy', starts_at: '2026-11-18T10:00', ends_at: '' } },
];
const input = { role: 'parent', week, stats, sources };
const gemini = (extra = {}) => ({ AI_MODE: 'gemini', GEMINI_API_KEY: 'test-key', ...extra });
const okFetch = (text) => jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }));

test('mock mode needs no network', async () => {
  const fetchImpl = jest.fn();
  const r = await generateSummary(input, { env: {}, fetchImpl });
  expect(r).toMatchObject({ mode: 'mock', label: 'AI-generated' });
  expect(fetchImpl).not.toHaveBeenCalled();
});

test('gemini mode calls the provider with the selected model and key', async () => {
  const fetchImpl = okFetch(' Haftalık özet. ');
  const r = await generateSummary(input, { env: gemini({ GEMINI_MODEL: 'gemini-test' }), fetchImpl });
  expect(r).toEqual(expect.objectContaining({ content: 'Haftalık özet.', mode: 'gemini', label: 'AI-generated' }));
  const [url, options] = fetchImpl.mock.calls[0];
  expect(url).toContain('/models/gemini-test:generateContent');
  expect(options.headers['x-goog-api-key']).toBe('test-key');
  const prompt = JSON.parse(options.body).contents[0].parts[0].text;
  expect(prompt).toContain('teşhis');
  expect(prompt).toContain('Read a book');
  expect(prompt).not.toContain('password_hash');
});

test('gemini mode uses the default model when none is set', async () => {
  const fetchImpl = okFetch('ok');
  await generateSummary(input, { env: gemini(), fetchImpl });
  expect(fetchImpl.mock.calls[0][0]).toContain(`/models/${DEFAULT_GEMINI_MODEL}:generateContent`);
});

test('no provider call when the week has no records', async () => {
  const fetchImpl = jest.fn();
  const r = await generateSummary({ ...input, sources: [] }, { env: gemini(), fetchImpl });
  expect(r.mode).toBe('gemini');
  expect(r.content).toContain('kayıt bulunamadı');
  expect(fetchImpl).not.toHaveBeenCalled();
});

test('missing key or unknown mode is 503', async () => {
  await expect(generateSummary(input, { env: { AI_MODE: 'gemini' }, fetchImpl: jest.fn() })).rejects.toMatchObject({ status: 503 });
  await expect(generateSummary(input, { env: { AI_MODE: 'live' }, fetchImpl: jest.fn() })).rejects.toMatchObject({ status: 503 });
});

test('provider failures are 502', async () => {
  const cases = [
    jest.fn(async () => { throw new Error('network'); }),
    jest.fn(async () => ({ ok: false, status: 429, json: async () => ({}) })),
    jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ candidates: [] }) })),
    jest.fn(async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); } })),
  ];
  for (const fetchImpl of cases) await expect(generateSummary(input, { env: gemini(), fetchImpl })).rejects.toMatchObject({ status: 502 });
});

test('specialist prompt differs from parent prompt', () => {
  expect(buildPrompt({ ...input, role: 'specialist' })).not.toEqual(buildPrompt(input));
});

describe('summary API with gemini', () => {
  let db, app, saved;
  beforeEach(() => {
    db = openDatabase(':memory:'); seedDatabase(db); app = createApp(db, { jwtSecret: 'test' });
    saved = { mode: process.env.AI_MODE, key: process.env.GEMINI_API_KEY, fetch: globalThis.fetch };
  });
  afterEach(() => {
    db.close();
    for (const [k, v] of [['AI_MODE', saved.mode], ['GEMINI_API_KEY', saved.key]]) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    globalThis.fetch = saved.fetch;
  });
  async function parent() {
    const r = await request(app).post('/api/auth/login').send({ email: 'parent@demo.test', password: DEMO_PASSWORD });
    return { Authorization: `Bearer ${r.body.token}` };
  }
  async function busyWeek(h) {
    await request(app).post('/api/children/1/events').set(h).send({ title: 'Synthetic event', startsAt: '2026-11-16T10:00', endsAt: '' }).expect(201);
    return { year: 2026, week: 47 };
  }
  test('saves the provider summary', async () => {
    const h = await parent(), body = await busyWeek(h);
    process.env.AI_MODE = 'gemini'; process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = okFetch('Gemini özeti');
    const r = await request(app).post('/api/children/1/summary').set(h).send(body).expect(201);
    expect(r.body).toMatchObject({ content: 'Gemini özeti', mode: 'gemini', label: 'AI-generated' });
    expect(r.body.sources.length).toBeGreaterThan(0);
  });
  test('returns 503 without a key and 502 on provider failure', async () => {
    const h = await parent(), body = await busyWeek(h);
    process.env.AI_MODE = 'gemini'; delete process.env.GEMINI_API_KEY;
    await request(app).post('/api/children/1/summary').set(h).send(body).expect(503);
    process.env.GEMINI_API_KEY = 'test-key';
    globalThis.fetch = jest.fn(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await request(app).post('/api/children/1/summary').set(h).send(body).expect(502);
  });
});
