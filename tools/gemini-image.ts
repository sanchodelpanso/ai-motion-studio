// A still drawn by Gemini's image models (Nano Banana) over the Gemini API, with the key from Settings or
// GEMINI_API_KEY: the prompt and the look's pictures go to Google, the picture comes back. generateContent first;
// the Interactions API, which newer models are documented on, when a model is not served there.
import { readFile, writeFile } from 'node:fs/promises';
import { apiKey } from './api-keys.ts';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const mime = (file: string) => /\.png$/i.test(file) ? 'image/png' : /\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg';

export const geminiKey = () => apiKey('gemini');

interface Part { text?: string; inlineData?: { mimeType: string; data: string }; inline_data?: { mime_type: string; data: string } }

async function viaGenerateContent(key: string, model: string, prompt: string, refs: { mime: string; data: string }[], seed: number, signal?: AbortSignal) {
  const res = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', signal, headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }, ...refs.map(r => ({ inline_data: { mime_type: r.mime, data: r.data } }))] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9' }, seed },
    }),
  });
  const body = await res.json().catch(() => ({})) as { candidates?: { content?: { parts?: Part[] }; finishReason?: string }[]; error?: { message?: string } };
  if (!res.ok) return { status: res.status, error: body.error?.message ?? `Gemini answered ${res.status}.` };
  const part = body.candidates?.[0]?.content?.parts?.find(p => p.inlineData?.data || p.inline_data?.data);
  const data = part?.inlineData?.data ?? part?.inline_data?.data;
  return data ? { data } : { status: 200, error: `Gemini sent no picture (${body.candidates?.[0]?.finishReason ?? 'no reason given'}).` };
}

async function viaInteractions(key: string, model: string, prompt: string, refs: { mime: string; data: string }[], signal?: AbortSignal) {
  const res = await fetch(`${BASE}/interactions`, {
    method: 'POST', signal, headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model, input: [{ type: 'text', text: prompt }, ...refs.map(r => ({ type: 'image', mime_type: r.mime, data: r.data }))],
      response_format: { type: 'image', aspect_ratio: '16:9' },
    }),
  });
  const body = await res.json().catch(() => ({})) as { output_image?: { data?: string }; error?: { message?: string } };
  if (!res.ok) return { error: body.error?.message ?? `Gemini answered ${res.status}.` };
  return body.output_image?.data ? { data: body.output_image.data } : { error: 'Gemini sent no picture.' };
}

/** Draw one frame into `out` (a PNG path), or say why not. */
export async function geminiDraw(o: { model: string; prompt: string; refs: string[]; out: string; seed: number; signal?: AbortSignal }): Promise<{ ok: boolean; error?: string; seconds?: number }> {
  const key = geminiKey();
  if (!key) return { ok: false, error: 'No Gemini API key: add one under Settings → API keys (or set GEMINI_API_KEY).' };
  const started = Date.now();
  try {
    const refs = await Promise.all(o.refs.map(async f => ({ mime: mime(f), data: (await readFile(f)).toString('base64') })));
    let r: { data?: string; error?: string; status?: number } = await viaGenerateContent(key, o.model, o.prompt, refs, o.seed, o.signal);
    // A model only on the Interactions API answers 404 (or 400 for the method) here.
    if (!r.data && (r.status === 404 || (r.status === 400 && /not (found|supported)/i.test(r.error ?? '')))) r = await viaInteractions(key, o.model, o.prompt, refs, o.signal);
    if (!r.data) return { ok: false, error: `Gemini: ${r.error}` };
    await writeFile(o.out, Buffer.from(r.data, 'base64'));
    return { ok: true, seconds: (Date.now() - started) / 1000 };
  } catch (e) {
    return { ok: false, error: `Gemini: ${(e as Error).message}` };
  }
}
