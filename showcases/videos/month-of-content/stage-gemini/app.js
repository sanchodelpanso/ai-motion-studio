// Deterministic HTML/CSS/SVG stage for "Schedule a Month of Content in 30 Minutes" (S01–S04).
// Pure function of time t via window.__stage.seek(t).
// No timers, no CSS transitions/animations, no Date, no Math.random(), no network, no libraries.

import { createTimeHelpers } from './time.js';
import {
  MOTION,
  clamp01,
  lerp,
  progress,
  remap,
  easeOutCubic,
  easeOutExpo,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuart,
  easeInOutExpo,
  dampedSpring,
  caretBlink,
} from './motion.js';
import {
  WORLD,
  S01_RECTS,
  stationX,
  buildStageDOM,
} from './render-dom.js';

function formatMMSS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec + 1e-6));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function formatHMParts(totalMin) {
  const m = Math.max(0, Math.round(totalMin));
  return {
    h: `${Math.floor(m / 60)}h`,
    m: `${String(m % 60).padStart(2, '0')}m`,
  };
}

// Compute camera (cx, cy, scale) continuously for any time t
function computeCamera(t, cues, pullDur) {
  const foldEnd = cues.tFold + MOTION.fold;
  const diveEnd = cues.tDive + MOTION.dive;

  // End state of S01
  const s01EndCx = WORLD.benchCx - 16;
  const s01EndCy = WORLD.benchCy - 6;
  const s01EndScale = 1.032;

  // End state of S02 macro
  const s02EndCx = WORLD.benchCx - 54;
  const s02EndCy = 368;
  const s02EndScale = 0.281;

  // End state of S03/S04 micro
  const microEndCx = 714;
  const microEndCy = 366;
  const microEndScale = 1.078;

  if (t < cues.tFold) {
    const pA = clamp01(t / Math.max(0.01, cues.tFold));
    return {
      cx: lerp(WORLD.benchCx + 8, s01EndCx, pA),
      cy: lerp(WORLD.benchCy + 6, s01EndCy, pA),
      scale: lerp(1.000, s01EndScale, pA),
    };
  }

  if (t < cues.tDive) {
    const pFold = easeInOutExpo(progress(t, cues.tFold, MOTION.fold));
    const pTuck = easeInOutQuart(progress(t, cues.tStations, 0.72));
    const macroSpan = Math.max(0.1, cues.tDive - foldEnd);
    const pDrift = clamp01((t - foldEnd) / macroSpan);

    const macroCx = lerp(WORLD.benchCx + 42, s02EndCx, pDrift);
    const macroCy = lerp(136, s02EndCy, pTuck);
    const macroScale = lerp(0.276, s02EndScale, pDrift);

    return {
      cx: lerp(s01EndCx, macroCx, pFold),
      cy: lerp(s01EndCy, macroCy, pFold),
      scale: lerp(s01EndScale, macroScale, pFold),
    };
  }

  if (t < cues.tStand) {
    const pDive = easeInOutExpo(progress(t, cues.tDive, MOTION.dive));
    const microSpan = Math.max(0.1, cues.tStand - diveEnd);
    const pMicro = clamp01((t - diveEnd) / microSpan);

    const microCx = lerp(720, microEndCx, pMicro);
    const microCy = lerp(374, microEndCy, pMicro);
    const microScale = lerp(1.055, microEndScale, pMicro);

    return {
      cx: lerp(s02EndCx, microCx, pDive),
      cy: lerp(s02EndCy, microCy, pDive),
      scale: lerp(s02EndScale, microScale, pDive),
    };
  }

  // S04 pullback to macro + steady macro drift to end
  const pPull = easeInOutExpo(progress(t, cues.tStand, pullDur));
  const endDt = Math.max(0, t - cues.tStand);
  const endMacroCx = WORLD.benchCx + 36 - endDt * 30;
  const endMacroCy = 368;
  const endMacroScale = Math.min(0.281, 0.277 + endDt * 0.0022);

  return {
    cx: lerp(microEndCx, endMacroCx, pPull),
    cy: lerp(microEndCy, endMacroCy, pPull),
    scale: lerp(microEndScale, endMacroScale, pPull),
  };
}

// Build sound-event table strictly from word-keyed cues
function buildEvents(brand, cues, pullDur, allDetailEvents) {
  const ev = [];
  const add = (t, kind, label) => ev.push({ t: Math.round(t * 1000) / 1000, kind, label });

  // S01
  add(0.04, 'tick', 'time-chip-start');
  add(cues.tPost, 'snap', 'one-post-land');
  // Staggered ticks for tabs piling in
  const tabCount = brand.before.tabs.length;
  for (let i = 0; i < tabCount; i += 2) {
    add(cues.tTabs + i * MOTION.staggerTab, 'tick', `tab-pile-${i + 1}`);
  }
  add(cues.tBlankDraft, 'click', 'blank-draft-appear');
  add(cues.tWeeks, 'tick', 'dead-week-1');
  add(cues.tWeeks + 0.34, 'tick', 'dead-week-2');

  // S02
  add(cues.tFold, 'whoosh', 'fold-to-workbench');
  add(cues.tFold + MOTION.fold * 0.9, 'snap', 'workbench-lock');
  add(cues.tTitle, 'tick', 'title-lock');
  add(cues.tTrack, 'snap', 'track-lock');
  for (let i = 0; i < brand.stations.length; i++) {
    add(cues.tStations + i * MOTION.staggerHeader, 'tick', `station-light-${brand.stations[i].num}`);
  }

  // S03
  add(cues.tDive, 'whoosh', 'dive-station-1');
  add(cues.tPromptBlank, 'click', 'blank-prompt-appear');
  add(cues.tStartReal, 'scratch', 'strike-blank-prompt');
  brand.inputs.forEach((inp, i) => {
    add(cues.tCards[i], 'tick', `card-drop-${inp.id}`);
  });

  // S04
  allDetailEvents.forEach((d, idx) => {
    add(cues.tSomething + idx * MOTION.staggerDetail, 'tick', `detail-highlight-${d.chipText}`);
  });
  add(cues.tStand, 'whoosh', 'pullback-to-macro');
  add(cues.tStand + pullDur * 0.90, 'snap', 'cards-arrive-station-2');

  ev.sort((a, b) => a.t - b.t);
  return ev;
}

async function boot() {
  const [brand, timeline] = await Promise.all([
    fetch('brand.json').then(r => { if (!r.ok) throw new Error('brand.json failed'); return r.json(); }),
    fetch('timeline.json').then(r => { if (!r.ok) throw new Error('timeline.json failed'); return r.json(); }),
  ]);

  const { T, TE, S } = createTimeHelpers(timeline);
  const dom = buildStageDOM(brand);

  const s04 = S('real-detail');
  const duration = s04.end;

  // All key moments strictly derived from spoken words in timeline.json
  const cues = {
    tRollEnd: TE('one-post', 'minutes'),
    tPost: T('one-post', 'post'),
    tTabs: T('one-post', 'tabs'),
    tBlankDraft: T('one-post', 'blank'),
    tWeeks: T('one-post', 'weeks'),

    tFold: T('four-in', 'system'),
    tTitle: T('four-in', '4', 1),
    tTrack: T('four-in', '30'),
    tStations: T('four-in', 'stations'),

    tDive: T('capture', 'station'),
    tPromptBlank: T('capture', 'blank'),
    tStartReal: T('capture', 'start', 2),
    tCards: [
      T('capture', 'hinge'),
      T('capture', 'lamp'),
      T('capture', 'foam'),
      T('capture', 'opinion'),
    ],

    tSomething: T('real-detail', 'something'),
    tStand: T('real-detail', 'stand'),
    tEnd: duration,
  };

  const availEnd = Math.max(0.5, cues.tEnd - cues.tStand);
  const pullDur = Math.min(1.5, availEnd * 0.86);
  const tArrive = cues.tStand + pullDur * 0.92;
  const eventList = buildEvents(brand, cues, pullDur, dom.workbench.allDetailEvents);

  // Precompute Station 1 card world centers and Station 2 row slot world centers
  const s1CardCenters = [0, 1, 2, 3].map(i => ({ x: 32 + i * 352 + 160, y: 436 }));
  const s2SlotCenters = [0, 1, 2, 3].map(i => ({
    x: stationX(1) + 56 + 124, // 1820
    y: 56 + 78.25 + i * (156.5 + 24),
  }));

  // PURE DETERMINISTIC RENDER FUNCTION: seek(t)
  function seek(rawT) {
    const t = Math.max(0, Math.min(duration, Number(rawT) || 0));

    // -----------------------------------------------------------------------
    // 1. SINGLE CAMERA TRANSFORM ON #world
    // -----------------------------------------------------------------------
    const cam = computeCamera(t, cues, pullDur);
    const tx = 960 - cam.cx * cam.scale;
    const ty = 540 - cam.cy * cam.scale;
    dom.worldEl.style.transform = `translate(${tx.toFixed(3)}px, ${ty.toFixed(3)}px) scale(${cam.scale.toFixed(6)})`;

    // Semantic zoom visibilities (guarantees zero <18px rendered text at every frame!)
    // Macro text (>=72px) is >=19.8px at scale 0.276 and fades out before scale > 0.54
    const macroScaleVis = remap(cam.scale, 0.56, 0.36, 0, 1);
    // Micro text (>=18.5px) only fades in when scale >= 0.985 (so >= 18.2px always!)
    const microScaleVis = remap(cam.scale, 0.985, 1.025, 0, 1);

    // -----------------------------------------------------------------------
    // 2. S01 CHAOS + S02 SIGNATURE FOLD
    // -----------------------------------------------------------------------
    const foldP = progress(t, cues.tFold, MOTION.fold);
    const foldEase = easeInOutQuart(foldP);
    const s01Active = foldP < 1;

    // S01 inner text fades cleanly while camera scale is still >= 0.98 (foldP 0.0 -> 0.30)
    const s01TextFade = 1 - easeInCubic(remap(foldP, 0.0, 0.30, 0, 1));
    dom.s01El.style.display = s01Active ? 'block' : 'none';

    if (s01Active) {
      // A) Time chip roll-up (0h 00m -> 3h 10m between t=0 and TE('one-post','minutes'))
      const pRoll = easeOutCubic(progress(t, 0, cues.tRollEnd));
      const curMin = pRoll * dom.s01.spentTarget.totalMinutes;
      const hm = formatHMParts(curMin);
      dom.s01.timeHours.textContent = hm.h;
      dom.s01.timeMins.textContent = hm.m;

      // Clock hands: sweep smoothly during roll-up, plus gentle continuous second-hand motion
      const minDeg = (curMin % 60) * 6 + Math.floor(curMin / 60) * 360;
      const hrDeg = (curMin / 60) * 30;
      const secDeg = t * 18; // continuous subtle sweep so every 1/30s frame differs
      dom.s01.clockParts.minHand.setAttribute('transform', `rotate(${minDeg.toFixed(2)} 44 44)`);
      dom.s01.clockParts.hourHand.setAttribute('transform', `rotate(${hrDeg.toFixed(2)} 44 44)`);
      dom.s01.clockParts.secHand.setAttribute('transform', `rotate(${secDeg.toFixed(2)} 44 44)`);
      dom.s01.clockParts.progressArc.setAttribute('stroke-dashoffset', (251.33 * (1 - pRoll * 0.85)).toFixed(2));

      // Arrow & "1 post" land on T('one-post','post')
      const pArrow = easeOutCubic(progress(t, cues.tPost, 0.34));
      const pPostShift = easeOutExpo(progress(t, cues.tPost, 0.52));
      const pPostSpring = dampedSpring(t - (cues.tPost + 0.06), MOTION.snapSpring.omega, MOTION.snapSpring.zeta);
      const pPostOp = easeOutCubic(progress(t, cues.tPost + 0.04, 0.22));

      dom.s01.heroArrow.stem.setAttribute('stroke-dashoffset', (60 * (1 - pArrow)).toFixed(2));
      dom.s01.heroArrow.head.setAttribute('stroke-dashoffset', (42 * (1 - remap(pArrow, 0.45, 1, 0, 1))).toFixed(2));
      dom.s01.arrowSlot.style.opacity = String(pArrow > 0.01 ? 1 : 0);

      dom.s01.postCard.style.opacity = String(pPostOp);
      dom.s01.postCard.style.visibility = pPostOp > 0.001 ? 'visible' : 'hidden';
      const postX = lerp(-24, 0, pPostSpring);
      const postSc = lerp(0.94, 1, pPostSpring);
      dom.s01.postCard.style.transform = `translate(${postX.toFixed(2)}px, 0px) scale(${postSc.toFixed(4)})`;

      // Time cluster lifts cleanly from hero center (sy=420) to upper crown (sy=128) on tabs
      // timeCard width=632 (center=316), total width=632+104+344=1080 (center=540)
      const pLift = easeOutExpo(progress(t, cues.tTabs - 0.08, 0.58));
      const clusterScreenX = lerp(960 - 316, 960 - 540, pPostShift);
      const clusterScreenY = lerp(420, 128, pLift);

      // Exit of time chip & eyebrow during first 35% of S02 fold (accelerates out)
      const pTimeExit = easeInCubic(progress(t, cues.tFold, 0.42));
      const timeExitY = lerp(0, -56, pTimeExit);
      const timeOp = (1 - pTimeExit) * s01TextFade;

      dom.s01.timeCluster.style.left = `${(WORLD.s01X + clusterScreenX).toFixed(2)}px`;
      dom.s01.timeCluster.style.top = `${(WORLD.s01Y + clusterScreenY + timeExitY).toFixed(2)}px`;
      dom.s01.timeCluster.style.opacity = String(clamp01(timeOp));
      dom.s01.timeCluster.style.transform = `scale(${lerp(1, 0.94, pTimeExit).toFixed(4)})`;

      // Eyebrow pill tracks smoothly above the time cluster
      const eyebrowY = WORLD.s01Y + clusterScreenY - 64 + timeExitY * 0.6;
      dom.s01.eyebrow.style.left = `${WORLD.s01X + 960}px`;
      dom.s01.eyebrow.style.top = `${eyebrowY.toFixed(2)}px`;
      dom.s01.eyebrow.style.transform = 'translate(-50%, 0px)';
      dom.s01.eyebrow.style.opacity = String(clamp01(timeOp));

      // B) 11 Tab Pills -> pile in 40 ms apart on `tabs`, then fold into Station 1's 4 dashed slots
      const tabCount = dom.s01.tabEls.length;
      let landedTabs = 0;
      for (let i = 0; i < tabCount; i++) {
        const tTabStart = cues.tTabs + i * MOTION.staggerTab;
        if (t >= tTabStart) landedTabs++;
        const tabObj = dom.s01.tabEls[i];
        const lay = tabObj.layout;

        const pIn = progress(t, tTabStart, 0.34);
        const spIn = dampedSpring(t - tTabStart, 21, 0.74);
        const inOp = easeOutCubic(progress(t, tTabStart, 0.14));

        // Target inside Station 1's 4 slots during the fold
        const slotIdx = Math.min(3, Math.floor((i * 4) / tabCount));
        const rankInSlot = i % 3;
        const targetX = 32 + slotIdx * 352 + 40;
        const targetY = 290 + rankInSlot * 108;

        const tabFoldDelay = i * 0.015;
        const pTabFold = easeInOutQuart(progress(t, cues.tFold + tabFoldDelay, MOTION.fold * 0.86));
        const pStraight = easeOutCubic(progress(t, cues.tFold, 0.28));

        const startWorldX = WORLD.s01X + lay.sx;
        const startWorldY = WORLD.s01Y + lay.sy;
        const dropOffsetX = lerp(-44, 0, spIn);
        const dropOffsetY = lerp(18, 0, spIn);

        // Gentle vertical arc as tabs sweep leftward across the desk into Station 1
        const arcY = -Math.sin(pTabFold * Math.PI) * (64 + (i % 4) * 18);
        const wx = lerp(startWorldX + dropOffsetX, targetX, pTabFold);
        const wy = lerp(startWorldY + dropOffsetY, targetY, pTabFold) + arcY;
        const rot = lerp(lay.rot, 0, pStraight);
        const sc = lerp(lerp(0.92, 1, spIn), 0.72, pTabFold);
        const foldDissolve = 1 - remap(pTabFold, 0.78, 0.98, 0, 1);

        tabObj.pill.style.left = `${wx.toFixed(2)}px`;
        tabObj.pill.style.top = `${wy.toFixed(2)}px`;
        tabObj.pill.style.transform = `rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
        tabObj.pill.style.opacity = String(clamp01(inOp * foldDissolve));
        // Fade tab label text early while scale >= 0.98; show sleek geometric pill bar mid-fold
        tabObj.lbl.style.opacity = String(clamp01(s01TextFade));
        tabObj.ico.style.opacity = String(clamp01(s01TextFade));
        tabObj.ghostBar.style.opacity = String(clamp01((1 - s01TextFade) * foldDissolve));
      }

      // Tabs counter pill
      const pCounterIn = easeOutExpo(progress(t, cues.tTabs, 0.28));
      dom.s01.tabsCounter.textContent = `${landedTabs} TABS`;
      dom.s01.tabsCounter.style.left = `${WORLD.s01X + 92}px`;
      dom.s01.tabsCounter.style.top = `${WORLD.s01Y + 360 + lerp(12, 0, pCounterIn)}px`;
      dom.s01.tabsCounter.style.opacity = String(clamp01(pCounterIn * s01TextFade));

      // C) Blank Draft Card -> morphs directly into Station 3 (x=3280, y=0, w=1440, h=810)
      const pDraftIn = easeOutExpo(progress(t, cues.tBlankDraft, 0.42));
      const spDraft = dampedSpring(t - cues.tBlankDraft, 19, 0.74);
      const dStart = S01_RECTS.draft;
      const dRot = lerp(dStart.rot, 0, easeOutCubic(remap(foldP, 0, 0.28, 0, 1)));
      const dX = lerp(WORLD.s01X + dStart.sx, stationX(2), foldEase);
      const dY = lerp(WORLD.s01Y + dStart.sy + lerp(28, 0, spDraft), 0, foldEase);
      const dW = lerp(dStart.w, WORLD.stationW, foldEase);
      const dH = lerp(dStart.h, WORLD.stationH, foldEase);
      const draftHandoff = 1 - remap(foldP, 0.84, 0.98, 0, 1);

      dom.s01.draftCard.style.left = `${dX.toFixed(2)}px`;
      dom.s01.draftCard.style.top = `${dY.toFixed(2)}px`;
      dom.s01.draftCard.style.width = `${dW.toFixed(2)}px`;
      dom.s01.draftCard.style.height = `${dH.toFixed(2)}px`;
      dom.s01.draftCard.style.transform = `rotate(${dRot.toFixed(3)}deg)`;
      dom.s01.draftCard.style.opacity = String(clamp01(pDraftIn * draftHandoff));
      dom.s01.draftInner.style.opacity = String(clamp01(s01TextFade));
      dom.s01.draftGhost.style.opacity = String(clamp01((1 - s01TextFade) * draftHandoff));
      dom.s01.draftCaret.style.opacity = String(caretBlink(t, cues.tBlankDraft));

      // D) January 2027 Calendar Card -> morphs directly into Station 4 (x=4920, y=0, w=1440, h=810)
      const pCalIn = easeOutExpo(progress(t, cues.tWeeks, 0.42));
      const spCal = dampedSpring(t - cues.tWeeks, 19, 0.74);
      const cStart = S01_RECTS.calendar;
      const cRot = lerp(cStart.rot, 0, easeOutCubic(remap(foldP, 0, 0.28, 0, 1)));
      const cX = lerp(WORLD.s01X + cStart.sx, stationX(3), foldEase);
      const cY = lerp(WORLD.s01Y + cStart.sy + lerp(28, 0, spCal), 0, foldEase);
      const cW = lerp(cStart.w, WORLD.stationW, foldEase);
      const cH = lerp(cStart.h, WORLD.stationH, foldEase);
      const calHandoff = 1 - remap(foldP, 0.84, 0.98, 0, 1);

      dom.s01.calCard.style.left = `${cX.toFixed(2)}px`;
      dom.s01.calCard.style.top = `${cY.toFixed(2)}px`;
      dom.s01.calCard.style.width = `${cW.toFixed(2)}px`;
      dom.s01.calCard.style.height = `${cH.toFixed(2)}px`;
      dom.s01.calCard.style.transform = `rotate(${cRot.toFixed(3)}deg)`;
      dom.s01.calCard.style.opacity = String(clamp01(pCalIn * calHandoff));
      dom.s01.calInner.style.opacity = String(clamp01(s01TextFade));
      dom.s01.calGhost.style.opacity = String(clamp01((1 - s01TextFade) * calHandoff));

      // Dead weeks grey out row by row with diagonal hatch + "0 POSTS" stamp
      dom.s01.deadWeekRefs.forEach((dw, idx) => {
        const tRow = cues.tWeeks + 0.14 + idx * 0.34;
        const pHatch = easeOutCubic(progress(t, tRow, 0.42));
        const pBadge = easeOutExpo(progress(t, tRow + 0.20, 0.28));
        dw.hatchEl.style.clipPath = `inset(0 ${((1 - pHatch) * 100).toFixed(2)}% 0 0)`;
        dw.zeroBadge.style.opacity = String(clamp01(pBadge));
        dw.zeroBadge.style.transform = `translate(${lerp(-10, 0, pBadge).toFixed(2)}px, 0px)`;
        const mutedColor = pHatch > 0.35 ? 'var(--slate)' : 'var(--ink)';
        for (const numEl of dw.dayNumEls) {
          numEl.style.color = mutedColor;
        }
      });
    }

    // -----------------------------------------------------------------------
    // 3. WORKBENCH STATIONS, MACRO HEADERS, RAILS & FOOTER
    // -----------------------------------------------------------------------
    const benchVisible = foldP > 0.35;
    dom.workbenchEl.style.display = benchVisible ? 'block' : 'none';

    if (benchVisible) {
      // Stations fade in smoothly as the fold lands
      const s1Appear = easeOutCubic(remap(foldP, 0.62, 0.96, 0, 1));
      const s2Appear = easeOutCubic(remap(foldP, 0.48, 0.96, 0, 1));
      const s3Appear = easeOutCubic(remap(foldP, 0.72, 0.96, 0, 1));
      const s4Appear = easeOutCubic(remap(foldP, 0.72, 0.96, 0, 1));

      dom.workbench.stations[0].frame.style.opacity = String(s1Appear);
      dom.workbench.stations[1].frame.style.opacity = String(s2Appear);
      dom.workbench.stations[1].frame.style.transform = `scale(${lerp(0.96, 1, s2Appear).toFixed(4)})`;
      dom.workbench.stations[2].frame.style.opacity = String(s3Appear);
      dom.workbench.stations[3].frame.style.opacity = String(s4Appear);

      // Station 1 accent border during S04 completion
      const pDone = easeOutCubic(progress(t, cues.tStand + pullDur * 0.34, pullDur * 0.42));
      dom.workbench.stations[0].frame.classList.toggle('is-accent-border', pDone > 0.5);

      // Macro headers appear at fold completion & light in turn on `stations` (0.25 s apart)
      const headBaseOp = easeOutCubic(remap(foldP, 0.72, 1.0, 0, 1)) * macroScaleVis;
      dom.workbench.macroHeaders.forEach((mh, idx) => {
        const tLit = cues.tStations + idx * MOTION.staggerHeader;
        const pLit = easeOutCubic(progress(t, tLit, 0.24));
        const isDoneStation = idx === 0 && pDone > 0.5;
        const isActiveStation = idx === 0 && t >= cues.tDive;

        mh.head.style.opacity = String(clamp01(headBaseOp));
        mh.head.style.transform = `translate(0px, ${lerp(24, 0, easeOutCubic(remap(foldP, 0.72, 1.0, 0, 1))).toFixed(2)}px)`;
        mh.head.classList.toggle('is-lit', pLit > 0.45 || isActiveStation || isDoneStation);
        mh.numTick.style.display = isDoneStation ? 'inline-block' : 'none';
        mh.numText.style.display = isDoneStation ? 'none' : 'inline';
      });

      // Architectural macro spec footer
      dom.workbench.macroFooter.style.opacity = String(clamp01(headBaseOp));

      // Rails draw left-to-right on `stations` (macro-only so thick rails never crowd micro view)
      const railsBaseOp = easeOutCubic(remap(foldP, 0.76, 1.0, 0, 1)) * macroScaleVis;
      dom.workbench.railsSvg.style.opacity = String(clamp01(railsBaseOp));
      dom.workbench.railsSvg.style.visibility = railsBaseOp > 0.001 ? 'visible' : 'hidden';
      dom.workbench.railRefs.forEach((rail, idx) => {
        const tRailStart = cues.tStations + idx * MOTION.staggerHeader + 0.06;
        const pDraw = easeInOutCubic(progress(t, tRailStart, 0.30));
        rail.baseLine.setAttribute('opacity', '1');
        rail.litLine.setAttribute('stroke-dashoffset', (rail.len * (1 - pDraw)).toFixed(2));
        rail.litLine.setAttribute('opacity', String(pDraw > 0.01 ? 1 : 0));
        rail.chevron.setAttribute('opacity', String(easeOutCubic(remap(pDraw, 0.42, 0.85, 0, 1)).toFixed(3)));

        const leftLit = t >= cues.tStations + idx * MOTION.staggerHeader;
        const rightLit = pDraw >= 0.92;
        rail.portL.setAttribute('stroke', leftLit ? 'var(--accent)' : 'var(--hairline)');
        rail.portR.setAttribute('stroke', rightLit ? 'var(--accent)' : 'var(--hairline)');
        rail.portL.setAttribute('opacity', '1');
        rail.portR.setAttribute('opacity', '1');

        // Subtle continuous travelling pulse along lit rails (alive workbench + ensures distinct frames)
        if (pDraw >= 0.98 && railsBaseOp > 0.05) {
          const cycle = ((t * 0.65 - idx * 0.28) % 1 + 1) % 1;
          const px = lerp(rail.x1 + 18, rail.x2 - 18, cycle);
          const edgeFade = Math.sin(cycle * Math.PI);
          rail.pulseDot.setAttribute('cx', px.toFixed(2));
          rail.pulseHalo.setAttribute('cx', px.toFixed(2));
          rail.pulseDot.setAttribute('opacity', (edgeFade * 0.85).toFixed(3));
          rail.pulseHalo.setAttribute('opacity', (edgeFade * 0.55).toFixed(3));
        } else {
          rail.pulseDot.setAttribute('opacity', '0');
          rail.pulseHalo.setAttribute('opacity', '0');
        }
      });

      // ---------------------------------------------------------------------
      // 4. STATION 1 INTERIOR (Macro Idle / Micro S03-S04 / Macro Done)
      // ---------------------------------------------------------------------
      // Hide macro idle slots once we enter S03 dive or reach done state
      const s1MacroIdleOp = (1 - easeOutCubic(progress(t, cues.tDive + 0.35, 0.45))) * (1 - pDone);
      dom.workbench.s1MacroSlots.style.opacity = String(clamp01(s1MacroIdleOp));

      // Macro Done state ("tick + 4 inputs") fades in during S04 pullback once cards leave
      dom.workbench.s1MacroDone.style.opacity = String(clamp01(pDone * macroScaleVis));
      dom.workbench.s1MacroDone.style.display = pDone > 0.01 ? 'flex' : 'none';

      // Micro layer only visible when zoomed into Station 1 (scale >= 0.985)
      const inMicroRange = t >= cues.tDive && t < cues.tStand + pullDur * 0.35;
      const microOp = inMicroRange ? microScaleVis : 0;
      dom.workbench.s1Micro.style.opacity = String(clamp01(microOp));
      dom.workbench.s1Micro.style.display = microOp > 0.01 ? 'block' : 'none';

      if (microOp > 0.01) {
        // S03 Blank Prompt box: appears on `blank`, struck in slate & dims away on `start` (nth=2)
        const pPromptIn = easeOutExpo(progress(t, cues.tPromptBlank, 0.28));
        const pStrike = easeOutCubic(progress(t, cues.tStartReal, 0.34));
        const pPromptOut = easeInCubic(progress(t, cues.tStartReal + 0.38, 0.34));
        const promptOp = pPromptIn * (1 - pPromptOut);

        dom.workbench.s1PromptWrap.style.opacity = String(clamp01(promptOp));
        dom.workbench.s1PromptWrap.style.display = promptOp > 0.01 ? 'block' : 'none';
        dom.workbench.s1PromptWrap.style.transform = `translate(0px, ${lerp(18, 0, pPromptIn) + lerp(0, -16, pPromptOut)}px) scale(${lerp(0.98, 1, pPromptIn) * lerp(1, 0.97, pPromptOut)})`;
        dom.workbench.strikeLine.setAttribute('stroke-dashoffset', (1000 * (1 - pStrike)).toFixed(2));
        dom.workbench.promptCaret.style.opacity = String(pStrike > 0.05 ? 0 : caretBlink(t, cues.tPromptBlank));

        // 4 Empty Labelled Dashed Slots emerge staggered after prompt strikes
        const tSlotsBase = cues.tStartReal + 0.50;
        const pMicroCardsExit = easeInCubic(progress(t, cues.tStand + 0.02, 0.20));
        dom.workbench.s1SlotEls.forEach((slotEl, idx) => {
          const pSlot = easeOutExpo(progress(t, tSlotsBase + idx * MOTION.staggerSlot, 0.38));
          // Fade slot cleanly away as its card drops in (zero ghosting through card entry)
          const pCardCovered = easeOutCubic(progress(t, cues.tCards[idx], 0.12));
          const slotOp = pSlot * (1 - pCardCovered) * (1 - pMicroCardsExit);
          slotEl.style.opacity = String(clamp01(slotOp));
          slotEl.style.visibility = slotOp > 0.001 ? 'visible' : 'hidden';
          slotEl.style.transform = `translate(0px, ${lerp(20, 0, pSlot).toFixed(2)}px)`;
        });

        // 4 Input Cards drop in on damped springs (`hinge`, `lamp`, `foam`, `opinion`),
        // then smoothly hand off to the traveling thumbnails on `stand`
        let cardsIn = 0;
        dom.workbench.s1CardEls.forEach((cardEl, idx) => {
          const tDrop = cues.tCards[idx];
          if (t >= tDrop) cardsIn++;
          const dt = t - tDrop;
          const sp = dampedSpring(dt, MOTION.dropSpring.omega, MOTION.dropSpring.zeta);
          const op = easeOutCubic(progress(t, tDrop, 0.14)) * (1 - pMicroCardsExit);
          const dropY = lerp(-64, 0, sp);
          const dropSc = lerp(0.94, 1.0, sp) * lerp(1, 0.86, pMicroCardsExit);

          cardEl.style.opacity = String(clamp01(op));
          cardEl.style.visibility = op > 0.001 ? 'visible' : 'hidden';
          cardEl.style.transform = `translate(0px, ${dropY.toFixed(2)}px) scale(${dropSc.toFixed(4)})`;
        });

        // Station 1 footer counter & pips
        dom.workbench.s1CountEl.textContent = `${cardsIn} / ${brand.inputs.length} INPUTS`;
        dom.workbench.s1CountEl.classList.toggle('is-done', cardsIn >= brand.inputs.length);
        dom.workbench.s1PipEls.forEach((pip, idx) => {
          pip.classList.toggle('is-lit', idx < cardsIn);
        });

        // S04 Real Details light up in turn (0.35 s apart starting on `something`)
        const cardHighlighted = [false, false, false, false];
        dom.workbench.allDetailEvents.forEach((det, seqIdx) => {
          const tDet = cues.tSomething + seqIdx * MOTION.staggerDetail;
          const pSweep = easeOutCubic(progress(t, tDet, 0.34));
          const spChip = dampedSpring(t - (tDet + 0.05), MOTION.chipSpring.omega, MOTION.chipSpring.zeta);
          const opChip = easeOutCubic(progress(t, tDet + 0.04, 0.16)) * (1 - pMicroCardsExit);

          if (pSweep > 0.25) cardHighlighted[det.cardIndex] = true;

          if (det.hlRef) {
            const pct = (pSweep * 100).toFixed(2);
            det.hlRef.wrap.style.backgroundSize = `${pct}% 2.5px, ${pct}% 100%`;
            det.hlRef.wrap.style.color = pSweep > 0.35 ? 'var(--accent)' : 'var(--ink)';
          }

          det.chipEl.style.opacity = String(clamp01(opChip));
          det.chipEl.style.visibility = opChip > 0.001 ? 'visible' : 'hidden';
          const chipY = lerp(18, 0, spChip) + lerp(0, -10, pMicroCardsExit);
          const chipSc = lerp(0.84, 1, spChip);
          det.chipEl.style.transform = `translate(0px, ${chipY.toFixed(2)}px) scale(${chipSc.toFixed(4)})`;
        });

        dom.workbench.s1CardEls.forEach((cardEl, idx) => {
          cardEl.classList.toggle('is-highlighted', cardHighlighted[idx]);
        });
      }

      // ---------------------------------------------------------------------
      // 5. S04 TRAVELING THUMBNAIL CARDS ALONG RAIL (Station 1 -> Station 2)
      // ---------------------------------------------------------------------
      const showTravel = t >= cues.tStand + 0.06;
      const travelDur = Math.max(0.55, pullDur * 0.72);
      dom.workbench.travelCards.forEach((tc, i) => {
        if (!showTravel) {
          tc.style.opacity = '0';
          tc.style.visibility = 'hidden';
          tc.style.left = '0px';
          tc.style.top = '0px';
          tc.style.transform = 'scale(1)';
          dom.workbench.s2RowSlots[i].classList.remove('is-filled');
          dom.workbench.s2CellsByRow[i].forEach(c => c.classList.remove('is-row-ready'));
          return;
        }
        // Send rightmost card (3) first so cards enter rail cleanly in order without overtaking
        const stagger = (3 - i) * 0.042;
        const u = progress(t, cues.tStand + 0.12 + stagger, travelDur);
        const start = s1CardCenters[i];
        const dest = s2SlotCenters[i];
        const railEntryX = WORLD.stationW - 24; // 1416
        const railExitX = stationX(1) + 24;     // 1664
        const railY = 405;

        let cx, cy, sc;
        if (u < 0.32) {
          const k = easeInOutCubic(u / 0.32);
          cx = lerp(start.x, railEntryX, k);
          cy = lerp(start.y, railY, k);
          sc = lerp(1.12, 0.90, k);
        } else if (u < 0.64) {
          const k = (u - 0.32) / 0.32;
          cx = lerp(railEntryX, railExitX, k);
          cy = railY;
          sc = 0.90;
        } else {
          const k = easeOutExpo((u - 0.64) / 0.36);
          cx = lerp(railExitX, dest.x, k);
          cy = lerp(railY, dest.y, k);
          sc = lerp(0.90, 1.00, k);
        }

        const appearOp = easeOutCubic(progress(t, cues.tStand + 0.10 + stagger, 0.16));
        tc.style.left = `${(cx - 124).toFixed(2)}px`;
        tc.style.top = `${(cy - 78).toFixed(2)}px`;
        tc.style.transform = `scale(${sc.toFixed(4)})`;
        tc.style.opacity = String(clamp01(appearOp));
        tc.style.visibility = appearOp > 0.001 ? 'visible' : 'hidden';

        const arrived = u >= 0.94;
        dom.workbench.s2RowSlots[i].classList.toggle('is-filled', arrived);
        dom.workbench.s2CellsByRow[i].forEach(c => c.classList.toggle('is-row-ready', arrived));
      });
    }

    // -----------------------------------------------------------------------
    // 6. SCREEN-SPACE HUD: TITLE, PROMISE CHIP, TUCKED HEADER, 30:00 TRACK
    // -----------------------------------------------------------------------
    // Title enters on first `4` in S02, holds until `stations` (5.43 s >= 3 s!), then tucks to top-left
    const pTitleIn = easeOutExpo(progress(t, cues.tTitle, 0.52));
    const pPromiseIn = easeOutExpo(progress(t, cues.tTitle + 0.14, 0.44));
    const pTuck = easeInOutQuart(progress(t, cues.tStations, 0.62));
    const pPromiseOut = easeInCubic(progress(t, cues.tStations, 0.28));

    // Hero title smoothly moves up-left & crossfades into the crisp tucked header pill
    const heroTitleOp = pTitleIn * (1 - easeInCubic(remap(pTuck, 0.08, 0.62, 0, 1)));
    const heroShiftX = lerp(0, -560, pTuck);
    const heroShiftY = lerp(24, 0, pTitleIn) + lerp(0, -104, pTuck);
    const heroScale = lerp(1, 0.42, pTuck);
    dom.hud.heroTitle.style.opacity = String(clamp01(heroTitleOp));
    dom.hud.heroTitle.style.visibility = heroTitleOp > 0.001 ? 'visible' : 'hidden';
    dom.hud.heroTitle.style.transform = `translate(${heroShiftX.toFixed(2)}px, ${heroShiftY.toFixed(2)}px) scale(${heroScale.toFixed(4)})`;

    const promiseOp = pPromiseIn * (1 - pPromiseOut);
    dom.hud.promise.style.opacity = String(clamp01(promiseOp));
    dom.hud.promise.style.visibility = promiseOp > 0.001 ? 'visible' : 'hidden';
    dom.hud.promise.style.transform = `translate(0px, ${(lerp(18, 0, pPromiseIn) + lerp(0, -14, pPromiseOut)).toFixed(2)}px)`;

    // Tucked top-left header pill
    const headerOp = easeOutCubic(remap(pTuck, 0.44, 0.96, 0, 1));
    dom.hud.header.style.opacity = String(clamp01(headerOp));
    dom.hud.header.style.visibility = headerOp > 0.001 ? 'visible' : 'hidden';
    dom.hud.header.style.transform = `translate(${lerp(28, 0, headerOp).toFixed(2)}px, 0px)`;

    // 30:00 Track locks in on `30` (18.772), centered initially, then glides right beside tucked header on `stations`
    const pTrackIn = easeOutExpo(progress(t, cues.tTrack, 0.48));
    const trackLeft = lerp(368, 672, pTuck);
    const trackY = lerp(-24, 0, pTrackIn);
    dom.hud.track.style.left = `${trackLeft.toFixed(2)}px`;
    dom.hud.track.style.transform = `translate(0px, ${trackY.toFixed(2)}px)`;
    dom.hud.track.style.opacity = String(clamp01(pTrackIn));
    dom.hud.track.style.visibility = pTrackIn > 0.001 ? 'visible' : 'hidden';

    // Elapsed work time: runs linearly from 00:00 at T('capture','station') to 05:00 as cards arrive in Station 2
    const s1Minutes = brand.stations[0].minutes; // 5
    const s1WorkSec = s1Minutes * 60;            // 300
    const pWork = progress(t, cues.tDive, Math.max(0.1, tArrive - cues.tDive));
    const elapsedWorkSec = pWork * s1WorkSec;

    dom.hud.readoutElapsed.textContent = formatMMSS(elapsedWorkSec);
    dom.hud.readoutElapsed.classList.toggle('is-running', t >= cues.tDive);

    dom.hud.trackSegs.forEach((ts, idx) => {
      if (idx === 0) {
        const active = t >= cues.tDive;
        const done = pWork >= 0.999;
        ts.seg.classList.toggle('is-active', active && !done);
        ts.seg.classList.toggle('is-done', done);
        ts.barFill.style.width = `${(pWork * 100).toFixed(3)}%`;
      } else {
        ts.seg.classList.remove('is-active', 'is-done');
        ts.barFill.style.width = '0%';
      }
    });

    // Invalidate Chromium's compositor raster-scale cache on both #world and #hud so every seek(t)
    // rasterizes fresh at exact current transforms with zero history dependence.
    dom.worldEl.style.display = 'none';
    dom.hudEl.style.display = 'none';
    void dom.stageEl.offsetWidth;
    dom.worldEl.style.display = '';
    dom.hudEl.style.display = '';
  }

  // Wait for bundled fonts and all images to settle (never rejects if a delayed photo is not yet on disk)
  const ready = Promise.all([
    document.fonts.ready,
    ...dom.allImgs.map(img => new Promise(resolve => {
      if (img.complete) {
        if (img.naturalWidth > 0) img.classList.add('is-loaded');
        return resolve();
      }
      img.addEventListener('load', () => { img.classList.add('is-loaded'); resolve(); }, { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
    })),
  ]);

  // Expose the exact stage contract
  window.__stage = {
    duration,
    ready,
    seek,
    events: () => eventList.slice(),
  };

  await ready;

  // URL preview modes: ?t=12.5 seeks once; ?play=1 plays via rAF (preview only)
  const params = new URLSearchParams(window.location.search);
  if (params.has('t')) {
    seek(Number(params.get('t')) || 0);
  } else if (params.get('play') === '1') {
    let startMs = null;
    const step = (now) => {
      if (startMs === null) startMs = now;
      const elapsed = ((now - startMs) / 1000) % duration;
      seek(elapsed);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  } else {
    seek(0);
  }
}

boot().catch(err => {
  console.error('Stage boot error:', err);
});
