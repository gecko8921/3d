// Script format (content/scripts/*.md):
// ---
// title: My video
// look: default            # which avatar look ("skin") to use
// formats: 9x16,1x1,16x9
// ---
// Plain spoken text. Wrap lines in [broll: path/to/image-or-video] ... [/broll]
// to cut to full-screen B-roll while those words are spoken.
import fs from 'node:fs';

export function parseScript(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {};
  if (m) for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const body = m ? m[2] : raw;
  const broll = [];
  let text = '';
  let wordCount = 0;
  let open = null;
  for (const tok of body.split(/(\[broll:[^\]]+\]|\[\/broll\])/)) {
    const o = tok.match(/^\[broll:\s*([^\]]+)\]$/);
    if (o) { open = { src: o[1].trim(), fromWord: wordCount }; continue; }
    if (tok === '[/broll]') { if (open) broll.push({ ...open, toWord: wordCount - 1 }); open = null; continue; }
    const clean = tok.replace(/\s+/g, ' ');
    text += clean;
    wordCount += clean.split(' ').filter(Boolean).length;
  }
  return {
    title: meta.title || 'untitled',
    look: meta.look || 'default',
    formats: (meta.formats || '9x16').split(',').map((s) => s.trim()),
    text: text.trim(),
    broll,
  };
}

// Convert word-index B-roll ranges to seconds using the TTS word timings.
export function brollToSeconds(broll, words) {
  return broll
    .filter((b) => words[b.fromWord] && words[b.toWord])
    .map((b) => ({ src: b.src, start: words[b.fromWord].start, end: words[b.toWord].end }));
}
