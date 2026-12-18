// Usage: npm run clone-voice -- [--name "My Voice"] [--voice-id EXISTING_ID]
// Uploads every audio file in recordings/voice/ as an ElevenLabs instant voice clone.
// For the best quality, make a Professional Voice Clone in the ElevenLabs web app
// (it requires a voice verification step there), then pass its id with --voice-id.
import fs from 'node:fs';
import path from 'node:path';
import { elCloneVoice } from '../lib/api.mjs';
import { load, save, args, ROOT } from '../lib/config.mjs';

const a = args();
const cfg = load();
if (a['voice-id']) {
  cfg.voiceId = a['voice-id'];
  save(cfg);
  console.log(`Saved voice id ${cfg.voiceId}`);
  process.exit(0);
}
const dir = path.join(ROOT, 'recordings', 'voice');
const files = fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a|flac|ogg)$/i.test(f)).map((f) => path.join(dir, f));
if (!files.length) throw new Error(`Put your voice recordings in ${dir}`);
console.log(`Cloning voice from ${files.length} file(s)…`);
const { voice_id } = await elCloneVoice({ name: a.name || 'My Voice', description: 'Personal clone for social videos', files });
cfg.voiceId = voice_id;
save(cfg);
console.log(`Voice ready: ${voice_id}`);
