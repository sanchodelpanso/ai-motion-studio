// Sets one channel's keys in a board take, in seconds (the board folder is the source; scripts/zip/takes 03–17 are stale).
// usage: node --import tsx scripts/zip/take-edit.mjs <scene@zip> <target> <channel> '<[[t, value, ease?], …]>'
import path from 'node:path';
import { readGraph, writeGraph } from '../../tools/motion/project-files.ts';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), DIR = path.join(ROOT, 'storyboards/motion'), B = 'how-zip-works';
const [key, target, channel, json] = process.argv.slice(2), keys = JSON.parse(json);
const motion = readGraph(DIR, B), g = motion.sequences[key]; if (!g) throw new Error(`no take ${key}`);
const clip = g.clips.find(c => c.target === target && c.channel === channel && c.verb === 'keys'); if (!clip) throw new Error(`no keys clip ${target}.${channel}`);
const L = g.length; clip.keys = keys.map(([t, v, e]) => e ? [+(t / L).toFixed(6), v, e] : [+(t / L).toFixed(6), v]);
writeGraph(DIR, B, motion); console.log(`${key} ${target}.${channel}: ${clip.keys.length} keys`);
