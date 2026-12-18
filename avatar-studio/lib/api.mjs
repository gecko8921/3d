// Thin wrappers around the ElevenLabs and Tavus REST APIs (Node 22 built-in fetch).
// Keys: read from ELEVENLABS_API_KEY / TAVUS_API_KEY. If you saved them as
// network secrets instead, the proxy injects the real key and the placeholder is replaced.
import fs from 'node:fs';
import path from 'node:path';

const EL = 'https://api.elevenlabs.io';
const TAVUS = 'https://tavusapi.com';
const elKey = () => process.env.ELEVENLABS_API_KEY || 'injected-by-proxy';
const tavusKey = () => process.env.TAVUS_API_KEY || 'injected-by-proxy';

async function call(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`${opts?.method || 'GET'} ${url} -> ${res.status}: ${await res.text()}`);
  return res;
}

// ---------- ElevenLabs ----------
export async function elCloneVoice({ name, description, files }) {
  const form = new FormData();
  form.append('name', name);
  if (description) form.append('description', description);
  form.append('remove_background_noise', 'true');
  for (const f of files) {
    form.append('files', new Blob([fs.readFileSync(f)]), path.basename(f));
  }
  const res = await call(`${EL}/v1/voices/add`, {
    method: 'POST', headers: { 'xi-api-key': elKey() }, body: form,
  });
  return res.json(); // { voice_id }
}

// Returns { audio: Buffer, words: [{text,start,end}] }
export async function elSpeak({ voiceId, text, model = 'eleven_multilingual_v2', settings = {} }) {
  const res = await call(`${EL}/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': elKey(), 'content-type': 'application/json' },
    body: JSON.stringify({
      text, model_id: model,
      voice_settings: { stability: 0.45, similarity_boost: 0.85, style: 0.25, use_speaker_boost: true, ...settings },
    }),
  });
  const j = await res.json();
  return { audio: Buffer.from(j.audio_base64, 'base64'), words: charsToWords(j.alignment) };
}

export function charsToWords(al) {
  const words = [];
  let cur = null;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { if (cur) words.push(cur); cur = null; return; }
    if (!cur) cur = { text: '', start: al.character_start_times_seconds[i], end: 0 };
    cur.text += ch;
    cur.end = al.character_end_times_seconds[i];
  });
  if (cur) words.push(cur);
  return words;
}

// ---------- Tavus ----------
const tj = (method, body) => ({
  method, headers: { 'x-api-key': tavusKey(), 'content-type': 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});

export async function tavusCreateReplica({ name, trainVideoUrl, consentVideoUrl }) {
  const body = { replica_name: name, train_video_url: trainVideoUrl };
  if (consentVideoUrl) body.consent_video_url = consentVideoUrl;
  return (await call(`${TAVUS}/v2/replicas`, tj('POST', body))).json(); // { replica_id, status }
}
export const tavusGetReplica = async (id) => (await call(`${TAVUS}/v2/replicas/${id}`, tj('GET'))).json();

export async function tavusCreateVideo({ replicaId, name, audioUrl, script, backgroundUrl }) {
  const body = { replica_id: replicaId, video_name: name };
  if (audioUrl) body.audio_url = audioUrl; else body.script = script;
  if (backgroundUrl) body.background_url = backgroundUrl;
  return (await call(`${TAVUS}/v2/videos`, tj('POST', body))).json(); // { video_id, status }
}
export const tavusGetVideo = async (id) => (await call(`${TAVUS}/v2/videos/${id}`, tj('GET'))).json();

export async function poll(fn, done, { every = 15000, max = 3 * 3600 * 1000, label = 'job' } = {}) {
  const t0 = Date.now();
  for (;;) {
    const r = await fn();
    if (r.status === 'error' || r.status === 'failed') throw new Error(`${label} failed: ${JSON.stringify(r)}`);
    if (done(r)) return r;
    if (Date.now() - t0 > max) throw new Error(`${label} timed out`);
    process.stdout.write(`  ${label}: ${r.status}…\n`);
    await new Promise((s) => setTimeout(s, every));
  }
}

export async function download(url, dest) {
  const res = await call(url);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return dest;
}
