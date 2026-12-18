// One command, script in -> finished videos out.
// Usage: npm run make -- content/scripts/my-video.md --audio-url-base https://your-bucket/…   (or --tavus-voice)
import path from 'node:path';
import { voiceover } from './03-voiceover.mjs';
import { avatarVideo } from './04-avatar-video.mjs';
import { render } from './05-render.mjs';
import { args } from '../lib/config.mjs';

export async function make(file, a) {
  const dir = await voiceover(file);
  const audioUrl = a['audio-url-base'] ? `${a['audio-url-base'].replace(/\/$/, '')}/${path.basename(dir)}/voice.mp3` : undefined;
  if (audioUrl) console.log(`Upload ${dir}/voice.mp3 so it is reachable at ${audioUrl}, then press Enter.`), await new Promise((r) => process.stdin.once('data', r));
  if (audioUrl || a['tavus-voice']) await avatarVideo(dir, { audioUrl, tavusVoice: a['tavus-voice'] });
  else console.log('No --audio-url-base or --tavus-voice: rendering voice-only preview without the avatar.');
  return render(dir, { accent: a.accent });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  console.log((await make(a._[0], a)).join('\n'));
  process.exit(0);
}
