// Usage: npm run voiceover -- content/scripts/my-video.md
// Writes out/<slug>/voice.mp3 and out/<slug>/timeline.json (word timings + B-roll cues).
import fs from 'node:fs';
import path from 'node:path';
import { elSpeak } from '../lib/api.mjs';
import { parseScript, brollToSeconds } from '../lib/script.mjs';
import { load, args, slugify, ROOT } from '../lib/config.mjs';

export async function voiceover(file) {
  const cfg = load();
  if (!cfg.voiceId) throw new Error('No voice yet: run npm run clone-voice first');
  const s = parseScript(file);
  const dir = path.join(ROOT, 'out', slugify(s.title));
  fs.mkdirSync(dir, { recursive: true });
  console.log(`Voicing "${s.title}"…`);
  const { audio, words } = await elSpeak({ voiceId: cfg.voiceId, text: s.text });
  fs.writeFileSync(path.join(dir, 'voice.mp3'), audio);
  const duration = words.length ? words[words.length - 1].end + 0.4 : 1;
  const timeline = { ...s, duration, words, brollSeconds: brollToSeconds(s.broll, words) };
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify(timeline, null, 2));
  return dir;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  if (!a._[0]) throw new Error('Pass a script file');
  console.log(await voiceover(a._[0]));
}
