// Declaratively builds the entire DOM of the stage from brand.json.
// Zero hardcoded client copy or colours. Returns structured refs for seek(t).

import {
  svgEl,
  heroClockSvg,
  heroArrowSvg,
  iconArrowRight,
  iconCheck,
  iconSearch,
  iconGlobe,
  iconDoc,
  iconCalendar,
  iconPromptCursor,
  iconSlotKind,
  iconImagePlaceholder,
} from './svg.js';

export const WORLD = {
  stationW: 1440,
  stationH: 810,
  gap: 200,
  benchW: 6360,
  benchCx: 3180,
  benchCy: 405,
  // S01 sits centered on the workbench center (3180, 405)
  s01X: 2220, // 3180 - 960
  s01Y: -135, // 405 - 540
};

export function stationX(index) {
  return index * (WORLD.stationW + WORLD.gap);
}

// Curated editorial cascade positions for the 11 tab pills in S01 (screen-relative px, rot within ±2°)
export const TAB_LAYOUT = [
  { sx: 92,  sy: 424, rot: -1.6, z: 3 },
  { sx: 148, sy: 472, rot:  1.4, z: 4 },
  { sx: 84,  sy: 520, rot: -1.1, z: 5 },
  { sx: 164, sy: 568, rot:  1.8, z: 6 },
  { sx: 96,  sy: 616, rot: -1.9, z: 7 },
  { sx: 152, sy: 664, rot:  1.2, z: 8 },
  { sx: 88,  sy: 712, rot: -0.9, z: 9 },
  { sx: 170, sy: 760, rot:  1.7, z: 10 },
  { sx: 104, sy: 808, rot: -1.5, z: 11 },
  { sx: 144, sy: 856, rot:  1.1, z: 12 },
  { sx: 92,  sy: 904, rot: -1.3, z: 13 },
];

// S01 card start geometry (screen-relative px)
export const S01_RECTS = {
  draft:    { sx: 656,  sy: 400, w: 592, h: 528, rot: -1.2 },
  calendar: { sx: 1272, sy: 376, w: 568, h: 592, rot:  1.4 },
};

function h(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function applyPalette(stageEl, palette) {
  const map = {
    ground: '--ground',
    grid: '--grid',
    hairline: '--hairline',
    card: '--card',
    ink: '--ink',
    slate: '--slate',
    muted: '--muted',
    accent: '--accent',
    accentSoft: '--accent-soft',
    slop: '--slop',
    slopSoft: '--slop-soft',
    linkedin: '--linkedin',
    instagram: '--instagram',
  };
  for (const [k, cssVar] of Object.entries(map)) {
    if (palette[k]) stageEl.style.setProperty(cssVar, palette[k]);
  }
}

export function parseSpentTime(spentStr) {
  const hm = String(spentStr).match(/(\d+)\s*h\s*(\d+)\s*m/i);
  if (hm) {
    return { hours: Number(hm[1]), minutes: Number(hm[2]), totalMinutes: Number(hm[1]) * 60 + Number(hm[2]) };
  }
  return { hours: 3, minutes: 10, totalMinutes: 190 };
}

function buildCalendarData(cal) {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const shortLetters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const startIdx = Math.max(0, weekdays.indexOf(cal.weekStartsOn || 'Monday'));
  const firstIdx = Math.max(0, weekdays.indexOf(cal.firstWeekday || 'Monday'));
  const offset = (firstIdx - startIdx + 7) % 7;

  const headers = [];
  for (let i = 0; i < 7; i++) headers.push(shortLetters[(startIdx + i) % 7]);

  const postedSet = new Set(cal.posted || []);
  const deadRanges = (cal.deadWeeks || []).map(([a, b]) => [
    Number(String(a).split('-').pop()),
    Number(String(b).split('-').pop()),
  ]);

  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= cal.days; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    const slice = cells.slice(i, i + 7);
    const deadIdx = deadRanges.findIndex(([lo, hi]) => slice.some(d => d !== null && d >= lo && d <= hi));
    weeks.push({ days: slice, deadIdx });
  }
  return { headers, weeks, postedSet };
}

// Splits a note string around every detail.text occurrence (data-driven, never hardcoded)
function populateNoteWithHighlights(noteEl, noteText, details, cardIndex) {
  const matches = [];
  for (let di = 0; di < details.length; di++) {
    const phrase = details[di].text;
    const idx = noteText.indexOf(phrase);
    if (idx >= 0) {
      matches.push({ idx, end: idx + phrase.length, detailIndex: di, phrase });
    }
  }
  matches.sort((a, b) => a.idx - b.idx);

  const highlightRefs = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.idx > cursor) {
      noteEl.appendChild(document.createTextNode(noteText.slice(cursor, m.idx)));
    }
    const wrap = h('span', m.phrase.length <= 11 ? 'detail-phrase is-short' : 'detail-phrase', m.phrase);
    noteEl.appendChild(wrap);
    highlightRefs.push({ cardIndex, detailIndex: m.detailIndex, wrap });
    cursor = m.end;
  }
  if (cursor < noteText.length) {
    noteEl.appendChild(document.createTextNode(noteText.slice(cursor)));
  }
  return highlightRefs;
}

function attachPhotoImg(frameEl, src, alt, allImgs) {
  const fallback = h('div', 'input-photo-fallback');
  fallback.appendChild(iconImagePlaceholder(34));
  frameEl.appendChild(fallback);

  const img = document.createElement('img');
  img.className = 'input-photo-img';
  img.src = src;
  img.alt = alt || '';
  img.decoding = 'sync';
  const markLoaded = () => {
    if (img.naturalWidth > 0) {
      img.classList.add('is-loaded');
      fallback.style.opacity = '0';
    }
  };
  img.addEventListener('load', markLoaded);
  if (img.complete) markLoaded();
  frameEl.appendChild(img);
  allImgs.push(img);
  return img;
}

export function buildStageDOM(brand) {
  const stageEl = document.getElementById('stage');
  const worldEl = document.getElementById('world');
  const workbenchEl = document.getElementById('workbench');
  const s01El = document.getElementById('s01-layer');
  const hudEl = document.getElementById('hud');

  applyPalette(stageEl, brand.palette);
  if (brand.title) document.title = brand.title;

  const allImgs = [];

  // =========================================================================
  // 1. SCREEN-SPACE HUD (Title, Tucked Header, Promise Chip, 30:00 Track)
  // =========================================================================
  const hudHeader = h('div', 'hud-header-tucked');
  hudHeader.appendChild(h('span', 'hud-header-dot'));
  hudHeader.appendChild(h('span', 'hud-header-title', brand.title));
  hudEl.appendChild(hudHeader);

  const hudHeroWrap = h('div', 'hud-hero-title-wrap');
  const hudHeroTitle = h('h1', 'hud-hero-title', brand.title);
  const hudPromise = h('div', 'hud-promise-chip');
  const pLeft = h('span', 'hud-promise-side');
  pLeft.appendChild(h('span', 'hud-promise-num accent', String(brand.promise.inputs)));
  pLeft.appendChild(h('span', '', 'inputs'));
  const arrowSpan = h('span', 'hud-promise-arrow');
  arrowSpan.appendChild(iconArrowRight(24, 2.2));
  const pRight = h('span', 'hud-promise-side');
  pRight.appendChild(h('span', 'hud-promise-num', String(brand.promise.posts)));
  pRight.appendChild(h('span', '', 'posts'));
  hudPromise.appendChild(pLeft);
  hudPromise.appendChild(arrowSpan);
  hudPromise.appendChild(pRight);
  hudHeroWrap.appendChild(hudHeroTitle);
  hudHeroWrap.appendChild(hudPromise);
  hudEl.appendChild(hudHeroWrap);

  // 30:00 Track
  const hudTrack = h('div', 'hud-track');
  const trackSegsWrap = h('div', 'hud-track-segments');
  const trackSegs = [];
  for (const st of brand.stations) {
    const seg = h('div', 'hud-track-seg');
    seg.style.flexGrow = String(st.minutes);
    seg.style.flexBasis = '0';
    const meta = h('div', 'hud-track-seg-meta');
    meta.appendChild(h('span', 'hud-track-seg-num', st.num));
    meta.appendChild(h('span', 'hud-track-seg-mark', st.trackEnd));
    const barBg = h('div', 'hud-track-bar-bg');
    const barFill = h('div', 'hud-track-bar-fill');
    barBg.appendChild(barFill);
    seg.appendChild(meta);
    seg.appendChild(barBg);
    trackSegsWrap.appendChild(seg);
    trackSegs.push({ seg, barFill, station: st });
  }
  hudTrack.appendChild(trackSegsWrap);
  hudTrack.appendChild(h('div', 'hud-track-divider'));
  const readout = h('div', 'hud-track-readout');
  const readoutElapsed = h('span', 'hud-track-elapsed', '00:00');
  readout.appendChild(readoutElapsed);
  readout.appendChild(h('span', 'hud-track-sep', '/'));
  readout.appendChild(h('span', 'hud-track-total', brand.track.length));
  hudTrack.appendChild(readout);
  hudEl.appendChild(hudTrack);

  // =========================================================================
  // 2. WORKBENCH (4 Stations + Macro Headers + Rails + Macro Footer + Travel)
  // =========================================================================
  const stationRefs = [];

  // Macro Headers above each station
  const macroHeaders = [];
  brand.stations.forEach((st, i) => {
    const head = h('div', 'station-macro-head');
    head.style.left = `${stationX(i)}px`;
    const left = h('div', 'station-macro-left');
    const numBadge = h('div', 'station-macro-num');
    const numText = h('span', '', st.num);
    const numTick = iconCheck(56, 3.2);
    numTick.style.display = 'none';
    numBadge.appendChild(numTick);
    numBadge.appendChild(numText);
    const nameEl = h('div', 'station-macro-name', st.name);
    left.appendChild(numBadge);
    left.appendChild(nameEl);
    const minEl = h('div', 'station-macro-min', `${st.minutes} MIN`);
    head.appendChild(left);
    head.appendChild(minEl);
    workbenchEl.appendChild(head);
    macroHeaders.push({ head, numBadge, numText, numTick, nameEl, minEl });
  });

  // Architectural Macro Footer under the workbench
  const macroFooter = h('div', 'workbench-macro-footer');
  const footerOutputs = [
    `${brand.promise.inputs} MOMENTS`,
    `${brand.inputs.length * brand.angles.length} ANGLES`,
    `${brand.promise.posts} DRAFTS`,
    `${brand.promise.posts} POSTS`,
  ];
  brand.stations.forEach((st, i) => {
    const col = h('div', 'workbench-macro-foot-col');
    col.style.left = `${stationX(i)}px`;
    col.appendChild(h('span', 'workbench-macro-foot-verb', st.verb));
    col.appendChild(h('span', 'workbench-macro-foot-out', footerOutputs[i] || ''));
    macroFooter.appendChild(col);
  });
  workbenchEl.appendChild(macroFooter);

  // Data Rails SVG connecting adjacent stations
  const railsSvg = svgEl('svg', {
    class: 'rails-svg',
    viewBox: '0 0 6360 810',
    fill: 'none',
  });
  const railRefs = [];
  const railY = 405;
  for (let i = 0; i < 3; i++) {
    const x1 = stationX(i) + WORLD.stationW;
    const x2 = stationX(i + 1);
    const len = x2 - x1;
    const baseLine = svgEl('line', {
      x1, y1: railY, x2, y2: railY,
      stroke: 'var(--hairline)',
      'stroke-width': '8',
      'stroke-linecap': 'round',
    });
    const litLine = svgEl('line', {
      x1, y1: railY, x2, y2: railY,
      stroke: 'var(--accent)',
      'stroke-width': '10',
      'stroke-linecap': 'round',
      'stroke-dasharray': String(len),
      'stroke-dashoffset': String(len),
    });
    const midX = (x1 + x2) / 2;
    const chevron = svgEl('path', {
      d: `M ${midX - 10} ${railY - 18} L ${midX + 12} ${railY} L ${midX - 10} ${railY + 18}`,
      stroke: 'var(--accent)',
      'stroke-width': '7',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: '0',
    });
    const portL = svgEl('circle', {
      cx: x1, cy: railY, r: '16',
      fill: 'var(--card)',
      stroke: 'var(--hairline)',
      'stroke-width': '6',
    });
    const portR = svgEl('circle', {
      cx: x2, cy: railY, r: '16',
      fill: 'var(--card)',
      stroke: 'var(--hairline)',
      'stroke-width': '6',
    });
    const pulseHalo = svgEl('circle', {
      cx: x1, cy: railY, r: '22',
      fill: 'var(--accent-soft)',
      opacity: '0',
    });
    const pulseDot = svgEl('circle', {
      cx: x1, cy: railY, r: '10',
      fill: 'var(--accent)',
      opacity: '0',
    });
    railsSvg.appendChild(baseLine);
    railsSvg.appendChild(litLine);
    railsSvg.appendChild(chevron);
    railsSvg.appendChild(portL);
    railsSvg.appendChild(portR);
    railsSvg.appendChild(pulseHalo);
    railsSvg.appendChild(pulseDot);
    railRefs.push({ x1, x2, len, baseLine, litLine, chevron, portL, portR, pulseHalo, pulseDot });
  }
  workbenchEl.appendChild(railsSvg);

  // Build each of the 4 Station Frames (1440 x 810)
  for (let i = 0; i < 4; i++) {
    const frame = h('div', 'station-frame');
    frame.id = `station-${i + 1}`;
    frame.style.left = `${stationX(i)}px`;
    const clip = h('div', 'station-frame-clip');
    frame.appendChild(clip);
    workbenchEl.appendChild(frame);
    stationRefs.push({ frame, clip });
  }

  // --- STATION 1 INTERIOR ---
  const s1Clip = stationRefs[0].clip;
  // Macro idle view (4 dashed slots, pure geometry)
  const s1MacroSlots = h('div', 's1-macro-slots');
  for (let i = 0; i < 4; i++) {
    const slot = h('div', 's1-macro-slot');
    slot.appendChild(h('div', 's1-macro-slot-bar'));
    slot.appendChild(h('div', 's1-macro-slot-bar short'));
    s1MacroSlots.appendChild(slot);
  }
  s1Clip.appendChild(s1MacroSlots);

  // Macro done view (tick + "4 inputs")
  const s1MacroDone = h('div', 's1-macro-done');
  const doneCircle = h('div', 's1-macro-done-circle');
  doneCircle.appendChild(iconCheck(84, 2.8));
  s1MacroDone.appendChild(doneCircle);
  s1MacroDone.appendChild(h('div', 's1-macro-done-label', `${brand.promise.inputs} inputs`));
  s1Clip.appendChild(s1MacroDone);

  // Micro capture layer
  const s1Micro = h('div', 's1-micro-layer');
  const s1MicroHead = h('div', 's1-micro-head');
  const s1MicroHeadL = h('div', 's1-micro-head-left');
  s1MicroHeadL.appendChild(h('span', 's1-micro-pill', brand.stations[0].num));
  s1MicroHeadL.appendChild(h('span', 's1-micro-title', brand.stations[0].name));
  s1MicroHeadL.appendChild(h('span', 's1-micro-verb', `· ${brand.stations[0].verb}`));
  s1MicroHead.appendChild(s1MicroHeadL);
  s1MicroHead.appendChild(h('span', 's1-micro-min', `${brand.stations[0].minutes} MIN`));
  s1Micro.appendChild(s1MicroHead);

  // Blank prompt box (S03)
  const s1PromptWrap = h('div', 's1-prompt-wrap');
  const s1PromptBox = h('div', 's1-prompt-box');
  s1PromptBox.appendChild(h('div', 's1-prompt-eyebrow', 'BLANK PROMPT'));
  const promptLine = h('div', 's1-prompt-line');
  const promptIcon = h('span', 's1-prompt-icon');
  promptIcon.appendChild(iconPromptCursor(26));
  promptLine.appendChild(promptIcon);
  const promptTextWrap = h('div', 's1-prompt-text-wrap');
  const promptText = h('span', 's1-prompt-text', brand.blankPrompt);
  const promptCaret = h('span', 'blink-caret');
  const strikeLine = svgEl('line', {
    x1: '0', y1: '6', x2: '1000', y2: '6',
    stroke: 'var(--slate)',
    'stroke-width': '3.5',
    'stroke-linecap': 'round',
    'stroke-dasharray': '1000',
    'stroke-dashoffset': '1000',
  });
  const strikeSvg = svgEl('svg', {
    class: 's1-prompt-strike',
    viewBox: '0 0 1000 12',
    preserveAspectRatio: 'none',
    fill: 'none',
  }, [strikeLine]);
  promptTextWrap.appendChild(promptText);
  promptTextWrap.appendChild(promptCaret);
  promptTextWrap.appendChild(strikeSvg);
  promptLine.appendChild(promptTextWrap);
  s1PromptBox.appendChild(promptLine);
  s1PromptWrap.appendChild(s1PromptBox);
  s1Micro.appendChild(s1PromptWrap);

  // 4 Empty Labelled Dashed Slots
  const s1SlotsRow = h('div', 's1-slots-row');
  const s1SlotEls = [];
  brand.inputs.forEach((inp, idx) => {
    const slot = h('div', 's1-slot');
    slot.appendChild(h('span', 's1-slot-num', `0${idx + 1}`));
    const ico = h('div', 's1-slot-icon');
    ico.appendChild(iconSlotKind(idx, 30));
    slot.appendChild(ico);
    slot.appendChild(h('div', 's1-slot-kind', inp.kind));
    s1SlotsRow.appendChild(slot);
    s1SlotEls.push(slot);
  });
  s1Micro.appendChild(s1SlotsRow);

  // 4 Detail Chip Shelves (above cards)
  const s1ChipsRow = h('div', 's1-chips-row');
  const allDetailEvents = []; // ordered flattened list across all 4 cards
  const cardChipRefs = brand.inputs.map(() => []);
  brand.inputs.forEach((inp, cardIndex) => {
    const chipSlot = h('div', 's1-chip-slot');
    inp.details.forEach((det, detailIndex) => {
      const chip = h('div', 'detail-chip', det.chip);
      chipSlot.appendChild(chip);
      const entry = {
        seqIndex: allDetailEvents.length,
        cardIndex,
        detailIndex,
        chipText: det.chip,
        chipEl: chip,
        hlRef: null,
      };
      allDetailEvents.push(entry);
      cardChipRefs[cardIndex].push(entry);
    });
    s1ChipsRow.appendChild(chipSlot);
  });
  s1Micro.appendChild(s1ChipsRow);

  // 4 Input Cards
  const s1CardsRow = h('div', 's1-cards-row');
  const s1CardEls = [];
  brand.inputs.forEach((inp, cardIndex) => {
    const card = h('div', 'input-card');
    const photoFrame = h('div', 'input-photo-frame');
    attachPhotoImg(photoFrame, inp.photo, inp.photoAlt, allImgs);
    card.appendChild(photoFrame);

    const meta = h('div', 'input-meta');
    meta.appendChild(h('span', 'input-kind', inp.kind));
    meta.appendChild(h('span', 'input-date', inp.date));
    card.appendChild(meta);

    const noteEl = h('p', 'input-note');
    const hlRefs = populateNoteWithHighlights(noteEl, inp.note, inp.details, cardIndex);
    for (const ref of hlRefs) {
      const match = allDetailEvents.find(
        e => e.cardIndex === ref.cardIndex && e.detailIndex === ref.detailIndex
      );
      if (match) match.hlRef = ref;
    }
    card.appendChild(noteEl);
    s1CardsRow.appendChild(card);
    s1CardEls.push(card);
  });
  s1Micro.appendChild(s1CardsRow);

  // Station 1 Micro Footer
  const s1MicroFoot = h('div', 's1-micro-foot');
  s1MicroFoot.appendChild(h('span', 's1-micro-brand', `${brand.brand.name} · ${brand.brand.what}`));
  const s1Status = h('div', 's1-micro-status');
  const s1PipsWrap = h('div', 's1-micro-pips');
  const s1PipEls = [];
  for (let i = 0; i < brand.inputs.length; i++) {
    const pip = h('span', 's1-micro-pip');
    s1PipsWrap.appendChild(pip);
    s1PipEls.push(pip);
  }
  const s1CountEl = h('span', 's1-micro-count', `0 / ${brand.inputs.length} INPUTS`);
  s1Status.appendChild(s1PipsWrap);
  s1Status.appendChild(s1CountEl);
  s1MicroFoot.appendChild(s1Status);
  s1Micro.appendChild(s1MicroFoot);

  s1Clip.appendChild(s1Micro);

  // --- STATION 2 INTERIOR (3x4 Matrix) ---
  const s2Clip = stationRefs[1].clip;
  const s2Layout = h('div', 's2-layout');
  const s2RowsCol = h('div', 's2-rows-col');
  const s2RowSlots = [];
  for (let r = 0; r < 4; r++) {
    const slot = h('div', 's2-row-slot');
    s2RowsCol.appendChild(slot);
    s2RowSlots.push(slot);
  }
  const s2Grid = h('div', 's2-matrix-grid');
  const s2CellsByRow = [[], [], [], []];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const cell = h('div', 's2-matrix-cell');
      cell.appendChild(h('div', 's2-cell-bar'));
      cell.appendChild(h('div', 's2-cell-bar short'));
      s2Grid.appendChild(cell);
      s2CellsByRow[r].push(cell);
    }
  }
  s2Layout.appendChild(s2RowsCol);
  s2Layout.appendChild(s2Grid);
  s2Clip.appendChild(s2Layout);

  // --- STATION 3 INTERIOR (Draft & Sharpen skeleton) ---
  const s3Clip = stationRefs[2].clip;
  const s3Layout = h('div', 's3-layout');
  const s3Queue = h('div', 's3-queue-col');
  for (let k = 0; k < 6; k++) {
    const item = h('div', 's3-queue-item');
    const dot = h('div', 's3-queue-dot');
    dot.style.background = k % 2 === 0 ? 'var(--linkedin)' : 'var(--instagram)';
    item.appendChild(dot);
    item.appendChild(h('div', 's3-queue-bar'));
    s3Queue.appendChild(item);
  }
  const s3Editors = h('div', 's3-editor-cols');
  // LinkedIn editorial card skeleton
  const s3Li = h('div', 's3-editor-card');
  const s3LiTop = h('div', 's3-editor-top');
  const s3LiDot = h('div', 's3-editor-dot');
  s3LiDot.style.background = 'var(--linkedin)';
  s3LiTop.appendChild(s3LiDot);
  s3LiTop.appendChild(h('div', 's3-editor-titlebar'));
  s3Li.appendChild(s3LiTop);
  const s3LiLines = h('div', 's3-editor-lines');
  for (const w of ['92%', '84%', '96%', '68%', '88%', '76%', '52%']) {
    const ln = h('div', 's3-editor-line');
    ln.style.width = w;
    s3LiLines.appendChild(ln);
  }
  s3Li.appendChild(s3LiLines);

  // Instagram photo + short caption card skeleton
  const s3Ig = h('div', 's3-editor-card');
  const s3IgTop = h('div', 's3-editor-top');
  const s3IgDot = h('div', 's3-editor-dot');
  s3IgDot.style.background = 'var(--instagram)';
  s3IgTop.appendChild(s3IgDot);
  s3IgTop.appendChild(h('div', 's3-editor-titlebar'));
  s3Ig.appendChild(s3IgTop);
  s3Ig.appendChild(h('div', 's3-editor-media'));
  const s3IgLines = h('div', 's3-editor-lines');
  for (const w of ['86%', '62%']) {
    const ln = h('div', 's3-editor-line');
    ln.style.width = w;
    s3IgLines.appendChild(ln);
  }
  s3Ig.appendChild(s3IgLines);
  s3Editors.appendChild(s3Li);
  s3Editors.appendChild(s3Ig);
  s3Layout.appendChild(s3Queue);
  s3Layout.appendChild(s3Editors);
  s3Clip.appendChild(s3Layout);

  // --- STATION 4 INTERIOR (Two Empty Lanes: LinkedIn & Instagram) ---
  const s4Clip = stationRefs[3].clip;
  const s4Layout = h('div', 's4-layout');
  const laneColors = ['var(--linkedin)', 'var(--instagram)'];
  for (let l = 0; l < 2; l++) {
    const lane = h('div', 's4-lane');
    const badge = h('div', 's4-lane-badge');
    const dot = h('div', 's4-lane-dot');
    dot.style.background = laneColors[l];
    badge.appendChild(dot);
    lane.appendChild(badge);
    const slots = h('div', 's4-lane-slots');
    for (let s = 0; s < 12; s++) {
      slots.appendChild(h('div', 's4-slot'));
    }
    lane.appendChild(slots);
    s4Layout.appendChild(lane);
  }
  s4Clip.appendChild(s4Layout);

  // --- TRAVELING THUMBNAIL CARDS (S04 rail transfer Station 1 -> Station 2) ---
  const travelLayer = h('div', 'travel-layer');
  const travelCards = brand.inputs.map((inp) => {
    const tc = h('div', 'travel-card');
    const pf = h('div', 'travel-card-photo');
    attachPhotoImg(pf, inp.photo, inp.photoAlt, allImgs);
    tc.appendChild(pf);
    const bars = h('div', 'travel-card-bars');
    bars.appendChild(h('div', 'travel-card-bar dark'));
    bars.appendChild(h('div', 'travel-card-bar'));
    bars.appendChild(h('div', 'travel-card-bar short'));
    tc.appendChild(bars);
    travelLayer.appendChild(tc);
    return tc;
  });
  workbenchEl.appendChild(travelLayer);

  // =========================================================================
  // 3. S01 CHAOS LAYER (lives in #world centered on workbench center 3180,405)
  // =========================================================================
  // Studio eyebrow pill
  const s01Eyebrow = h('div', 's01-eyebrow');
  s01Eyebrow.appendChild(h('span', 's01-eyebrow-dot'));
  s01Eyebrow.appendChild(h('span', '', `${brand.brand.name} · ${brand.before.calendar.month}`));
  s01El.appendChild(s01Eyebrow);

  // Hero Time Chip cluster: [Clock + 3h 10m] -> [1 post]
  const timeCluster = h('div', 's01-time-cluster');
  const timeCard = h('div', 's01-time-card');
  const clockWrap = h('div', 's01-clock-wrap');
  const clockParts = heroClockSvg(96);
  clockWrap.appendChild(clockParts.svg);
  const timeDigits = h('div', 's01-time-digits');
  const timeHours = h('span', '', '0h');
  const timeMins = h('span', '', '00m');
  timeDigits.appendChild(timeHours);
  timeDigits.appendChild(timeMins);
  timeCard.appendChild(clockWrap);
  timeCard.appendChild(timeDigits);

  const arrowSlot = h('div', 's01-arrow-slot');
  const heroArrow = heroArrowSvg();
  arrowSlot.appendChild(heroArrow.svg);

  const postCard = h('div', 's01-post-card');
  const postChan = h('div', 's01-post-channel');
  postChan.appendChild(h('span', 'channel-dot linkedin'));
  postChan.appendChild(h('span', '', brand.before.draft.channel));
  const postResult = h('div', 's01-post-result', brand.before.timeChip.result);
  postCard.appendChild(postChan);
  postCard.appendChild(postResult);

  timeCluster.appendChild(timeCard);
  timeCluster.appendChild(arrowSlot);
  timeCluster.appendChild(postCard);
  s01El.appendChild(timeCluster);

  // 11 Tab Pills + Counter
  const tabsCounter = h('div', 's01-tabs-counter', `0 TABS`);
  s01El.appendChild(tabsCounter);

  const tabIcons = [iconSearch, iconGlobe, iconDoc];
  const tabEls = brand.before.tabs.map((label, idx) => {
    const pill = h('div', 's01-tab-pill');
    const ico = h('span', 's01-tab-icon');
    ico.appendChild(tabIcons[idx % tabIcons.length](18));
    const lbl = h('span', 's01-tab-label', label);
    const ghostBar = h('span', 's01-tab-ghost-bar');
    pill.appendChild(ico);
    pill.appendChild(lbl);
    pill.appendChild(ghostBar);
    const lay = TAB_LAYOUT[idx] || { sx: 100, sy: 440 + idx * 42, rot: 0, z: idx + 1 };
    pill.style.zIndex = String(lay.z);
    s01El.appendChild(pill);
    return { pill, ico, lbl, ghostBar, layout: lay };
  });

  // Blank Draft Card (morphs into Station 3 in S02)
  const draftCard = h('div', 's01-draft-card');
  draftCard.style.zIndex = '14';
  const draftGhost = h('div', 's01-morph-ghost s01-draft-ghost');
  for (let c = 0; c < 3; c++) {
    const col = h('div', 's01-ghost-col');
    for (let r = 0; r < (c === 0 ? 5 : 4); r++) {
      col.appendChild(h('div', r % 2 === 1 ? 's01-ghost-bar short' : 's01-ghost-bar'));
    }
    draftGhost.appendChild(col);
  }
  draftCard.appendChild(draftGhost);
  const draftInner = h('div', 's01-draft-inner');
  const draftHead = h('div', 's01-draft-head');
  const draftChan = h('div', 's01-draft-chan');
  draftChan.appendChild(h('span', 'channel-dot linkedin'));
  draftChan.appendChild(h('span', '', brand.before.draft.channel));
  draftHead.appendChild(draftChan);
  draftHead.appendChild(h('span', 's01-draft-badge', 'DRAFT'));
  const draftBody = h('div', 's01-draft-body');
  draftBody.appendChild(h('div', 's01-draft-title', brand.before.draft.title));
  const draftEditor = h('div', 's01-draft-editor');
  const draftCaret = h('span', 'blink-caret');
  draftEditor.appendChild(draftCaret);
  draftEditor.appendChild(h('span', '', brand.before.draft.placeholder));
  draftBody.appendChild(draftEditor);
  const draftFoot = h('div', 's01-draft-foot');
  draftFoot.appendChild(h('span', 's01-draft-words', '0 WORDS'));
  const draftLines = h('div', 's01-draft-lines');
  for (const w of [28, 20, 24]) {
    const b = h('span', 's01-draft-line-bar');
    b.style.width = `${w}px`;
    draftLines.appendChild(b);
  }
  draftFoot.appendChild(draftLines);
  draftInner.appendChild(draftHead);
  draftInner.appendChild(draftBody);
  draftInner.appendChild(draftFoot);
  draftCard.appendChild(draftInner);
  s01El.appendChild(draftCard);

  // January 2027 Calendar Card (morphs into Station 4 in S02)
  const calData = buildCalendarData(brand.before.calendar);
  const calCard = h('div', 's01-cal-card');
  calCard.style.zIndex = '15';
  const calGhost = h('div', 's01-morph-ghost s01-cal-ghost');
  for (const colColor of ['var(--linkedin)', 'var(--instagram)']) {
    const lane = h('div', 's01-ghost-lane');
    const dot = h('div', 's01-ghost-dot');
    dot.style.background = colColor;
    lane.appendChild(dot);
    const grid = h('div', 's01-ghost-grid');
    for (let k = 0; k < 12; k++) grid.appendChild(h('div', 's01-ghost-cell'));
    lane.appendChild(grid);
    calGhost.appendChild(lane);
  }
  calCard.appendChild(calGhost);
  const calInner = h('div', 's01-cal-inner');
  const calHead = h('div', 's01-cal-head');
  const calMonthWrap = h('div', 's01-cal-month-wrap');
  calMonthWrap.appendChild(iconCalendar(22));
  calMonthWrap.appendChild(h('span', 's01-cal-month', brand.before.calendar.month));
  calHead.appendChild(calMonthWrap);
  calHead.appendChild(
    h('span', 's01-cal-count', `${(brand.before.calendar.posted || []).length} POSTS`)
  );
  calInner.appendChild(calHead);

  const dowRow = h('div', 's01-cal-dow-row');
  const dowGrid = h('div', 's01-cal-dow-grid');
  for (const letter of calData.headers) {
    dowGrid.appendChild(h('span', 's01-cal-dow', letter));
  }
  dowRow.appendChild(dowGrid);
  calInner.appendChild(dowRow);

  const weeksWrap = h('div', 's01-cal-weeks');
  const deadWeekRefs = [];
  calData.weeks.forEach((wk, wkIdx) => {
    const row = h('div', 's01-cal-week');
    const daysEl = h('div', 's01-cal-days');

    let hatchEl = null;
    let zeroBadge = null;
    if (wk.deadIdx >= 0) {
      const patId = `cal-hatch-${wkIdx}`;
      const pat = svgEl('pattern', {
        id: patId, width: '12', height: '12',
        patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)',
      }, [
        svgEl('rect', { width: '12', height: '12', fill: '#F0EFE9' }),
        svgEl('line', { x1: '0', y1: '0', x2: '0', y2: '12', stroke: '#D4D1C7', 'stroke-width': '2.4' }),
      ]);
      hatchEl = svgEl('svg', {
        class: 's01-cal-hatch', viewBox: '0 0 378 62', preserveAspectRatio: 'none',
      }, [
        svgEl('defs', {}, [pat]),
        svgEl('rect', { x: '0', y: '0', width: '378', height: '62', rx: '10', fill: `url(#${patId})` }),
        svgEl('rect', { x: '0.75', y: '0.75', width: '376.5', height: '60.5', rx: '10', fill: 'none', stroke: '#DFDDD4', 'stroke-width': '1.5' }),
      ]);
      hatchEl.style.clipPath = 'inset(0 100% 0 0)';
      daysEl.appendChild(hatchEl);
    }

    const dayNumEls = [];
    for (const d of wk.days) {
      const cell = h('div', 's01-cal-day');
      if (d !== null) {
        const isPosted = calData.postedSet.has(d);
        if (isPosted) cell.classList.add('is-posted');
        const num = h('span', 's01-cal-day-num', String(d));
        cell.appendChild(num);
        dayNumEls.push(num);
        if (isPosted) cell.appendChild(h('span', 's01-cal-post-dot'));
      }
      daysEl.appendChild(cell);
    }
    row.appendChild(daysEl);

    if (wk.deadIdx >= 0) {
      zeroBadge = h('span', 's01-cal-zero-badge', '0 POSTS');
      row.appendChild(zeroBadge);
      deadWeekRefs.push({ deadIdx: wk.deadIdx, hatchEl, zeroBadge, dayNumEls });
    }
    weeksWrap.appendChild(row);
  });
  deadWeekRefs.sort((a, b) => a.deadIdx - b.deadIdx);
  calInner.appendChild(weeksWrap);
  calCard.appendChild(calInner);
  s01El.appendChild(calCard);

  return {
    stageEl,
    worldEl,
    workbenchEl,
    s01El,
    hudEl,
    allImgs,
    hud: {
      header: hudHeader,
      heroWrap: hudHeroWrap,
      heroTitle: hudHeroTitle,
      promise: hudPromise,
      track: hudTrack,
      trackSegs,
      readoutElapsed,
    },
    workbench: {
      macroHeaders,
      macroFooter,
      railsSvg,
      railRefs,
      stations: stationRefs,
      s1MacroSlots,
      s1MacroDone,
      s1Micro,
      s1PromptWrap,
      s1PromptBox,
      promptCaret,
      strikeLine,
      s1SlotEls,
      s1CardEls,
      s1PipEls,
      s1CountEl,
      allDetailEvents,
      s2RowSlots,
      s2CellsByRow,
      travelCards,
    },
    s01: {
      eyebrow: s01Eyebrow,
      timeCluster,
      timeCard,
      clockParts,
      timeDigits,
      timeHours,
      timeMins,
      arrowSlot,
      heroArrow,
      postCard,
      tabsCounter,
      tabEls,
      draftCard,
      draftInner,
      draftGhost,
      draftCaret,
      calCard,
      calInner,
      calGhost,
      deadWeekRefs,
      spentTarget: parseSpentTime(brand.before.timeChip.spent),
    },
  };
}
