// Agent evaluation: checks whether Gemini picks the right tool and extracts the right data.
// Uses real Gemini and simulated Supabase (the diary is not touched).
// Usage: GEMINI_API_KEY=... npm run eval
import { readFileSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { makeHandler } from '../api/chat.js';

const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('Falta GEMINI_API_KEY'); process.exit(1); }
const real = new GoogleGenAI({ apiKey: key });
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
const env = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', GEMINI_API_KEY: key, GEMINI_MODEL: process.env.GEMINI_MODEL };
const entry = { id: 'abcd1234-0000-0000-0000-000000000001', type: 'symptom', date: '2026-11-30', time: '', title: 'Gases', detail: {} };
const fetchFn = async (url) => ({ ok: true, json: async () => (url.endsWith('/rpc/is_member') ? true : [entry]) });
const context = 'HOY: 2026-12-01 (martes), hora actual 20:00.\nREGISTROS:\n#abcd1234 2026-11-30 · symptom · Gases';
const delay = Number(process.env.EVAL_DELAY_MS || 4000);

let passed = 0, errors = 0;
for (const [i, c] of cases.entries()) {
  const calls = [];
  const ai = { models: { generateContent: async (a) => {
    const out = await real.models.generateContent(a);
    for (const p of out.candidates?.[0]?.content?.parts || []) if (p.functionCall) calls.push(p.functionCall);
    return out;
  } } };
  const res = { setHeader() {}, end(s) { this.body = JSON.parse(s); } };
  await makeHandler({ ai, fetchFn, env })({ method: 'POST', headers: { authorization: 'Bearer eval' + i }, body: { turns: [{ role: 'user', content: context }, { role: 'user', content: c.text }] } }, res);
  if (res.statusCode !== 200) { errors++; console.log('ERROR', res.statusCode, c.text); }
  else {
    const wrong = [];
    const call = c.tool ? calls.find((x) => x.name === c.tool) : calls[0];
    if (c.tool === null && call) wrong.push('no debía usar herramientas, usó ' + call.name);
    if (c.tool && !call) wrong.push('no usó ' + c.tool);
    if (c.tool && call) for (const [path, want] of Object.entries(c.expect || {})) {
      const got = path.split('.').reduce((o, k) => o?.[k], call.args);
      if (got !== want) wrong.push(path + ': esperado ' + want + ', obtenido ' + got);
    }
    if (!wrong.length) passed++;
    console.log(wrong.length ? 'FALLA' : 'OK   ', c.text, wrong.join(' | '));
  }
  await new Promise((r) => setTimeout(r, delay));
}
const done = cases.length - errors;
console.log(`\nAciertos: ${passed}/${done}` + (done ? ` (${(100 * passed / done).toFixed(1)} %)` : '') + ` · errores de API: ${errors}`);
