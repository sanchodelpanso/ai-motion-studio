// Final review: checks run on the finished cut before export. They read the storyboard and the voice-over on
// disk, nothing is generated: visuals in the produced look, the opening, the ending, voice sync and pauses.
// Each problem says what it means for the viewer and carries the one action that fixes it.
import type { VoiceManifest } from '../voice/api.ts';
import { sameVoice } from '../voice/engines.ts';
import { speakable } from '../voice/script.ts';
import { changedSinceDrawn } from './staleness.ts';
import { resolveProgram } from '../editor/program.ts';
import { boardVoiceScript, voiceSource } from './narration.ts';
import { durationOf, isPause, pad2, pauseSeconds, timecodeTenths, type StoryboardDoc, type VoiceSettings } from './types.ts';
import { timingSignature, voiceTrackMatches } from './voice-timing.ts';

export type CheckArea = 'visuals' | 'opening' | 'ending' | 'sync' | 'pauses';
export type Tone = 'ok' | 'warn' | 'fail' | 'info';
/** What a button does: a model call per scene, local speech, a free settings change, or a tab to do it by hand. */
export type Fix =
  | { kind: 'redraw'; scenes: string[] }
  | { kind: 'connect'; scenes: string[] }
  | { kind: 'voice-settings'; voice: VoiceSettings }
  | { kind: 'speak'; only: string[] }
  | { kind: 'hold-end'; seconds: number }
  | { kind: 'open'; workspace: 'voice' | 'animatic' | 'look' | 'motion'; scene?: number };
export interface Finding {
  tone: Tone;
  text: string;
  /** What it means for the viewer, and what the fix does. */
  why?: string;
  at?: number;
  /** Scenes it is about, each a jump to its start. */
  scenes?: number[];
  fix?: Fix & { label: string; cost?: string };
}
export interface AreaReport { area: CheckArea; title: string; findings: Finding[] }

export const AREA_TITLE: Record<CheckArea, string> = {
  visuals: 'Visuals', opening: 'Opening', ending: 'Ending', sync: 'Voice sync', pauses: 'Pauses & pacing',
};
/** Silence longer than this between two clips reads as dead air unless a pause asks for it. */
export const LONG_SILENCE = 2.5;
/** Talk this long without a planned pause gives the viewer no room to think. */
export const LONG_TALK = 45;
const OPENING_SILENCE = 1.2, ENDING_TAIL = [0.8, 5] as const, END_HOLD = 1.5;

const ENGINE_NAMES: Record<string, string> = { kokoro: 'Kokoro', qwen: 'Qwen', silero: 'Silero', xtts: 'XTTS', elevenlabs: 'ElevenLabs' };
const plural = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;
const sc = (doc: StoryboardDoc, i: number) => `SC ${pad2(i + 1)} ${doc.scenes[i].short || doc.scenes[i].title}`;


/** `takes`: for a video drawn from its motion graph, the scenes a chosen take plays in (the 2D-look check doesn't apply to it). */
export function finalReview(doc: StoryboardDoc, manifest: VoiceManifest | null, takes?: ReadonlySet<string>): AreaReport[] {
  // Each line where the cut plays it and for as long as it plays (the Editor may have trimmed or condensed it).
  const played = new Map(manifest ? resolveProgram(doc, { voice: manifest }).clips.map(c => [c.clip, c]) : []);
  const clips = [...(manifest?.clips ?? [])].map(c => { const p = played.get(c.id); return p ? { ...c, start: p.start, seconds: p.length } : c; }).sort((a, b) => a.start - b.start);
  const look = doc.looks2d?.find(l => l.id === doc.look2d);
  const ok = (text: string): Finding => ({ tone: 'ok', text });

  const visuals: Finding[] = [];
  if (takes) {
    const bare = doc.scenes.flatMap((s, i) => takes.has(s.id) ? [] : [i]);
    if (!bare.length) visuals.push(ok('Every scene plays a take from its motion graph.'));
    else visuals.push({ tone: 'fail', text: bare.length === doc.scenes.length ? 'No scene has a take yet.' : `${plural(bare.length, 'scene')} without a take.`, scenes: bare,
      why: 'These play the grey mock in the exported video.', fix: { kind: 'open', workspace: 'motion', ...(bare.length < doc.scenes.length && { scene: bare[0] }), label: 'Stage them in the Motion graph' } });
  } else if (!look) visuals.push({ tone: 'fail', text: 'No 2D look is produced yet.', why: 'The video would export as the grey mock.', fix: { kind: 'open', workspace: 'animatic', label: 'Produce it in 2D animatic' } });
  else {
    const missing = doc.scenes.flatMap((s, i) => look.scenes[s.id]?.code ? [] : [i]);
    const edited = doc.scenes.flatMap((s, i) => look.scenes[s.id]?.code && changedSinceDrawn(s, look.scenes[s.id].hash, look.scenes[s.id].code) ? [i] : []);
    const failed = (look.failed ?? []).flatMap(f => { const i = doc.scenes.findIndex(s => s.id === f.scene); return i >= 0 && !look.scenes[f.scene]?.code ? [i] : []; });
    const loose = doc.scenes.flatMap((s, i) => i && look.scenes[s.id]?.code && look.scenes[doc.scenes[i - 1].id]?.code && !look.scenes[s.id].connected ? [i] : []);
    const ids = (is: number[]) => is.map(i => doc.scenes[i].id);
    if (missing.length) visuals.push({ tone: 'fail', text: `${plural(missing.length, 'scene')} not drawn in ${look.name}${failed.length ? ` (${failed.length} failed last time)` : ''}.`, scenes: missing,
      why: 'These play the grey mock in the middle of the styled video.',
      fix: { kind: 'redraw', scenes: ids(missing), label: `Draw ${plural(missing.length, 'scene')}`, cost: `${plural(missing.length, 'model call')}` } });
    if (edited.length) visuals.push({ tone: 'warn', text: `${plural(edited.length, 'scene')} edited after ${edited.length === 1 ? 'it was' : 'they were'} drawn.`, scenes: edited,
      why: 'Their words, beats or what is on screen changed since the drawing was made, so the picture may show the old version. Watch them: if they still read right, leave them.',
      fix: { kind: 'redraw', scenes: ids(edited), label: `Redraw ${plural(edited.length, 'scene')}`, cost: `${plural(edited.length, 'model call')}; the current drawing is kept to put back` } });
    if (loose.length) visuals.push({ tone: 'info', text: `${plural(loose.length, 'cut')} not connected.`, scenes: loose,
      why: 'At these cuts the next scene starts fresh instead of carrying the shared objects over. Fine for a change of topic; a visible jump if the same thing is on screen on both sides.',
      fix: { kind: 'connect', scenes: ids(loose), label: `Connect ${plural(loose.length, 'cut')}`, cost: `${plural(loose.length, 'model call')}; redraws only each scene's opening` } });
    if (!visuals.length) visuals.push(ok(`Every scene is drawn in ${look.name} and up to date.`));
    else if (!missing.length && !edited.length) visuals.unshift(ok(`Every scene is drawn in ${look.name}; the voice timing is already applied to the drawings.`));
  }

  const first = clips[0], last = clips.at(-1);
  const opening: Finding[] = [];
  const s0 = doc.scenes[0];
  const hook = s0?.narration.find(n => !isPause(n));
  if (hook && !isPause(hook)) opening.push({ tone: 'info', text: `First line: “${hook.say}”`, at: 0 });
  if (first) opening.push(first.start > OPENING_SILENCE
    ? { tone: 'warn', text: `${first.start.toFixed(1)} s of silence before the first word.`, at: 0, why: 'Viewers decide in the first seconds; open on the hook line.', fix: { kind: 'open', workspace: 'voice', scene: 0, label: 'Edit the opening narration' } }
    : ok(`Voice starts at ${first.start.toFixed(1)} s.`));
  if (s0 && durationOf(s0) > 20) opening.push({ tone: 'warn', text: `The opening scene runs ${durationOf(s0).toFixed(0)} s.`, at: 0, why: 'The hook may land late; consider splitting the scene or tightening its narration.', fix: { kind: 'open', workspace: 'voice', scene: 0, label: 'Edit the opening narration' } });
  if (s0 && isPause(s0.narration[0] ?? { id: '', say: '' })) opening.push({ tone: 'warn', text: 'The video opens on a pause, not a line.', at: 0, why: 'Silence before the hook reads as a slow start.', fix: { kind: 'open', workspace: 'voice', scene: 0, label: 'Edit the opening narration' } });

  const ending: Finding[] = [];
  const sl = doc.scenes.at(-1);
  if (sl) {
    if (sl.link) ending.push({ tone: 'info', text: `Close: ${sl.link}`, at: sl.start });
    const lastLine = [...sl.narration].reverse().find(n => !isPause(n));
    if (lastLine && !isPause(lastLine)) ending.push({ tone: 'info', text: `Last line: “${lastLine.say}”`, at: sl.start });
  }
  if (last && sl) {
    const tail = doc.duration - (last.start + last.seconds);
    const narrated = voiceSource(doc) === 'narration';
    ending.push(tail < ENDING_TAIL[0] ? { tone: 'warn', text: `Only ${Math.max(0, tail).toFixed(1)} s after the last word.`, at: Math.max(0, doc.duration - 6),
        why: `The video stops the instant the voice does, which feels cut off. A ${END_HOLD} s hold on the final frame lets it land.`,
        ...(narrated && { fix: { kind: 'hold-end' as const, seconds: END_HOLD, label: `Add a ${END_HOLD} s hold at the end`, cost: 'no model call; the voice is re-timed, nothing is re-spoken' } }) }
      : tail > ENDING_TAIL[1] ? { tone: 'warn', text: `${tail.toFixed(1)} s of picture after the last word.`, at: last.start + last.seconds, why: 'A long silent tail; trim it in the last scene unless the picture is still doing something.', fix: { kind: 'open', workspace: 'voice', scene: doc.scenes.length - 1, label: 'Edit the last scene' } }
      : ok(`${tail.toFixed(1)} s hold after the last word.`));
  }

  const sync: Finding[] = [];
  if (!manifest?.clips.length) sync.push({ tone: 'fail', text: 'No voice-over is spoken yet.', why: 'The video would export silent.', fix: { kind: 'open', workspace: 'voice', label: 'Speak it in Voice-over' } });
  else {
    const voice = doc.voice;
    let script; try { script = boardVoiceScript(doc); } catch { script = null; }
    const byId = new Map(manifest.clips.map(c => [c.id, c]));
    const wanted = (speed?: number) => (voice?.speed ?? 1) * (speed ?? 1);
    const spokenAs = (c: { id: string; text: string }) => { const a = byId.get(c.id); return !!a && a.text === speakable(c.text, { numbers: voice?.numbers ?? true }) && sameVoice(a, voice); };
    const changed = script?.clips.filter(c => !spokenAs(c)) ?? [];
    const speedOff = script?.clips.filter(c => spokenAs(c) && Math.abs(byId.get(c.id)!.speed - wanted(c.speed)) >= 0.001) ?? [];
    // Every line spoken at one other speed: the setting moved, not the audio. Putting it back costs nothing.
    const ratios = new Set(speedOff.map(c => Math.round(byId.get(c.id)!.speed / (c.speed ?? 1) * 1000) / 1000));
    if (changed.length) sync.push({ tone: 'fail', text: `${plural(changed.length, 'line')} changed since the voice was spoken.`, scenes: [...new Set(changed.map(c => doc.scenes.findIndex(s => c.id.startsWith(`${s.id}__`))).filter(i => i >= 0))],
      why: 'The audio still says the old words (or uses another voice), so the picture and subtitles disagree with what is heard.',
      fix: { kind: 'speak', only: changed.map(c => c.id), label: `Speak ${plural(changed.length, 'line')} again`, cost: 'local voice, no model call; the scenes re-time to the new audio' } });
    if (speedOff.length && speedOff.length === script?.clips.length && ratios.size === 1 && voice) {
      const spoken = [...ratios][0];
      sync.push({ tone: 'fail', text: `The voice was spoken at speed ${spoken} but the setting now says ${voice.speed}.`,
        why: `The audio and the timing are both at ${spoken}, so what you hear is in sync; only the setting moved. Put it back to keep this take, or speak everything again at ${voice.speed} (the scenes then re-time and get shorter or longer).`,
        fix: { kind: 'voice-settings', voice: { ...voice, speed: spoken }, label: `Keep the spoken take (speed ${spoken})`, cost: 'free, nothing is re-spoken' } });
    } else if (speedOff.length) sync.push({ tone: 'fail', text: `${plural(speedOff.length, 'line')} spoken at a different speed than set.`,
      why: 'The per-sentence or overall speed changed after these were spoken.',
      fix: { kind: 'speak', only: speedOff.map(c => c.id), label: `Speak ${plural(speedOff.length, 'line')} again`, cost: 'local voice, no model call' } });
    if (!changed.length && !speedOff.length && !voiceTrackMatches(doc, manifest)) {
      const estimated = voiceSource(doc) === 'narration' ? doc.scenes.flatMap((s, i) => !s.voiceTiming || s.voiceTiming.signature !== timingSignature(s) ? [i] : []) : [];
      sync.push({ tone: 'fail', text: estimated.length ? `${plural(estimated.length, 'scene')} timed by estimate, not by the audio.` : 'The scenes moved since the track was built.', scenes: estimated,
        why: 'A pause or the order changed after speaking, so lines start at the wrong moments in the picture. Re-timing lays the scenes out from the audio there is and rebuilds the track.',
        fix: { kind: 'speak', only: [], label: 'Re-time to the audio', cost: 'no model call, nothing is re-spoken' } });
    }
    if (!manifest.track) sync.push({ tone: 'fail', text: 'The clips are spoken but the full track is not built.', fix: { kind: 'speak', only: [], label: 'Build the track', cost: 'nothing is re-spoken' } });
    const overruns = clips.filter(c => c.slot && c.seconds > c.slot + 0.1);
    if (overruns.length) sync.push({ tone: 'fail', text: `${plural(overruns.length, 'line')} run into the next.`, at: overruns[0].start,
      why: 'Two lines are heard over each other. Re-timing gives each line the room its audio needs.', fix: { kind: 'speak', only: [], label: 'Re-time to the audio', cost: 'no model call' } });
    if (!sync.length) sync.push(ok(`${plural(clips.length, 'line')} in sync with the picture.`));
    // The local engines are for drafting the cut; the video goes out in the production voice (ED-16).
    const drafts = manifest.clips.filter(c => c.engine !== 'elevenlabs');
    if (drafts.length) sync.push({ tone: 'warn', text: drafts.length === manifest.clips.length ? `The voice is a draft voice (${ENGINE_NAMES[drafts[0].engine ?? 'kokoro']}).` : `${plural(drafts.length, 'line')} spoken in a draft voice.`,
      why: 'Kokoro, Qwen, Silero and XTTS are for drafting the cut. Switch to ElevenLabs before the final export: the cut, its pauses, lengths and levels carry over to the new voice.',
      fix: { kind: 'open', workspace: 'voice', label: 'Switch to ElevenLabs in Voice-over' } });
  }

  const pauses: Finding[] = [];
  const planned = doc.scenes.flatMap(s => s.narration.filter(isPause).map(p => ({ s, p })));
  pauses.push({ tone: 'info', text: `${plural(planned.length, 'planned pause')}, ${planned.reduce((n, { p }) => n + (isPause(p) ? pauseSeconds(p) : 0), 0).toFixed(1)} s in all.` });
  // Silence a pause explains is fine; silence nothing explains is dead air.
  const pauseSpans = planned.flatMap(({ s, p }) => { const m = s.voiceTiming?.parts.find(x => x.id === p.id); return m ? [[s.start + m.start, s.start + m.end]] : []; });
  const sceneOf = (t: number) => Math.max(0, doc.scenes.findIndex(s => s.end > t));
  let talkFrom = first?.start ?? 0;
  const talks: Finding[] = [], silences: Finding[] = [];
  const talk = (to: number) => { if (to - talkFrom > LONG_TALK) talks.push({ tone: 'warn', text: `${(to - talkFrom).toFixed(0)} s of talk without a pause, from ${timecodeTenths(talkFrom)}.`, at: talkFrom,
    why: 'Viewers get no moment to look at the picture or think. Add a pause where something is shown (Voice-over → the scene → insert a pause).', fix: { kind: 'open', workspace: 'voice', scene: sceneOf(talkFrom), label: 'Add a pause in Voice-over' } }); };
  clips.forEach((c, k) => {
    const next = clips[k + 1]; if (!next) return;
    const end = c.start + c.seconds, gap = next.start - end;
    const explained = pauseSpans.some(([a, b]) => a < next.start && b > end);
    if (gap > LONG_SILENCE && !explained) silences.push({ tone: 'warn', text: `${gap.toFixed(1)} s of silence at ${timecodeTenths(end)} that no pause asks for.`, at: end,
      why: 'Dead air: the scene is longer than its words. Re-timing to the audio closes the gap.', fix: { kind: 'speak', only: [], label: 'Re-time to the audio', cost: 'no model call' } });
    if (explained || gap > LONG_SILENCE) { talk(end); talkFrom = next.start; }
  });
  if (last) talk(last.start + last.seconds);
  pauses.push(...silences, ...talks);
  planned.forEach(({ s, p }) => { if (isPause(p) && pauseSeconds(p) > 6) pauses.push({ tone: 'warn', text: `A ${pauseSeconds(p).toFixed(1)} s pause in ${sc(doc, doc.scenes.indexOf(s))}: “${p.pause}”.`, at: s.start,
    why: 'Long unless something moves on screen the whole time. Watch it; shorten it in Voice-over if the picture stalls.', fix: { kind: 'open', workspace: 'voice', scene: doc.scenes.indexOf(s), label: 'Shorten in Voice-over' } }); });
  if (pauses.length === 1) pauses.push(ok('No dead air and no long stretches of talk.'));

  return ([['visuals', visuals], ['opening', opening], ['ending', ending], ['sync', sync], ['pauses', pauses]] as const)
    .map(([area, findings]) => ({ area, title: AREA_TITLE[area], findings }));
}

export const worst = (r: AreaReport): Tone => r.findings.some(f => f.tone === 'fail') ? 'fail' : r.findings.some(f => f.tone === 'warn') ? 'warn' : 'ok';
