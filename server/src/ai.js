// One boundary for AI providers. Mock mode is deterministic and performs no network I/O.
// Gemini mode sends only the selected week's records that the reader is allowed to see.
const PROMPTS = {
  parent: 'Ebeveyne, yalnızca verilen haftalık kayıtlardan sade bir özet sun. Karar, teşhis veya tedavi önerme. Kaynakların dışına çıkma.',
  specialist: 'Uzmana, yalnızca verilen haftalık kayıtları yapılandırılmış biçimde özetle. Karar, teşhis veya tedavi önerme. Kaynakların dışına çıkma.',
};
const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

function aiError(status, message) {
  return Object.assign(new Error(message), { status });
}

function lastDayOf(week) {
  return new Date(Date.parse(week.end) - 86400000).toISOString().slice(0, 10);
}

function mockSummary({ role, week, stats, sources }) {
  const intro = role === 'specialist' ? 'Uzman için haftalık kayıt özeti' : 'Ebeveyn için haftalık kayıt özeti';
  const content = sources.length
    ? `${intro}: ${week.start}–${lastDayOf(week)}. Bu hafta ${stats.total} görevin ${stats.done} tanesi tamamlandı (%${stats.completionRate}). ${sources.filter((s) => s.type === 'entry').length} uzman değerlendirmesi ve ${sources.filter((s) => s.type === 'event').length} takvim etkinliği kaydedildi. Bu metin yalnızca kayıtlı bilgileri özetler; gelişim hakkında klinik sonuç çıkarmaz.`
    : `${intro}: seçilen haftada özetlenecek kayıt bulunamadı. Yeni bir sonuç veya öneri üretilmedi.`;
  return { content, mode: 'mock', label: 'AI-generated', prompt: PROMPTS[role] };
}

// Only the fields a summary needs; ids, password hashes and file paths never leave the server.
function recordForPrompt({ type, record }) {
  if (type === 'task') return { type, title: record.title, description: record.description, area: record.area, dueDate: record.due_date, done: Boolean(record.completed_at) };
  if (type === 'entry') return { type, date: record.entry_date, text: record.content, edited: Boolean(record.is_edited) };
  return { type, title: record.title, startsAt: record.starts_at, endsAt: record.ends_at };
}

function buildPrompt({ role, week, stats, sources }) {
  return [
    PROMPTS[role],
    'Metni Türkçe, en fazla 150 kelime olarak yaz. Kayıtlarda olmayan bir bilgi ekleme.',
    `Hafta: ${week.start}–${lastDayOf(week)}`,
    `Görev istatistiği: ${stats.done}/${stats.total} tamamlandı (%${stats.completionRate}).`,
    `Kayıtlar (JSON): ${JSON.stringify(sources.map(recordForPrompt))}`,
  ].join('\n');
}

async function geminiSummary(input, env, fetchImpl) {
  const key = env.GEMINI_API_KEY;
  if (!key) throw aiError(503, 'AI sağlayıcısı yapılandırılmadı (GEMINI_API_KEY eksik).');
  const model = env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  let response;
  try {
    response = await fetchImpl(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: buildPrompt(input) }] }] }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw aiError(502, 'AI sağlayıcısına ulaşılamadı.');
  }
  if (!response.ok) throw aiError(502, `AI sağlayıcısı hata döndürdü (HTTP ${response.status}).`);
  const data = await response.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!text) throw aiError(502, 'AI sağlayıcısı boş yanıt döndürdü.');
  return { content: text, mode: 'gemini', label: 'AI-generated', prompt: PROMPTS[input.role] };
}

async function generateSummary(input, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const mode = env.AI_MODE || 'mock';
  if (mode === 'mock') return mockSummary(input);
  if (mode !== 'gemini') throw aiError(503, `Desteklenmeyen AI_MODE: ${mode}. "mock" veya "gemini" kullanın.`);
  // No records means nothing to summarise: answer locally and do not call the provider.
  if (!input.sources.length) return { ...mockSummary(input), mode: 'gemini' };
  return geminiSummary(input, env, fetchImpl);
}

module.exports = { generateSummary, buildPrompt, PROMPTS, DEFAULT_GEMINI_MODEL };
