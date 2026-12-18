// Usage: npm run render -- out/<slug> [--formats 9x16,1x1,16x9] [--accent "#FFD400"]
// Renders captioned, B-rolled videos for every format listed in the script.
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { args, ROOT } from '../lib/config.mjs';

const CHROME = fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;

export async function render(dir, { formats, accent = '#FFD400' } = {}) {
  dir = path.resolve(dir);
  const t = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'));
  // Copy B-roll into the job folder so Remotion can serve it.
  const broll = t.brollSeconds.map((b, i) => {
    const srcAbs = path.isAbsolute(b.src) ? b.src : path.resolve(ROOT, '..', b.src);
    const name = `broll-${i}${path.extname(srcAbs)}`;
    fs.copyFileSync(srcAbs, path.join(dir, name));
    return { ...b, src: name };
  });
  const props = {
    title: t.title, duration: t.duration, words: t.words, broll, accent,
    avatar: fs.existsSync(path.join(dir, 'avatar.mp4')) ? 'avatar.mp4' : null,
    audio: fs.existsSync(path.join(dir, 'voice.mp3')) ? 'voice.mp3' : null,
  };
  const bundled = await bundle({ entryPoint: path.join(ROOT, 'remotion', 'index.ts'), publicDir: dir });
  const outs = [];
  for (const fmt of formats || t.formats) {
    const comp = await selectComposition({ serveUrl: bundled, id: `social-${fmt}`, inputProps: props, browserExecutable: CHROME });
    const out = path.join(dir, `final-${fmt}.mp4`);
    console.log(`Rendering ${fmt}…`);
    await renderMedia({
      serveUrl: bundled, composition: comp, inputProps: props, codec: 'h264', outputLocation: out,
      browserExecutable: CHROME, crf: 18,
    });
    outs.push(out);
  }
  return outs;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const a = args();
  const outs = await render(a._[0], { formats: a.formats?.split(','), accent: a.accent });
  console.log(outs.join('\n'));
}
