#!/usr/bin/env node
// "Why AI Is Eating All the World's RAM", v2: final touches (2026-11-19): the flashback grade. A `grade` node in the build
// take eases into the 1968–1985 look as the-scar begins ("…It's a scar. And it starts at Intel.") and back to the
// present as the-lesson begins. Safe to run again.
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import path from 'node:path';
const BOARD = 'why-ai-is-eating-all-the-worlds-ram-v2', DIR = path.join(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), 'storyboards/motion');
const g = readGraph(DIR, BOARD), t = g.sequences['build@desk'];
import { readFileSync } from 'node:fs';
const doc = JSON.parse(readFileSync(path.join(DIR, '..', `${BOARD}.json`), 'utf8')), at = (id) => doc.scenes.find(s => s.id === id).start;
const A = at('the-scar') - at('why-not-build'), B = at('the-lesson') - at('why-not-build'), L = t.length;
if (!t.instances.some(n => n.id === 'grade')) t.instances.push({ ch: {}, id: 'grade', type: 'grade', about: 'The grade: the 1968–1985 flashback look across the-scar.', at: { x: 0, y: 0, z: 0, a: 1 }, params: {} });
const keys = [[0, 0], [A + .2, 0], [A + 1.6, 1, 'eio'], [B - .2, 1], [B + 1.2, 0, 'eio']].map(([s, v, e]) => e ? [+(s / L).toFixed(6), v, e] : [+(s / L).toFixed(6), v]);
const c = t.clips.find(c => c.target === 'grade' && c.channel === 'past');
if (c) Object.assign(c, { keys, start: { at: 0 }, length: L }); else t.clips.push({ id: 'grade-past', target: 'grade', verb: 'keys', channel: 'past', keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
writeGraph(DIR, BOARD, g);
console.log('grade written', A, B);
