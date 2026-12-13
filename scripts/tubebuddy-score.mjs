// TubeBuddy tag scores (search volume, competition, score; each 0–100) for phrases, one call a phrase, 2.6 s apart
// (TubeBuddy errors after ~20 calls in a row when they come faster).
//   node scripts/tubebuddy-score.mjs "rag explained" "what is docker" …
// Token: env TUBEBUDDY_TOKEN, else the keychain item `tubebuddy-token` (the creator adds it; see the youtube-research skill).
// Channel: env TUBEBUDDY_CHANNEL, else VisuPlain. Read-only. Score rewards low competition far more than volume:
// always read the volume beside it.
import { execFileSync } from 'node:child_process';
const tags = process.argv.slice(2);
if (!tags.length) { console.error('usage: tubebuddy-score.mjs "<phrase>" …'); process.exit(1); }
let token = process.env.TUBEBUDDY_TOKEN;
if (!token) try { token = execFileSync('security', ['find-generic-password', '-s', 'tubebuddy-token', '-w'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { /* not in the keychain */ }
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
