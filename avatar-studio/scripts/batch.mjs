// Make every script in content/scripts/ (or the files you pass). Same flags as make.
import fs from 'node:fs';
import path from 'node:path';
import { make } from './make.mjs';
import { args, ROOT } from '../lib/config.mjs';

const a = args();
const dir = path.join(ROOT, 'content', 'scripts');
const files = a._.length ? a._ : fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => path.join(dir, f));
for (const f of files) {
  console.log(`\n=== ${f}`);
  try { console.log((await make(f, a)).join('\n')); } catch (e) { console.error(`FAILED: ${e.message}`); }
}
process.exit(0);
