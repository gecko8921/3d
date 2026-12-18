// Offline test of the render step: no API keys, fake word timings, panorama B-roll.
import fs from 'node:fs';
import path from 'node:path';
import { parseScript, brollToSeconds } from '../lib/script.mjs';
import { render } from './05-render.mjs';
import { ROOT } from '../lib/config.mjs';

const s = parseScript(path.join(ROOT, 'content', 'scripts', 'example.md'));
let t = 0.2;
const words = s.text.split(' ').map((w) => { const d = 0.12 + w.length * 0.045; const o = { text: w, start: t, end: t + d }; t += d + 0.05; return o; });
const dir = path.join(ROOT, 'out', 'demo');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ ...s, duration: t + 0.4, words, brollSeconds: brollToSeconds(s.broll, words) }, null, 2));
console.log((await render(dir, { formats: process.argv[2]?.split(',') || ['9x16'] })).join('\n'));
