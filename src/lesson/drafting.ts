// The drafting skin (Lesson.skin "drafting"; showcases/homes/PLAN.md): the atlas chrome redrawn as a drafting sheet, so
// what is pressed reads as part of the drawing, not a website round it. Cream paper with a ruled border and registration
// ticks; the top bar becomes the sheet's title block in the bottom right corner (the wordmark, a line under it, the
// sheet index of the stages, the two calls to action); a step's card is its caption at the top left; chips and figures
// sit in a schedule at the bottom left; stations are numbered marks on the drawing that open a stage; knobs are handles
// drawn on the picture as dimension lines (atlas.ts) instead of a play bar. Terracotta for labels, leaders and what is
// active. Only a lesson with skin "drafting" (and chrome "atlas") wears it.
export const DRAFTING_CSS = `
.stage.atlas.drafting { --paper: #F4F1E8; --paper2: #F9F7F1; --pencil: #8F897E; --rule: #2F2B27; --terra: #9B4A33; --terra-soft: rgba(155, 74, 51, .09); --hair: rgba(47, 43, 39, .55);
  --font: "Lesson Inter", Inter, -apple-system, system-ui, sans-serif; background: var(--paper); border-radius: 0; box-shadow: none; }
.stage.atlas.drafting .view { background: var(--paper); border-radius: 0; }
/* the sheet: a ruled border 14 px in, registration ticks at its corners and midpoints */
.stage.atlas.drafting .view::after { content: ''; position: absolute; inset: 14px; z-index: 3; pointer-events: none; border: 1px solid var(--hair);
  background:
    linear-gradient(var(--rule), var(--rule)) 50% 0 / 1px 10px no-repeat, linear-gradient(var(--rule), var(--rule)) 50% 100% / 1px 10px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 0 50% / 10px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 100% 50% / 10px 1px no-repeat; }
.stage.atlas.drafting .view::before { content: ''; position: absolute; inset: 6px; z-index: 3; pointer-events: none;
  background:
    linear-gradient(var(--rule), var(--rule)) 0 8px / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 8px 0 / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 100% 8px / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) calc(100% - 8px) 0 / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 0 calc(100% - 8px) / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 8px 100% / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 100% calc(100% - 8px) / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) calc(100% - 8px) 100% / 1px 17px no-repeat; }

/* ---- the title block: the sheet's own, in its bottom right corner ---- */
.stage.atlas.drafting .head { left: auto; right: 28px; top: auto; bottom: 28px; width: 404px; height: auto; padding: 0; gap: 0; display: grid; grid-template-columns: 1fr auto;
  grid-template-areas: "mark tag" "acts acts" "foot foot"; align-items: stretch; border-radius: 0; border: 1px solid var(--hair); background: rgba(249, 247, 241, .96);
  -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); }
.stage.atlas.drafting .head > :not(.wordmark):not(.tagline):not(.top-actions):not(.title):not(.tb-foot) { display: none !important; }
/* (the title block: the modes only, as the wordmark over the calls to action, the scale and the units; the chapters went to the route) */
.stage.atlas.drafting .top-actions { border-top: 1px solid var(--hair); }
/* the title block's foot: the drawing's stamp (press it: the blueprint) and the sound switch */
.stage.atlas.drafting .tb-foot { grid-area: foot; display: grid; grid-template-columns: 1fr 1fr; border-top: 1px solid var(--hair); }
.stage.atlas.drafting .tb-foot button { height: 30px; padding: 0 14px; border: 0; border-radius: 0; background: none; text-align: left; font: 500 9px/1 var(--font); letter-spacing: .18em; text-transform: uppercase; color: #6B645A; cursor: pointer; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .tb-foot button + button { border-left: 1px solid var(--hair); }
.stage.atlas.drafting .tb-foot button:hover { background: rgba(47, 43, 39, .05); color: var(--rule); }
.stage.atlas.drafting .tb-stamp { position: relative; }
.stage.atlas.drafting .tb-stamp::before { content: ''; position: absolute; left: 8px; right: 8px; top: 6px; bottom: 6px; border: 1px dashed rgba(47, 43, 39, .3); pointer-events: none; }
.stage.atlas.drafting .tb-stamp[aria-pressed="true"] { color: var(--terra); }
.stage.atlas.drafting .tb-units { display: grid; grid-template-columns: 1fr 1fr; border-left: 1px solid var(--hair); }
.stage.atlas.drafting .tb-units button { position: relative; padding: 0 0 0 12px; letter-spacing: .14em; }
.stage.atlas.drafting .tb-units button + button { border-left: 1px solid rgba(47, 43, 39, .25); }
.stage.atlas.drafting .tb-units button[aria-checked="true"] { font-weight: 700; color: var(--terra); background: var(--terra-soft); }
.stage.atlas.drafting .tb-sound b { font-weight: 700; color: var(--rule); }
.stage.atlas.drafting .tb-sound[aria-pressed="true"] b { color: var(--terra); }
.stage.atlas.drafting .wordmark { grid-area: mark; align-self: center; padding: 11px 14px 10px; font: 600 11px/1 var(--font); letter-spacing: .24em; color: var(--rule); }
.stage.atlas.drafting .wordmark span { font-weight: 600; }
.stage.atlas.drafting .tagline { grid-area: tag; align-self: center; margin: 0; padding: 11px 14px 10px; font: 400 10px/1 var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--pencil); }
/* ---- the route, at the sheet's top left: every way to go in one bar. Back, the chapters, next (named for where it goes);
   under them, the chapter's own parts. Nothing else on the sheet moves you on (the title block keeps the modes) ---- */
.stage.atlas.drafting .route { position: absolute; z-index: 6; left: 30px; top: 30px; display: grid; grid-template-columns: auto auto auto; grid-template-areas: "back nav next" "parts parts parts";
  column-gap: 6px; row-gap: 8px; justify-items: start; align-items: stretch; }
.stage.atlas.drafting .route[hidden], .stage.atlas.drafting .route .parts[hidden] { display: none; }
.stage.atlas.drafting .route .nav { grid-area: nav; flex: none; display: flex; justify-content: flex-start; gap: 0; height: 38px; box-sizing: border-box; border: 1px solid var(--hair); background: rgba(249, 247, 241, .96); box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); }
.stage.atlas.drafting .route .nav button { height: 36px; min-height: 0; min-width: 86px; padding: 11px 12px 0 10px; display: flex; flex-direction: row; align-items: baseline; gap: 7px;
  border: 0; border-left: 1px solid rgba(47, 43, 39, .25); border-radius: 0; background: none; color: var(--rule); text-align: left; cursor: pointer; transition: background 150ms; }
.stage.atlas.drafting .route .nav button:first-child { border-left: 0; }
.stage.atlas.drafting .route .nav button + button::before { display: none; }
.stage.atlas.drafting .route .nav button b { font: 300 15px/1 var(--font); letter-spacing: -.01em; color: #6B655C; }
.stage.atlas.drafting .route .nav button span { font: 600 9.5px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: #5A544C; }
.stage.atlas.drafting .route .nav button:hover:not(:disabled) { background: rgba(47, 43, 39, .05); }
.stage.atlas.drafting .route .nav button[aria-current="page"] { background: var(--terra-soft); box-shadow: inset 0 -2px 0 var(--terra); }
.stage.atlas.drafting .route .nav button[aria-current="page"] b, .stage.atlas.drafting .route .nav button[aria-current="page"] span { color: var(--terra); }
.stage.atlas.drafting .route .nav button[aria-current="page"]::after { display: none; }
/* (a tab with no number, the whole sheet at the route's end: its words as the others', a small sheet of four panels before them) */
.stage.atlas.drafting .route .nav button:not(:has(b)) { padding-top: 4px; align-items: center; gap: 8px; font: 600 9.5px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: #5A544C; }
.stage.atlas.drafting .route .nav button:not(:has(b))::before { content: ''; display: block; position: static; flex: none; width: 11px; height: 11px; box-sizing: border-box; border: 1px solid currentColor; background: none;
  background-image: linear-gradient(currentColor, currentColor), linear-gradient(currentColor, currentColor); background-size: 1px 100%, 100% 1px; background-position: 50% 0, 0 50%; background-repeat: no-repeat; opacity: .8; }
.stage.atlas.drafting .route .nav button:not(:has(b))[aria-current="page"] { color: var(--terra); }
.stage.atlas.drafting.blueprint .route .nav button:not(:has(b)) { color: #DCE7F3; }
.stage.atlas.drafting.narrow .route .nav button:not(:has(b)) { font-size: 0; }
.stage.atlas.drafting .rback { grid-area: back; box-sizing: border-box; width: 38px; height: 38px; padding: 0; border: 1px solid var(--hair); border-radius: 0; background: rgba(249, 247, 241, .96); box-shadow: 3px 3px 0 rgba(47, 43, 39, .07);
  font: 400 16px/1 var(--font); color: var(--rule); cursor: pointer; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .rback:hover:not(:disabled) { background: #FBFAF7; color: var(--terra); }
.stage.atlas.drafting .rback:disabled { color: rgba(47, 43, 39, .28); cursor: default; }
.stage.atlas.drafting .rnext { grid-area: next; box-sizing: border-box; width: 228px; height: 38px; padding: 3px 14px 0; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; column-gap: 10px;
  border: 1px solid var(--terra); border-radius: 0; background: var(--terra); color: #FBF8F3; text-align: left; cursor: pointer; box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); transition: background 150ms, border-color 150ms; }
.stage.atlas.drafting .rnext em { font: 600 9px/1 var(--font); font-style: normal; letter-spacing: .2em; text-transform: uppercase; opacity: .8; }
.stage.atlas.drafting .rnext b { font: 600 10px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stage.atlas.drafting .rnext span { font: 400 16px/1 var(--font); transition: transform 150ms; }
.stage.atlas.drafting .rnext:hover:not(:disabled) { background: var(--rule); border-color: var(--rule); }
.stage.atlas.drafting .rnext:hover:not(:disabled) span { transform: translateX(3px); }
.stage.atlas.drafting .rnext:disabled { opacity: .35; cursor: default; }
.stage.atlas.drafting .route .parts { grid-area: parts; display: flex; align-items: stretch; height: 30px; box-sizing: border-box; border: 1px solid var(--hair); background: rgba(249, 247, 241, .94); }
.stage.atlas.drafting .route .parts button { height: 28px; padding: 0 12px; border: 0; border-left: 1px solid rgba(47, 43, 39, .22); border-radius: 0; background: none; font: 600 9.5px/1 var(--font); letter-spacing: .16em; text-transform: uppercase;
  color: #6B645A; cursor: pointer; white-space: nowrap; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .route .parts button:first-child { border-left: 0; }
.stage.atlas.drafting .route .parts button:hover { background: rgba(47, 43, 39, .05); color: var(--rule); }
.stage.atlas.drafting .route .parts button[aria-pressed="true"] { color: var(--terra); background: var(--terra-soft); box-shadow: inset 0 -2px 0 var(--terra); }
.stage.atlas.drafting.blueprint .route .nav, .stage.atlas.drafting.blueprint .rback, .stage.atlas.drafting.blueprint .route .parts { background: rgba(24, 58, 102, .94); color: #F2F6FB; box-shadow: 0 0 0 1px rgba(235, 243, 252, .55); }
.stage.atlas.drafting.blueprint .route .nav button b, .stage.atlas.drafting.blueprint .route .nav button span, .stage.atlas.drafting.blueprint .route .parts button { color: #DCE7F3; }
.stage.atlas.drafting.blueprint .rnext { color: #1F4677; }
.stage.atlas.drafting.blueprint .rnext:hover:not(:disabled) { background: #DCE7F3; border-color: #DCE7F3; }
.stage.atlas.drafting .top-actions { grid-area: acts; display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.stage.atlas.drafting .top-actions button { height: 36px; padding: 0 14px; border: 0; border-radius: 0; text-align: left; font: 600 10px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; cursor: pointer; transition: background 150ms; }
.stage.atlas.drafting .top-actions button + button { border-left: 1px solid var(--hair); }
.stage.atlas.drafting .top-actions .dark { background: none; color: var(--terra); }
/* (no arrow on pricing: it opens a form here, it goes nowhere; arrows are the route's) */
.stage.atlas.drafting .top-actions .outline { background: none; color: var(--rule); }
.stage.atlas.drafting .top-actions .outline::after { content: ' ▸'; font-size: 9px; }
.stage.atlas.drafting .top-actions button:hover { transform: none; box-shadow: none; background: rgba(47, 43, 39, .05); }

/* ---- a stage's caption, top left, and the way back to the whole sheet over it ---- */
.stage.atlas.drafting .view .card { left: 34px; top: 84px; width: 360px; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; text-shadow: 0 0 5px var(--paper), 0 0 10px var(--paper), 0 0 16px var(--paper); }
.stage.atlas.drafting:has(.route.with-parts:not([hidden])) .view .card { top: 122px; }
.stage.atlas.drafting .card h3 { margin: 0 0 8px; font: 600 10.5px/14px var(--font); letter-spacing: .22em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .card p { margin: 0; font: 400 14px/21px var(--font); color: #4A453F; }
.stage.atlas.drafting .card p b { display: block; margin-bottom: 7px; font: 300 27px/32px var(--font); letter-spacing: -.012em; color: var(--rule); }
.stage.atlas.drafting .backchip { left: 30px; top: 30px; height: 28px; padding: 0 12px; border: 1px solid var(--hair); border-radius: 0; background: rgba(249, 247, 241, .92);
  -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; font: 600 9.5px/1 var(--font); letter-spacing: .18em; text-transform: uppercase; color: var(--rule); }
.stage.atlas.drafting .backchip:hover { transform: none; background: #FBFAF7; }

/* the switcher between a stage and its close-up: two tabs beside the way back */
.stage.atlas.drafting .switcher { left: 200px; top: 30px; right: auto; width: auto; height: 28px; padding: 0; display: flex; align-items: stretch; gap: 0; border: 1px solid var(--hair); border-radius: 0;
  background: rgba(249, 247, 241, .92); -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
.stage.atlas.drafting .switcher .k { display: none; }
.stage.atlas.drafting .switcher .row { display: flex; gap: 0; }
.stage.atlas.drafting .switcher button { height: 26px; padding: 0 12px; border: 0; border-left: 1px solid rgba(47, 43, 39, .25); border-radius: 0; background: none; font: 600 9.5px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--pencil); cursor: pointer; }
.stage.atlas.drafting .switcher button:first-child { border-left: 0; }
.stage.atlas.drafting .switcher button[aria-pressed="true"] { color: var(--terra); background: var(--terra-soft); }
/* the big stations of the whole sheet read as the drawings' headings */
/* (no box behind any of them: the words on the paper, as the sheet's own headings; a soft halo of paper where they cross the drawing) */
.stage.atlas.drafting .station:has(.st) { padding: 4px 18px 6px 4px; border-color: transparent; background: none; box-shadow: none; text-shadow: 0 0 4px var(--paper), 0 0 8px var(--paper), 0 0 14px var(--paper); }
.stage.atlas.drafting .station:has(.st) b { width: 42px; height: 42px; font-size: 17px; }
.stage.atlas.drafting .station:has(.st) .sn { font: 300 24px/28px var(--font); letter-spacing: .02em; }
.stage.atlas.drafting .station:has(.st):hover { background: none; border-color: transparent; }
.stage.atlas.drafting .station:has(.st):hover .sn { color: var(--terra); }

/* ---- the schedule, bottom left: figures over the choices, as a drawing's table ---- */
.stage.atlas.drafting .counters, .stage.atlas.drafting .chipcard { left: 30px; top: auto; bottom: 28px; padding: 0; border: 1px solid var(--hair); border-radius: 0; background: rgba(249, 247, 241, .96);
  -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); overflow: visible; }
.stage.atlas.drafting .counters .nums { display: grid; grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(92px, auto); padding: 0; background: none; border-bottom: 1px solid var(--hair); }
.stage.atlas.drafting .counters .row { padding: 9px 14px 10px; border-left: 1px solid rgba(47, 43, 39, .22); }
.stage.atlas.drafting .counters .row:first-child { border-left: 0; }
.stage.atlas.drafting .counters .num { font: 300 21px/24px var(--font); letter-spacing: -.01em; color: var(--rule); }
.stage.atlas.drafting .counters .lab { font: 600 8.5px/12px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--pencil); }
.stage.atlas.drafting .counters .extra { padding: 0; }
.stage.atlas.drafting .chips { display: flex; align-items: stretch; flex-wrap: nowrap; gap: 0; padding: 0; border-top: 1px solid rgba(47, 43, 39, .18); }
.stage.atlas.drafting .chipcard .chips:first-child, .stage.atlas.drafting .counters .extra .chips:first-child { border-top: 0; }
.stage.atlas.drafting .chipcard .chips-label, .stage.atlas.drafting .counters .extra .chips-label { display: block; flex: none; width: 98px; padding: 11px 0 0 14px; font: 600 8.5px/12px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--pencil); }
.stage.atlas.drafting .chips button, .stage.atlas.drafting .counters .extra .chips button, .stage.atlas.drafting .chipcard .chips button { height: 34px; padding: 0 11px; border: 0; border-radius: 0; background: none;
  font: 400 12.5px/1 var(--font); color: #4A453F; cursor: pointer; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .chips button:hover { background: rgba(47, 43, 39, .04); }
.stage.atlas.drafting .chips button[aria-checked="true"], .stage.atlas.drafting .counters .extra .chips button[aria-checked="true"], .stage.atlas.drafting .chipcard .chips button[aria-checked="true"] {
  position: relative; background: none; color: var(--terra); box-shadow: none; border-color: transparent; }
.stage.atlas.drafting .chips button[aria-checked="true"]::after { content: ''; position: absolute; left: 2px; right: 2px; top: 6px; bottom: 6px; border: 1px solid var(--terra); border-radius: 50%; pointer-events: none; }

/* ---- stations: numbered marks on the drawing that open a stage ---- */
.stage.atlas.drafting .station { position: absolute; z-index: 4; transform: translate(-50%, -50%); display: grid; grid-template-columns: auto auto; grid-template-areas: "n name" "n tip"; align-items: center;
  column-gap: 11px; row-gap: 2px; padding: 8px 16px 9px 8px; border: 1px solid var(--hair); border-radius: 0; background: rgba(249, 247, 241, .95); color: var(--rule); text-align: left;
  pointer-events: auto; cursor: pointer; box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); transition: transform 160ms, background 160ms; }
.stage.atlas.drafting .station b { grid-area: n; width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--terra); display: grid; place-items: center; font: 400 14px/1 var(--font); color: var(--terra); transition: background 160ms, color 160ms; }
.stage.atlas.drafting .station .sn { grid-area: name; font: 600 11px/14px var(--font); letter-spacing: .2em; text-transform: uppercase; }
.stage.atlas.drafting .station .sn::after { content: '  →'; white-space: pre; color: var(--terra); }
.stage.atlas.drafting .station .st { grid-area: tip; font: 400 12px/16px var(--font); color: #5A544C; white-space: nowrap; }
.stage.atlas.drafting .station:hover { transform: translate(-50%, calc(-50% - 2px)); background: #FBFAF7; }
.stage.atlas.drafting .station:hover b { background: var(--terra); color: #FBF8F3; }
.stage.atlas.drafting .station:focus-visible { outline: 2px solid var(--terra); outline-offset: 3px; }
.stage.atlas.drafting .station.here { cursor: default; }
.stage.atlas.drafting .station.here .sn::after { content: ''; }

/* the compact stations (the next stage, a detail): no box, the circle and the name on the paper; a detail's circle
   lettered, as a drawing's detail marker */
.stage.atlas.drafting .station:not(:has(.st)) { grid-template-areas: "n name"; padding: 3px 8px 3px 3px; border-color: transparent; background: none; box-shadow: none; column-gap: 9px; text-shadow: 0 0 3px var(--paper), 0 0 6px var(--paper), 0 0 10px var(--paper); }
.stage.atlas.drafting .station:not(:has(.st)):hover { background: none; border-color: transparent; }
.stage.atlas.drafting .station:not(:has(.st)):hover .sn { color: var(--terra); }
.stage.atlas.drafting .station:not(:has(.st)):not(:hover) b { background: rgba(249, 247, 241, .94); }
.stage.atlas.drafting .station:not(:has(.st)) b { width: 30px; height: 30px; font-size: 12.5px; }
.stage.atlas.drafting .station.detail b { font: 600 13px/1 var(--font); border-width: 1.5px; background: rgba(249, 247, 241, .9); }
.stage.atlas.drafting .station.edge { z-index: 5; }

/* ---- handles: knobs drawn on the picture as dimension lines ---- */
.stage.atlas.drafting .handle { position: absolute; left: 0; top: 0; width: 0; height: 0; z-index: 4; pointer-events: none; }
.stage.atlas.drafting .atlas-layer .hd-track { fill: none; stroke: var(--terra); stroke-width: 1; }
.stage.atlas.drafting .hd-hit { position: absolute; height: 28px; margin-top: -14px; transform-origin: 0 50%; pointer-events: auto; cursor: pointer; }
.stage.atlas.drafting .hd-k { position: absolute; width: 20px; height: 20px; margin: -10px 0 0 -10px; padding: 0; border: 0; border-radius: 50%; background: var(--terra);
  box-shadow: 0 0 0 4px rgba(249, 247, 241, .96), 0 0 0 5px rgba(155, 74, 51, .5), 0 3px 10px rgba(47, 43, 39, .18); cursor: grab; pointer-events: auto; transition: transform 120ms; }
.stage.atlas.drafting .hd-k::after { content: ''; position: absolute; inset: 7px; border-radius: 50%; background: #FBF8F3; }
.stage.atlas.drafting .hd-k:hover { transform: scale(1.1); }
.stage.atlas.drafting .handle.drag .hd-k { cursor: grabbing; transform: scale(1.16); }
.stage.atlas.drafting .hd-k:focus-visible { outline: 2px solid var(--terra); outline-offset: 6px; }
.stage.atlas.drafting .hd-l { position: absolute; transform: translate(-50%, -50%); padding: 2px 4px; background: rgba(244, 241, 232, .78); font: 600 9.5px/12px var(--font); letter-spacing: .14em;
  text-transform: uppercase; color: #6B645A; white-space: nowrap; pointer-events: auto; cursor: pointer; }
.stage.atlas.drafting .hd-l[data-side="right"] { transform: translate(0, -50%); }
.stage.atlas.drafting .hd-l[data-side="left"] { transform: translate(-100%, -50%); }
.stage.atlas.drafting .hd-l[data-side="above"] { transform: translate(-50%, -100%); }
.stage.atlas.drafting .hd-l[data-side="below"] { transform: translate(-50%, 0); }
.stage.atlas.drafting .hd-l.sel { color: var(--terra); }
.stage.atlas.drafting .hd-l:hover { color: var(--rule); }
.stage.atlas.drafting .hd-t { position: absolute; transform: translate(-50%, -50%); padding: 2px 5px; background: rgba(244, 241, 232, .86); font: 700 10px/12px var(--font); letter-spacing: .22em;
  text-transform: uppercase; color: var(--terra); white-space: nowrap; }
.stage.atlas.drafting .hd-t[data-side="left"] { transform: translate(-100%, -50%); }
.stage.atlas.drafting .hd-t[data-side="right"] { transform: translate(0, -50%); }
.stage.atlas.drafting .hd-t[data-side="above"] { transform: translate(-50%, -100%); }
.stage.atlas.drafting .hd-t[data-side="below"] { transform: translate(-50%, 0); }

/* ---- callouts: terracotta small caps on the paper, a hairline leader, a small ring on the part ---- */
.stage.atlas.drafting .callout { transform: translate(0, -50%); padding: 2px 4px; border-radius: 0; background: rgba(244, 241, 232, .72); -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none;
  font: 500 11px/15px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--terra); text-align: left; white-space: nowrap; }
.stage.atlas.drafting .callout:hover, .stage.atlas.drafting .callout.hot { box-shadow: inset 0 -1.5px 0 var(--terra); }
.stage.atlas.drafting .callout-dot { width: 6px; height: 6px; margin: -3px 0 0 -3px; background: var(--paper); box-shadow: 0 0 0 1.2px var(--terra); }
.stage.atlas.drafting .atlas-layer .lead, .stage.atlas.drafting .atlas-layer .lead.amber { stroke: var(--terra); stroke-width: 1; stroke-dasharray: 2 3; }
.stage.atlas.drafting .atlas-layer .lead.hot { stroke-width: 1.4; stroke-dasharray: none; }

/* ---- the opening: the title large on the paper at the left, the picture washed back to paper under it ---- */
.stage.atlas.drafting .opening-wash { position: absolute; inset: 0; z-index: 2; pointer-events: none;
  background: linear-gradient(90deg, var(--paper) 0%, var(--paper) 27%, rgba(244, 241, 232, .93) 35%, rgba(244, 241, 232, .66) 42%, rgba(244, 241, 232, .26) 50%, rgba(244, 241, 232, 0) 57%); transition: opacity 500ms; }
.stage.atlas.drafting .opening-wash i { position: absolute; width: 15px; height: 15px; opacity: .55;
  background: linear-gradient(var(--rule), var(--rule)) 50% 0 / 1px 100% no-repeat, linear-gradient(var(--rule), var(--rule)) 0 50% / 100% 1px no-repeat; }
.stage.atlas.drafting .opening-wash i:nth-child(1) { left: 4.3%; top: 13.2%; } .stage.atlas.drafting .opening-wash i:nth-child(2) { left: 35.2%; top: 13.2%; }
.stage.atlas.drafting .opening-wash i:nth-child(3) { left: 4.3%; top: 49.6%; } .stage.atlas.drafting .opening-wash i:nth-child(4) { left: 41%; top: 49.6%; } .stage.atlas.drafting .opening-wash i:nth-child(5) { left: 54.2%; top: 1.6%; }
.stage.atlas.drafting .opening { position: absolute; z-index: 5; left: 6.1%; top: 50%; transform: translateY(-54%); width: 470px; color: var(--rule); }
.stage.atlas.drafting .opening .ok { margin: 0 0 14px; font: 500 13px/16px var(--font); letter-spacing: .3em; text-transform: uppercase; color: #5A544C; }
.stage.atlas.drafting .opening h1 { margin: 0 0 22px; font: 650 64px/65px "Lesson Serif", "Source Serif 4", Georgia, serif; letter-spacing: -.022em; color: #3B382F; font-optical-sizing: auto; }
.stage.atlas.drafting .opening .ob { margin: 0 0 30px; font: 400 19.5px/28px var(--font); color: #3F3B35; }
.stage.atlas.drafting .opening .oa { display: grid; justify-items: start; gap: 12px; }
.stage.atlas.drafting .opening button { height: 46px; padding: 0 20px; border-radius: 3px; font: 600 14px/1 var(--font); cursor: pointer; display: inline-flex; align-items: center; gap: 9px; transition: transform 160ms, background 160ms, box-shadow 160ms; }
.stage.atlas.drafting .opening .primary { border: 0; background: #B5532F; color: #FBF6EF; letter-spacing: .09em; text-transform: uppercase; box-shadow: 0 0 0 2px var(--paper), 0 0 0 3.5px #B5532F, 0 8px 18px rgba(120, 50, 20, .18); }
.stage.atlas.drafting .opening .primary span { font-size: 17px; line-height: 1; transform: translateY(-1px); }
.stage.atlas.drafting .opening .primary:hover { background: #A24827; transform: translateY(-1px); }
.stage.atlas.drafting .opening .second { height: 42px; border: 1.5px solid #3B382F; background: rgba(249, 247, 241, .7); color: #2F2B27; font-weight: 500; font-size: 15.5px; }
.stage.atlas.drafting .opening .second svg { width: 16px; height: 16px; }
.stage.atlas.drafting .opening .second:hover { background: #FBFAF7; transform: translateY(-1px); }
.stage.atlas.drafting .opening button:focus-visible { outline: 2px solid var(--terra); outline-offset: 4px; }
.stage.atlas.drafting.narrow .opening { left: 16px; right: 16px; width: auto; top: 12%; transform: none; }
.stage.atlas.drafting.narrow .opening h1 { font-size: 40px; line-height: 42px; }
.stage.atlas.drafting.narrow .opening-wash { background: linear-gradient(180deg, var(--paper) 0%, rgba(244, 241, 232, .9) 38%, rgba(244, 241, 232, 0) 62%); }
.stage.atlas.drafting.blueprint .opening-wash { background: linear-gradient(90deg, #1F4677 0%, rgba(31, 70, 119, .95) 24%, rgba(31, 70, 119, .5) 44%, rgba(31, 70, 119, 0) 58%); }
.stage.atlas.drafting.blueprint .opening h1, .stage.atlas.drafting.blueprint .opening .ok, .stage.atlas.drafting.blueprint .opening .ob { color: #F2F6FB; }
.stage.atlas.drafting.blueprint .opening .second { border-color: #F2F6FB; color: #F2F6FB; background: rgba(31, 70, 119, .6); }

/* ---- hotspots: a ring with a +, two rings pulsing out of it until it is opened, then a solid checked pin ---- */
.stage.atlas.drafting .info-mark { position: absolute; z-index: 4; width: 26px; height: 26px; margin: -13px 0 0 -13px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; pointer-events: auto; }
.stage.atlas.drafting .info-mark b { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 50%; background: rgba(249, 247, 241, .96); box-shadow: inset 0 0 0 1.5px var(--terra), 0 2px 6px rgba(47, 43, 39, .14); font: 400 16px/1 var(--font); color: var(--terra); transition: background 160ms, color 160ms, transform 160ms; }
.stage.atlas.drafting .info-mark b svg { width: 13px; height: 13px; }
.stage.atlas.drafting .info-mark .pulse { position: absolute; inset: 0; border-radius: 50%; border: 1.5px solid var(--terra); opacity: 0; animation: fh-pulse 2.5s cubic-bezier(.2, .6, .3, 1) infinite; pointer-events: none; }
.stage.atlas.drafting .info-mark .pulse.p2 { animation-delay: 1.25s; }
@keyframes fh-pulse { 0% { transform: scale(1); opacity: .75; } 70% { opacity: 0; } 100% { transform: scale(2.5); opacity: 0; } }
.stage.atlas.drafting .info-mark.seen .pulse { display: none; }
.stage.atlas.drafting .info-mark.seen b { background: var(--terra); color: #FBF8F3; box-shadow: 0 0 0 3px rgba(249, 247, 241, .9), 0 2px 6px rgba(47, 43, 39, .18); }
.stage.atlas.drafting .info-mark:hover b, .stage.atlas.drafting .info-mark.open b { transform: scale(1.12); }
.stage.atlas.drafting .info-mark:not(.seen):hover b { background: var(--terra); color: #FBF8F3; }
.stage.atlas.drafting .info-mark:focus-visible { outline: 2px solid var(--terra); outline-offset: 4px; }
.stage.atlas.drafting .info-mark .il { position: absolute; left: 32px; top: 50%; transform: translateY(-50%); padding: 2px 5px; background: rgba(244, 241, 232, .82); font: 600 9.5px/12px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--terra); white-space: nowrap; pointer-events: none; }
.stage.atlas.drafting .info-mark.quiet .il { opacity: 0; transition: opacity 150ms; }
.stage.atlas.drafting .info-mark.quiet:hover .il, .stage.atlas.drafting .info-mark.quiet:focus-visible .il, .stage.atlas.drafting .info-mark.quiet.open .il { opacity: 1; }
/* the evening (Lesson.drafting.night): the caption over the darkened paper in light words */
.stage.atlas.drafting.night .view .card { text-shadow: 0 0 6px rgba(70, 82, 102, .9), 0 0 14px rgba(70, 82, 102, .8); }
.stage.atlas.drafting.night .view .card p { color: #F4F6F9; }
.stage.atlas.drafting.night .view .card p b, .stage.atlas.drafting.night .view .card p strong { color: #FFFFFF; }
.stage.atlas.drafting.night .view .card h3 { color: #F2B49C; }
.stage.atlas.drafting .atlas-layer .lead.info { stroke: var(--terra); stroke-width: 1; stroke-dasharray: 2 3; }
.stage.atlas.drafting .info-card { position: absolute; z-index: 6; width: 300px; box-sizing: border-box; padding: 14px 16px 15px; background: rgba(249, 247, 241, .98); box-shadow: 0 0 0 1px var(--hair), 4px 4px 0 rgba(47, 43, 39, .07); color: var(--rule); pointer-events: auto; opacity: 0; transform: translateY(4px); transition: opacity 180ms, transform 180ms; }
.stage.atlas.drafting .info-card.open { opacity: 1; transform: none; }
.stage.atlas.drafting .info-card .x { position: absolute; right: 6px; top: 6px; width: 24px; height: 24px; padding: 0; border: 0; background: none; font: 300 18px/1 var(--font); color: #6B645A; cursor: pointer; }
.stage.atlas.drafting .info-card .x:hover { color: var(--rule); }
.stage.atlas.drafting .info-card .ik, .stage.atlas.drafting .inspector .ik { margin: 0 0 6px; font: 600 9.5px/12px var(--font); letter-spacing: .2em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .info-card h4 { margin: 0 22px 8px 0; font: 400 18px/23px var(--font); letter-spacing: -.005em; color: var(--rule); }
.stage.atlas.drafting .info-card .ib { margin: 0; font: 400 13px/19px var(--font); color: #4A453F; }
.stage.atlas.drafting .info-card .art { margin: 2px 0 10px; height: 118px; border: 1px solid rgba(47, 43, 39, .22); background: #FBFAF6; overflow: hidden; }
.stage.atlas.drafting .info-card .art svg { display: block; width: 100%; height: 100%; }
.stage.atlas.drafting .info-card .ir, .stage.atlas.drafting .inspector .rows { margin: 10px 0 0; display: grid; gap: 0; border-top: 1px solid rgba(47, 43, 39, .18); }
.stage.atlas.drafting .info-card .ir div, .stage.atlas.drafting .inspector .rows div { display: flex; justify-content: space-between; gap: 12px; padding: 6px 0; border-bottom: 1px solid rgba(47, 43, 39, .12); }
.stage.atlas.drafting .info-card .ir dt, .stage.atlas.drafting .inspector .rows dt { font: 600 9px/16px var(--font); letter-spacing: .16em; text-transform: uppercase; color: #6B645A; }
.stage.atlas.drafting .info-card .ir dd, .stage.atlas.drafting .inspector .rows dd { margin: 0; font: 500 12.5px/16px var(--font); color: var(--rule); text-align: right; font-variant-numeric: tabular-nums; }
.stage.atlas.drafting .info-card .stamp, .stage.atlas.drafting .inspector .stamp { display: inline-flex; align-items: center; gap: 8px; margin: 12px 0 0; padding: 5px 10px 5px 6px; border: 1.5px solid var(--terra); transform: rotate(-1.5deg); font: 700 10px/12px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .info-card .stamp span, .stage.atlas.drafting .inspector .stamp span { padding: 2px 5px; background: var(--terra); color: #FBF8F3; letter-spacing: .1em; }
.stage.atlas.drafting .info-card .ia { margin-top: 12px; display: flex; gap: 8px; }
.stage.atlas.drafting .info-card .ia button { flex: 1; height: 32px; padding: 0 12px; border: 1px solid var(--terra); border-radius: 0; background: none; font: 600 10px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--terra); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .info-card .ia button:hover, .stage.atlas.drafting .info-card .ia button.done { background: var(--terra); color: #FBF8F3; }
.stage.atlas.drafting .info-card .ia button svg { width: 12px; height: 12px; }

/* ---- an assembly's balloons: a number in a ring and the piece's name, on a short lead from the piece ---- */
.stage.atlas.drafting .balloon { position: absolute; height: 0; display: flex; align-items: center; gap: 7px; pointer-events: none; white-space: nowrap; }
.stage.atlas.drafting .balloon i { flex: none; width: 30px; height: 1px; background: var(--terra); position: relative; }
.stage.atlas.drafting .balloon i::before { content: ''; position: absolute; left: -2.5px; top: -2px; width: 5px; height: 5px; border-radius: 50%; background: var(--terra); }
.stage.atlas.drafting .balloon b { flex: none; width: 21px; height: 21px; margin-left: -7px; border-radius: 50%; display: grid; place-items: center; background: rgba(249, 247, 241, .97); box-shadow: inset 0 0 0 1.2px var(--terra); font: 600 11px/1 var(--font); color: var(--terra); transition: background 160ms, color 160ms; }
.stage.atlas.drafting .balloon span { padding: 2px 4px; background: rgba(244, 241, 232, .82); font: 600 11px/14px var(--font); letter-spacing: .04em; color: var(--rule); }
.stage.atlas.drafting .balloon.now b { background: var(--terra); color: #FBF8F3; }
.stage.atlas.drafting .balloon.now span { color: var(--terra); }
.stage.atlas.drafting .balloon.left { flex-direction: row-reverse; transform: translateX(-100%); }
.stage.atlas.drafting .balloon.left b { margin-left: 0; margin-right: -7px; }
.stage.atlas.drafting .balloon.left i::before { left: auto; right: -2.5px; }
.stage.atlas.drafting.blueprint .balloon span { background: rgba(31, 70, 119, .85); color: #F2F6FB; }
.stage.atlas.drafting.blueprint .balloon b { background: #1F4677; color: #FFFFFF; }
.stage.atlas.drafting.blueprint .balloon.now b { background: #FFFFFF; color: #1F4677; }

/* ---- a part's drawing laid over the picture (a module's CAD): a sheet of its own, drawn line by line ---- */
.stage.atlas.drafting .cad-sheet { position: absolute; z-index: 4; left: 30px; top: 118px; right: 448px; bottom: 28px; background: var(--paper2); box-shadow: 0 0 0 1px var(--hair), 4px 4px 0 rgba(47, 43, 39, .07); opacity: 0; visibility: hidden; transition: opacity 260ms, visibility 0s linear 260ms; }
.stage.atlas.drafting .cad-sheet.open { opacity: 1; visibility: visible; transition: opacity 260ms; }
.stage.atlas.drafting .cad-draw { position: absolute; inset: 0; overflow: hidden; cursor: grab; touch-action: none; }
.stage.atlas.drafting .cad-draw.drag { cursor: grabbing; }
.stage.atlas.drafting .cad-draw svg { display: block; width: 100%; height: 100%; user-select: none; -webkit-user-select: none; }
.stage.atlas.drafting .cad-hint { position: absolute; right: 12px; top: 9px; margin: 0; font: 500 9px/12px var(--font); letter-spacing: .1em; color: var(--pencil); pointer-events: none; }
.stage.atlas.drafting .cad-draw svg { font-family: var(--font); fill: none; stroke: none; color: var(--rule); }
.stage.atlas.drafting .cad-draw .cut { fill: var(--rule); }
.stage.atlas.drafting .cad-draw .ln { stroke: var(--rule); stroke-width: 1.1; }
.stage.atlas.drafting .cad-draw .thin { stroke: var(--rule); stroke-width: .55; opacity: .75; }
.stage.atlas.drafting .cad-draw .hair { stroke: var(--pencil); stroke-width: .4; }
.stage.atlas.drafting .cad-draw .dash { stroke: var(--rule); stroke-width: .6; stroke-dasharray: 5 3; opacity: .7; }
.stage.atlas.drafting .cad-draw .axis { stroke: var(--terra); stroke-width: .6; stroke-dasharray: 9 2.5 1.5 2.5; }
.stage.atlas.drafting .cad-draw .dim { stroke: var(--terra); stroke-width: .7; }
.stage.atlas.drafting .cad-draw .paper { fill: var(--paper2); }
.stage.atlas.drafting .cad-draw .tone { fill: rgba(47, 43, 39, .07); }
.stage.atlas.drafting .cad-draw .glass { fill: rgba(126, 148, 158, .2); stroke: var(--rule); stroke-width: .6; }
.stage.atlas.drafting .cad-draw .ins { fill: rgba(216, 197, 143, .55); stroke: var(--rule); stroke-width: .35; }
.stage.atlas.drafting .cad-draw .wood { fill: rgba(211, 189, 152, .6); stroke: var(--rule); stroke-width: .5; }
.stage.atlas.drafting .cad-draw .hot { stroke: #B5734A; stroke-width: 1.2; }
.stage.atlas.drafting .cad-draw .cold { stroke: #5F8496; stroke-width: 1.2; }
/* (every word masks the lines it crosses, as a drawing's lettering breaks them) */
.stage.atlas.drafting .cad-draw text { fill: var(--rule); font-size: 9px; paint-order: stroke; stroke: var(--paper2); stroke-width: 2.6px; stroke-linejoin: round; }
.stage.atlas.drafting.blueprint .cad-draw text { stroke: #1F4677; }
.stage.atlas.drafting .cad-draw text.d { fill: var(--terra); font-size: 8.4px; font-weight: 600; letter-spacing: .02em; font-variant-numeric: tabular-nums; }
.stage.atlas.drafting .cad-draw text.h { font-size: 9.6px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
.stage.atlas.drafting .cad-draw text.s { font-size: 7.8px; fill: var(--pencil); letter-spacing: .06em; }
.stage.atlas.drafting .cad-draw text.n { font-size: 8.2px; }
.stage.atlas.drafting .cad-draw text.r { font-size: 10.5px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }
.stage.atlas.drafting .cad-draw text.g { fill: var(--terra); font-size: 9px; font-weight: 700; }
.stage.atlas.drafting .cad-draw .bub { stroke: var(--terra); stroke-width: .8; fill: var(--paper2); }
.stage.atlas.drafting .cad-draw svg.draws g[data-k] { opacity: 0; animation: cad-in 380ms ease-out var(--k, 0ms) forwards; }
.stage.atlas.drafting .cad-draw svg.draws .ln[pathLength] { stroke-dasharray: 1; stroke-dashoffset: 1; animation: cad-pen 700ms ease-in-out var(--k, 0ms) forwards; }
@keyframes cad-in { to { opacity: 1; } }
@keyframes cad-pen { to { stroke-dashoffset: 0; } }
.stage.atlas.drafting.blueprint .cad-sheet { background: #1F4677; }
.stage.atlas.drafting.blueprint .cad-draw .glass { fill: rgba(235, 243, 252, .12); }
.stage.atlas.drafting.blueprint .cad-draw .ins, .stage.atlas.drafting.blueprint .cad-draw .wood { fill: rgba(235, 243, 252, .14); }
.stage.atlas.drafting.blueprint .cad-draw .tone { fill: rgba(235, 243, 252, .08); }
.stage.atlas.drafting .inspector .itabs { margin-top: 14px; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border: 1px solid var(--terra); }
.stage.atlas.drafting .inspector .itabs button { height: 36px; border: 0; border-radius: 0; background: none; font: 600 10px/1 var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--terra); cursor: pointer; transition: background 150ms, color 150ms; }
.stage.atlas.drafting .inspector .itabs button + button { border-left: 1px solid var(--terra); }
.stage.atlas.drafting .inspector .itabs button[aria-selected="true"] { background: var(--terra); color: #FBF8F3; }
.stage.atlas.drafting.blueprint .inspector .itabs button[aria-selected="true"] { color: #1F4677; }

/* ---- the inspector: a drawer of specs on the right, above the title block ---- */
.stage.atlas.drafting .drawer.inspector { right: 30px; top: 30px; width: 344px; max-height: calc(100% - 236px); box-sizing: border-box; padding: 18px 20px 16px; gap: 0; overflow-y: auto; box-shadow: 0 0 0 1px var(--hair), 4px 4px 0 rgba(47, 43, 39, .07); }
.stage.atlas.drafting .inspector h3 { margin: 0 0 10px; font: 300 24px/29px var(--font); letter-spacing: -.01em; color: var(--rule); }
.stage.atlas.drafting .inspector .ib { margin: 0; font: 400 13.5px/20px var(--font); color: #4A453F; }
.stage.atlas.drafting .inspector .ib b { font-weight: 600; color: var(--rule); }
.stage.atlas.drafting .inspector .stamp { align-self: flex-start; margin-top: 14px; }
.stage.atlas.drafting .inspector .saved { margin-top: 16px; display: grid; gap: 7px; }
.stage.atlas.drafting .inspector .sl { margin: 0; font: 600 9px/12px var(--font); letter-spacing: .18em; text-transform: uppercase; color: #6B645A; }
.stage.atlas.drafting .inspector .bar { position: relative; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2px 10px; }
.stage.atlas.drafting .inspector .bar span { grid-column: 1 / -1; display: block; height: 6px; background: var(--terra); }
.stage.atlas.drafting .inspector .bar.theirs span { background: repeating-linear-gradient(135deg, rgba(47, 43, 39, .5) 0 1px, transparent 1px 5px); box-shadow: inset 0 0 0 1px rgba(47, 43, 39, .4); }
.stage.atlas.drafting .inspector .bar b { order: 2; font: 500 13px/16px var(--font); color: var(--rule); font-variant-numeric: tabular-nums; }
.stage.atlas.drafting .inspector .bar.ours b { color: var(--terra); }
.stage.atlas.drafting .inspector .bar em { order: 1; font: 400 11.5px/16px var(--font); font-style: normal; color: #6B645A; }
.stage.atlas.drafting .inspector .rows { margin-top: 14px; }
.stage.atlas.drafting .inspector .inav { margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.stage.atlas.drafting .inspector .inav button { height: 32px; padding: 0 10px; border: 1px solid var(--hair); border-radius: 0; background: none; font: 600 9.5px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--rule); cursor: pointer; text-align: left; }
.stage.atlas.drafting .inspector .inav .next { text-align: right; color: var(--terra); }
.stage.atlas.drafting .inspector .inav button:hover { background: rgba(47, 43, 39, .05); }

/* ---- milestones on a handle's line: a diamond and its time, the last one passed told over the line ---- */
.stage.atlas.drafting .hd-m { position: absolute; width: 0; height: 0; padding: 0; border: 0; background: none; pointer-events: auto; cursor: pointer; }
.stage.atlas.drafting .hd-m i { position: absolute; left: -6px; top: -6px; width: 12px; height: 12px; box-sizing: border-box; transform: rotate(45deg); border: 1.5px solid var(--terra); background: rgba(249, 247, 241, .96); transition: background 150ms; }
.stage.atlas.drafting .hd-m.past i { background: var(--terra); }
.stage.atlas.drafting .hd-m.now i { box-shadow: 0 0 0 3px rgba(155, 74, 51, .22); }
.stage.atlas.drafting .hd-m span { position: absolute; left: 0; bottom: 10px; transform: translateX(-50%); padding: 1px 4px; background: rgba(244, 241, 232, .82); font: 600 8.5px/11px var(--font); letter-spacing: .14em; text-transform: uppercase; color: #6B645A; white-space: nowrap; text-align: center; }
.stage.atlas.drafting .hd-m span em { font-style: normal; }
.stage.atlas.drafting .hd-m span:has(b:empty):has(em:empty) { display: none; }
.stage.atlas.drafting .hd-m span b { display: block; font-weight: 700; color: var(--rule); letter-spacing: .1em; }
.stage.atlas.drafting .hd-m.now span, .stage.atlas.drafting .hd-m.now span b, .stage.atlas.drafting .hd-m:hover span b { color: var(--terra); }
.stage.atlas.drafting .hd-m::after { content: ''; position: absolute; left: -14px; top: -14px; width: 28px; height: 28px; }
.stage.atlas.drafting .hd-cap { position: absolute; transform: translate(0, -100%); width: 470px; padding: 0 0 4px; pointer-events: none; text-shadow: 0 0 5px var(--paper), 0 0 10px var(--paper); }
.stage.atlas.drafting .hd-cap[hidden] { display: none; }
.stage.atlas.drafting .hd-cap .ct { margin: 0 0 3px; font: 600 12px/16px var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .hd-cap .ct b { font-weight: 700; color: var(--terra); }
.stage.atlas.drafting .hd-cap .cx { margin: 0; max-width: 460px; font: 400 13px/19px var(--font); color: #4A453F; }

/* ---- the estimate over the quote form: the configuration as a schedule, the total as a range ---- */
.stage.atlas.drafting .quote-form { max-height: calc(100% - 222px); overflow-y: auto; }
.stage.atlas.drafting .quote-form label:has(textarea) { display: none; }
.stage.atlas.drafting .quote-form .two > :only-child { grid-column: 1 / -1; }
.stage.atlas.drafting .estimate { border: 1px solid rgba(47, 43, 39, .3); background: rgba(255, 255, 255, .35); }
.stage.atlas.drafting .estimate .et { margin: 0; padding: 8px 12px 7px; border-bottom: 1px solid rgba(47, 43, 39, .22); font: 600 9.5px/12px var(--font); letter-spacing: .2em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .estimate dl { margin: 0; }
.stage.atlas.drafting .estimate .er { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: 8px; padding: 5px 12px; border-bottom: 1px solid rgba(47, 43, 39, .12); }
.stage.atlas.drafting .estimate dt { font: 600 8.5px/15px var(--font); letter-spacing: .14em; text-transform: uppercase; color: #6B645A; }
.stage.atlas.drafting .estimate dd { margin: 0; display: flex; justify-content: space-between; gap: 8px; min-width: 0; font: 400 12px/15px var(--font); color: #4A453F; }
.stage.atlas.drafting .estimate dd span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stage.atlas.drafting .estimate dd b { flex: none; font: 600 12px/15px var(--font); color: var(--rule); font-variant-numeric: tabular-nums; }
.stage.atlas.drafting .estimate dd b.inc { font-weight: 500; color: #5E6A50; }
.stage.atlas.drafting .estimate .etot { display: grid; gap: 1px; padding: 7px 12px 8px; background: var(--terra-soft); }
.stage.atlas.drafting .estimate .etot span { font: 600 9px/12px var(--font); letter-spacing: .18em; text-transform: uppercase; color: var(--terra); }
.stage.atlas.drafting .estimate .etot b { font: 300 22px/27px var(--font); letter-spacing: -.01em; color: var(--rule); font-variant-numeric: tabular-nums; }
.stage.atlas.drafting .estimate .etot small { font: 400 11px/14px var(--font); color: #6B645A; }

/* ---- the blueprint (the title block's stamp): the sheet in Prussian blue, its words and rules white ---- */
.stage.atlas.drafting.blueprint { --paper: #1F4677; --paper2: #24507F; --rule: #F2F6FB; --terra: #FFFFFF; --terra-soft: rgba(255, 255, 255, .1); --hair: rgba(235, 243, 252, .6); --pencil: #B9CDE4; background: #1F4677; }
.stage.atlas.drafting.blueprint .view { background: #1F4677; }
.stage.atlas.drafting.blueprint .head, .stage.atlas.drafting.blueprint .counters, .stage.atlas.drafting.blueprint .chipcard, .stage.atlas.drafting.blueprint .drawer, .stage.atlas.drafting.blueprint .backchip, .stage.atlas.drafting.blueprint .switcher,
.stage.atlas.drafting.blueprint .info-card, .stage.atlas.drafting.blueprint .tour-pill, .stage.atlas.drafting.blueprint .quote-form, .stage.atlas.drafting.blueprint .station { background: rgba(24, 58, 102, .94); color: #F2F6FB; box-shadow: 0 0 0 1px rgba(235, 243, 252, .55); }
.stage.atlas.drafting.blueprint .station:not(:has(.st)) { background: rgba(31, 70, 119, .6); box-shadow: none; }
.stage.atlas.drafting.blueprint .card p, .stage.atlas.drafting.blueprint .card p b, .stage.atlas.drafting.blueprint .card p strong, .stage.atlas.drafting.blueprint .info-card h4, .stage.atlas.drafting.blueprint .info-card .ib, .stage.atlas.drafting.blueprint .inspector h3, .stage.atlas.drafting.blueprint .inspector .ib, .stage.atlas.drafting.blueprint .hd-cap .cx,
.stage.atlas.drafting.blueprint .chips button, .stage.atlas.drafting.blueprint .counters .num, .stage.atlas.drafting.blueprint .station .st, .stage.atlas.drafting.blueprint .nav button b, .stage.atlas.drafting.blueprint .tb-foot button, .stage.atlas.drafting.blueprint .quote-form .intro, .stage.atlas.drafting.blueprint .estimate dd { color: #F2F6FB; }
.stage.atlas.drafting.blueprint .card, .stage.atlas.drafting.blueprint .hd-cap { text-shadow: 0 0 6px #1F4677, 0 0 12px #1F4677; }
.stage.atlas.drafting.blueprint .hd-l, .stage.atlas.drafting.blueprint .hd-t, .stage.atlas.drafting.blueprint .callout, .stage.atlas.drafting.blueprint .info-mark .il, .stage.atlas.drafting.blueprint .hd-m span { background: rgba(31, 70, 119, .85); color: #F2F6FB; }
.stage.atlas.drafting.blueprint .hd-k { background: #FFFFFF; box-shadow: 0 0 0 4px rgba(31, 70, 119, .96), 0 0 0 5px rgba(255, 255, 255, .6); }
.stage.atlas.drafting.blueprint .hd-k::after { background: #1F4677; }
.stage.atlas.drafting.blueprint .info-mark b, .stage.atlas.drafting.blueprint .hd-m i { background: #1F4677; color: #FFFFFF; box-shadow: inset 0 0 0 1.5px #FFFFFF; border-color: #FFFFFF; }
.stage.atlas.drafting.blueprint .info-mark.seen b, .stage.atlas.drafting.blueprint .hd-m.past i { background: #FFFFFF; color: #1F4677; }
.stage.atlas.drafting.blueprint .station b { border-color: #FFFFFF; color: #FFFFFF; }
.stage.atlas.drafting.blueprint .view::after, .stage.atlas.drafting.blueprint .view::before { filter: invert(1); }
.stage.atlas.drafting.blueprint .estimate { background: rgba(255, 255, 255, .06); border-color: rgba(235, 243, 252, .4); }
.stage.atlas.drafting.blueprint .counters .extra .chips button, .stage.atlas.drafting.blueprint .chipcard .chips button, .stage.atlas.drafting.blueprint .chips-label, .stage.atlas.drafting.blueprint .counters .lab,
.stage.atlas.drafting.blueprint .nav button span, .stage.atlas.drafting.blueprint .tagline, .stage.atlas.drafting.blueprint .wordmark, .stage.atlas.drafting.blueprint .inspector .sl, .stage.atlas.drafting.blueprint .inspector .bar em,
.stage.atlas.drafting.blueprint .inspector .rows dt, .stage.atlas.drafting.blueprint .info-card .ir dt, .stage.atlas.drafting.blueprint .info-card .ir dd, .stage.atlas.drafting.blueprint .inspector .rows dd, .stage.atlas.drafting.blueprint .inspector .bar b, .stage.atlas.drafting.blueprint .estimate dt { color: #DCE7F3; }
.stage.atlas.drafting.blueprint .inspector .bar.theirs span { background: repeating-linear-gradient(135deg, rgba(235, 243, 252, .6) 0 1px, transparent 1px 5px); box-shadow: inset 0 0 0 1px rgba(235, 243, 252, .5); }
.stage.atlas.drafting.blueprint .quote-form input, .stage.atlas.drafting.blueprint .quote-form select, .stage.atlas.drafting.blueprint .quote-form textarea { background: rgba(255, 255, 255, .08); color: #F2F6FB; }
.stage.atlas.drafting.blueprint .quote-form .send { background: #FFFFFF; color: #1F4677; }

/* ---- no play bar: what changes is changed on the drawing ---- */
.stage.atlas.drafting .dock { display: none !important; }

/* ---- the drawer, the tour, the quote form, the loading screen: paper with a hairline border ---- */
.stage.atlas.drafting .drawer { border-radius: 0; background: rgba(249, 247, 241, .97); -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 0 0 0 1px var(--hair); color: var(--rule); }
.stage.atlas.drafting .tour-pill { left: auto; right: 30px; top: 30px; max-width: 380px; border-radius: 0; background: rgba(249, 247, 241, .97); -webkit-backdrop-filter: none; backdrop-filter: none;
  box-shadow: 0 0 0 1px var(--hair), 3px 3px 0 rgba(47, 43, 39, .07); color: var(--rule); }
.stage.atlas.drafting .tour-pill button { background: rgba(47, 43, 39, .07); color: var(--rule); }
.stage.atlas.drafting .tour-pill .tt b { color: var(--terra); font-weight: 600; letter-spacing: .06em; }
.stage.atlas.drafting .tour-pill .tsay { color: #4A453F; }
.stage.atlas.drafting .tour-pill .bar { background: rgba(47, 43, 39, .12); }
.stage.atlas.drafting .tour-pill .bar span { background: var(--terra); }
.stage.atlas.drafting .quote-form { right: 30px; top: 30px; width: 392px; gap: 7px; padding: 14px 16px 12px; border-radius: 0; background: rgba(249, 247, 241, .99); -webkit-backdrop-filter: none; backdrop-filter: none;
  box-shadow: 0 0 0 1px var(--hair), 4px 4px 0 rgba(47, 43, 39, .08); color: var(--rule); }
.stage.atlas.drafting .quote-form h3 { font: 300 24px/28px var(--font); letter-spacing: -.01em; }
.stage.atlas.drafting .quote-form .x { border-radius: 0; background: none; color: var(--rule); }
.stage.atlas.drafting .quote-form .ctx span { border-radius: 0; background: var(--terra-soft); color: var(--terra); }
.stage.atlas.drafting .quote-form input, .stage.atlas.drafting .quote-form select, .stage.atlas.drafting .quote-form textarea { border-radius: 0; border: 0; border-bottom: 1px solid var(--hair); background: rgba(255, 255, 255, .45); box-shadow: none; }
.stage.atlas.drafting .quote-form .send { border-radius: 0; background: var(--terra); color: #FBF8F3; box-shadow: none; letter-spacing: .08em; }
.stage.atlas.drafting .quote-form .done circle { fill: var(--terra-soft); }
.stage.atlas.drafting .quote-form .done path { stroke: var(--terra); }
.stage.atlas.drafting .loader { background: var(--paper); color: var(--rule); }
.stage.atlas.drafting .loader .lw { font: 600 14px/1 var(--font); letter-spacing: .3em; }
.stage.atlas.drafting .loader .lt { color: var(--pencil); }
.stage.atlas.drafting .loader .lb { height: 1px; background: rgba(47, 43, 39, .18); }
.stage.atlas.drafting .loader .lb span { background: var(--terra); box-shadow: none; }
.stage.atlas.drafting .loadnote { border-radius: 0; background: rgba(249, 247, 241, .96); color: var(--rule); box-shadow: 0 0 0 1px var(--hair); }

/* ---- a narrow place: the title block across the foot, the caption shorter ---- */
.stage.atlas.drafting.narrow .head { left: 8px; right: 8px; bottom: 8px; width: auto; }
.stage.atlas.drafting.narrow .tagline, .stage.atlas.drafting.narrow .top-actions { display: none; }
.stage.atlas.drafting.narrow .view .card { left: 12px; top: 56px; width: calc(100% - 24px); box-sizing: border-box; }
.stage.atlas.drafting.narrow:has(.route.with-parts:not([hidden])) .view .card { top: 94px; }
/* (the route across the top: the chapters by their numbers, next by where it goes, the parts under them) */
.stage.atlas.drafting.narrow .route { left: 8px; right: 8px; top: 8px; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "back nav next" "parts parts parts"; column-gap: 4px; row-gap: 6px; justify-items: stretch; }
.stage.atlas.drafting.narrow .route .nav { order: 0; flex: none; min-width: 0; justify-content: stretch; }
.stage.atlas.drafting.narrow .route .nav button { flex: 1; min-width: 0; height: 36px; padding: 0; justify-content: center; font-size: inherit; }
.stage.atlas.drafting.narrow .route .nav button span { display: none; }
.stage.atlas.drafting.narrow .rnext { width: 132px; padding: 0 10px; column-gap: 6px; }
.stage.atlas.drafting.narrow .rnext em { display: none; }
.stage.atlas.drafting.narrow .route .parts { overflow-x: auto; scrollbar-width: none; }
.stage.atlas.drafting.narrow .route .parts button { flex: none; padding: 0 9px; }
/* (a stage's drawer under the route bar, the picture below it; the caption gives way to it) */
.stage.atlas.drafting.narrow .drawer.inspector { left: 8px; right: 8px; width: auto; top: 52px; max-height: 40%; }
.stage.atlas.drafting.narrow:has(.route.with-parts:not([hidden])) .drawer.inspector { top: 88px; }
.stage.atlas.drafting.narrow .view:has(.drawer.inspector) .card { display: none; }
.stage.atlas.drafting.narrow .card p b { font-size: 21px; line-height: 26px; }
`;
