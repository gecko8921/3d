// Usage: npm run add-look -- --look suit --video-url https://…/training.mp4 [--consent-url https://…/consent.mp4]
// Each "look" (outfit / setting) is a separate Tavus replica trained from its own 2–5 min video.
// Tavus downloads the video from a public URL, so upload it somewhere first (Drive "anyone with link",
// S3, your website's media library…).
import { tavusCreateReplica, tavusGetReplica, poll } from '../lib/api.mjs';
import { load, save, args } from '../lib/config.mjs';

const a = args();
if (!a.look || !a['video-url']) throw new Error('Need --look NAME and --video-url URL');
const cfg = load();
const r = await tavusCreateReplica({ name: a.look, trainVideoUrl: a['video-url'], consentVideoUrl: a['consent-url'] });
console.log(`Training replica ${r.replica_id} for look "${a.look}" (usually a few hours)…`);
cfg.looks[a.look] = { replicaId: r.replica_id, status: 'training' };
save(cfg);
if (a['no-wait']) process.exit(0);
await poll(() => tavusGetReplica(r.replica_id), (x) => x.status === 'completed' || x.status === 'ready',
  { every: 60000, label: `replica ${a.look}` });
cfg.looks[a.look].status = 'ready';
save(cfg);
console.log(`Look "${a.look}" is ready.`);
