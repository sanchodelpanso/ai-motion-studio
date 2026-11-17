#!/usr/bin/env node
// The Blind Photographer of Berlin, chapters 2–6 (blind, crimea, road, berlin, silence), each one collage shot on the
// graph-paper desk of chapter 1 (docs/berlin-rest-plan.md). Each chapter's layout and timing: scripts/berlin/<chapter>.mjs.
//
//   node --import tsx scripts/berlin-chapters.mjs write <chapter…>        write the take(s) <chapter>@collage and play them
//   node --import tsx scripts/berlin-chapters.mjs frames <chapter> [t…]   draw it at moments (seconds into the chapter)
//                                                                         → renders/berlin/<chapter>
import path from 'node:path';
import { readGraph, writeGraph } from '../tools/motion/project-files.ts';
import { chapter, finish, writeTake, frames } from './berlin/kit.mjs';

const BOARD = 'the-blind-photographer-of-berlin', API = process.env.API ?? 'http://127.0.0.1:5845';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'storyboards/motion'), MY = path.join(DIR, BOARD);
const LOOK3D = { library: 'cream-studio', version: 'v1', dim: '3d', system: { id: 'studio', theme: 'berlin', fonts: ['marker', 'hand', 'plexcyr'] } };
const CHAPTERS = ['blind', 'crimea', 'road', 'berlin', 'silence'];

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'write') {
  for (const ch of args.length ? args : CHAPTERS) {
    if (!CHAPTERS.includes(ch)) throw new Error(`no chapter ${ch}: ${CHAPTERS.join(', ')}`);
    const X = chapter({ ROOT, BOARD, CHAPTER: ch }), m = await import(`./berlin/${ch}.mjs`), out = m.build(X);
    writeTake({ readGraph, writeGraph, DIR, MY, BOARD, KEY: `${ch}@collage`, LOOK3D, built: finish(X, out) });
  }
} else if (cmd === 'frames') {
  const [ch, ...ts] = args;
  await frames({ API, BOARD, KEY: `${ch}@collage`, OUT: path.join(ROOT, 'renders/berlin', ch), times: ts.map(Number), width: Number(process.env.WIDTH ?? 1600) });
} else console.log('node --import tsx scripts/berlin-chapters.mjs write [chapter…] · frames <chapter> [t…]');
