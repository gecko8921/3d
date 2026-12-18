// Usage: npm run avatar -- out/<slug> --audio-url https://…/voice.mp3
//    or: npm run avatar -- out/<slug> --tavus-voice   (lets Tavus speak the script with the replica's own voice)
// Tavus needs the ElevenLabs audio at a public URL: upload out/<slug>/voice.mp3 first.
import fs from 'node:fs';
import path from 'node:path';
import { tavusCreateVideo, tavusGetVideo, poll, download } from '../lib/api.mjs';
import { load, args } from '../lib/config.mjs';

export async function avatarVideo(dir, { audioUrl, tavusVoice } = {}) {
  const t = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  const look = load().looks[t.look];
  if (!look) throw new Error(`No look "${t.look}" yet: run npm run add-look`);
  if (!audioUrl && !tavusVoice) throw new Error('Need --audio-url (public link to voice.mp3) or --tavus-voice');
  const v = await tavusCreateVideo({ replicaId: look.replicaId, name: t.title, audioUrl, script: tavusVoice ? t.text : undefined });
  console.log(`Rendering avatar video ${v.video_id}…`);
  const done = await poll(() => tavusGetVideo(v.video_id), (x) => x.status === 'ready' && x.download_url, { label: 'avatar video' });
  return download(done.download_url, path.join(dir, 'avatar.mp4'));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  console.log(await avatarVideo(a._[0], { audioUrl: a['audio-url'], tavusVoice: a['tavus-voice'] }));
}
