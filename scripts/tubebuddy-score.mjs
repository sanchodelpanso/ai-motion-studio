// TubeBuddy tag scores (search volume, competition, score; each 0–100) for phrases, one call a phrase, 2.6 s apart
// (TubeBuddy errors after ~20 calls in a row when they come faster).
//   node scripts/tubebuddy-score.mjs "rag explained" "what is docker" …
// Token: env TUBEBUDDY_TOKEN, else the keychain item `tubebuddy-token`, else the app's own page storage (see below).
// Channel: env TUBEBUDDY_CHANNEL, else VisuPlain. Read-only. Score rewards low competition far more than volume:
// always read the volume beside it.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import os from 'node:os';
const tags = process.argv.slice(2);
if (!tags.length) { console.error('usage: tubebuddy-score.mjs "<phrase>" …'); process.exit(1); }
let token = process.env.TUBEBUDDY_TOKEN;
if (!token) try { token = execFileSync('security', ['find-generic-password', '-s', 'tubebuddy-token', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not in the keychain */ }
// Last: the app's own page storage (key cs-motion.tubebuddy.token), where its TubeBuddy sign-in puts the token.
// Those files are LevelDB tables, read here as bytes: the newest file that holds the key followed by a token wins.
// LevelDB shortens a key that shares its start with the one before it, so the key can read `…tubebuddy.channel…token`.
if (!token) try {
  const dir = `${os.homedir()}/Library/Application Support/Explanation Motion Studio/Local Storage/leveldb`;
  const files = readdirSync(dir).filter(f => /\.(log|ldb)$/.test(f)).map(f => ({ f, t: statSync(`${dir}/${f}`).mtimeMs })).sort((a, b) => b.t - a.t);
  for (const { f } of files) {
    const hits = [...readFileSync(`${dir}/${f}`).toString('latin1').matchAll(/tubebuddy\.[\s\S]{0,80}?token[\s\S]{0,16}?([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/g)];
    if (hits.length) { token = hits.at(-1)[1]; break; }
  }
} catch { /* the app has not been signed in on this machine */ }
if (!token) { console.error('No TubeBuddy token: set TUBEBUDDY_TOKEN, or ask the creator for it (the app shows it under TubeBuddy connection).'); process.exit(1); }
const headers = { 'content-type': 'application/json', currentchannelid: process.env.TUBEBUDDY_CHANNEL || 'UCW5Uc027FVta4vo9R18lmEw', currentchanneltoken: token };
console.log('phrase | volume | competition | score | rating');
for (const [i, tag] of tags.entries()) {
  if (i) await new Promise(r => setTimeout(r, 2600));
  try {
    const r = await fetch('https://www.tubebuddy.com/api/tagscore/get', { method: 'POST', headers, body: JSON.stringify({ Region: 'us', Tags: [tag], Language: 'en' }) });
    if (r.status === 401) { console.error('TubeBuddy rejected the token: it has expired, ask for a new one.'); process.exit(1); }
    const x = (await r.json())?.[0];
    console.log(x ? `${tag} | ${Math.round(x.SearchVolume)} | ${Math.round(x.Competition)} | ${Math.round(x.Score)} | ${x.ScoreRating}` : `${tag} | no answer (${r.status})`);
  } catch (e) { console.log(`${tag} | error: ${e.message}`); }
}
