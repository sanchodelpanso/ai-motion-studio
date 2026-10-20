// Claude's plan meters (src/agents/meters.ts, tools/claude-meters.ts): what a run used of the 5-hour window, the
// meters now once a window has reset, and the readings kept from every process.
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { meterUse, metersNow, useText, type MeterReading } from '../src/agents/meters.ts';

process.env.CLAUDE_METERS_LOG = path.join(await mkdtemp(path.join(os.tmpdir(), 'meters-')), 'meters.jsonl');
const { noteMeters, readMeters } = await import('../tools/claude-meters.ts');

const R = (at: number, session: number, week: number, sessionResets = 5000, weekResets = 90000): MeterReading => ({ at, session, week, sessionResets, weekResets });

test('a run uses what the meter went up by from before it to the reading after it', () => {
  const rs = [R(100, 0.40, 0.10), R(200, 0.41, 0.10), R(300, 0.44, 0.11), R(400, 0.47, 0.12)];
  // From the reading at 100 (the last before it started) to the one at 400 (the first after it ended).
  const use = meterUse(rs, 150, 350)!;
  assert.ok(Math.abs(use.session - 0.07) < 1e-9); assert.ok(Math.abs(use.week - 0.02) < 1e-9); assert.equal(use.settled, true);
  assert.equal(useText(use), '5h +7%');
  // Going, or ended with nothing read after it: its last call is not in it yet.
  const going = meterUse(rs, 150, undefined, 350)!;
  assert.equal(going.settled, false); assert.equal(useText(going), '5h +4% so far');
  assert.equal(meterUse([], 1, 2), null);
  assert.equal(useText(meterUse(rs, 410, 420)), '');
});

test('across a reset of the window, the new window counts from empty', () => {
  const rs = [R(100, 0.90, 0.30), R(200, 0.95, 0.31), R(300, 0.02, 0.32, 9000), R(400, 0.05, 0.33, 9000)];
  const use = meterUse(rs, 150, 350)!;
  assert.ok(Math.abs(use.session - (0.05 + 0.05)) < 1e-9);
  assert.ok(Math.abs(use.week - 0.03) < 1e-9);
});

test('the meters now: a window whose reset has passed is empty', () => {
  const r = R(100, 0.6, 0.2, 1000, 900_000);
  assert.equal(metersNow(r, 500)!.session, 0.6);
  // The CLI says when in seconds: 1000 s is 1,000,000 ms.
  assert.equal(metersNow(r, 1_000_001)!.session, 0); assert.equal(metersNow(r, 1_000_001)!.week, 0.2);
  assert.equal(metersNow(undefined), null);
});

test('readings are kept when they change, from oldest to newest', () => {
  const l = { session: 0.3, week: 0.1, sessionResets: 5000, weekResets: 90000, status: 'allowed' };
  noteMeters(l); noteMeters(l); noteMeters({ ...l, session: 0.31 });
  const rows = readMeters();
  assert.deepEqual(rows.map(r => r.session), [0.3, 0.31]);
});
