// Freezes one library application as a fixture: its look version's style, its scene code and its timing, with
// hashes, so every later capture and comparison names the exact source it came from.
// Run: node --import tsx experiments/webgl-looks/freeze.ts
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { animaticSource } from '../../src/storyboard/animatic.ts';

const [look, version, application] = ['white-blue-isomentrics', 'v1', 'shards-split-apart'];
const j = JSON.parse(readFileSync(`library/looks/${look}.json`, 'utf8'));
const v = j.versions.find((x: { id: string }) => x.id === version);
const app = v.applications.find((x: { id: string }) => x.id === application);
const style: string = v.sketch.style, code: string = v.sketch.scenes[application];
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

// The frame the library draws with: the same wrapper, with no transition between applications.
const { source } = animaticSource(style, code, 'cut');

const fixture = {
  id: `${look}/${version}/${application}`,
  kind: 'library-application',
  source: { look, version, application, versionAt: v.at, engine: v.sketch.engine, model: v.sketch.model },
  hashes: { style: sha(style), code: sha(code), frameSource: sha(source) },
  frame: { width: 1600, height: 900 },
  duration: app.d,
  transition: 'cut',
  beats: app.beats,
  type: app.type ?? [],
  perspective: app.perspective,
  // Full text, so the fixture stands alone without the library file.
  style, code,
};
const out = `experiments/webgl-looks/fixtures/${look}--${version}--${application}.json`;
writeFileSync(out, JSON.stringify(fixture, null, 1));
console.log(`wrote ${out}`, fixture.hashes);
