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
  grid-template-areas: "mark tag" "nav nav" "acts acts"; align-items: stretch; border-radius: 0; border: 1px solid var(--hair); background: rgba(249, 247, 241, .96);
  -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 3px 3px 0 rgba(47, 43, 39, .07); }
.stage.atlas.drafting .head > :not(.wordmark):not(.tagline):not(.nav):not(.top-actions):not(.title) { display: none !important; }
.stage.atlas.drafting .wordmark { grid-area: mark; align-self: center; padding: 11px 14px 10px; font: 600 11px/1 var(--font); letter-spacing: .24em; color: var(--rule); }
.stage.atlas.drafting .wordmark span { font-weight: 600; }
.stage.atlas.drafting .tagline { grid-area: tag; align-self: center; margin: 0; padding: 11px 14px 10px; font: 400 10px/1 var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--pencil); }
.stage.atlas.drafting .nav { grid-area: nav; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 0; border-top: 1px solid var(--hair); border-bottom: 1px solid var(--hair); }
.stage.atlas.drafting .nav button { height: auto; min-height: 54px; padding: 7px 0 8px 9px; display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; gap: 6px;
  border: 0; border-left: 1px solid rgba(47, 43, 39, .25); background: none; color: var(--rule); text-align: left; cursor: pointer; transition: background 150ms; }
.stage.atlas.drafting .nav button:first-child { border-left: 0; }
.stage.atlas.drafting .nav button + button::before { display: none; }
.stage.atlas.drafting .nav button b { font: 300 20px/1 var(--font); letter-spacing: -.01em; color: #6B655C; }
.stage.atlas.drafting .nav button span { font: 500 9px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--pencil); }
.stage.atlas.drafting .nav button:hover:not(:disabled) { background: rgba(47, 43, 39, .04); }
.stage.atlas.drafting .nav button[aria-current="page"] { background: var(--terra-soft); box-shadow: inset 0 -2px 0 var(--terra); }
.stage.atlas.drafting .nav button[aria-current="page"] b, .stage.atlas.drafting .nav button[aria-current="page"] span { color: var(--terra); }
.stage.atlas.drafting .nav button[aria-current="page"]::after { display: none; }
.stage.atlas.drafting .top-actions { grid-area: acts; display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.stage.atlas.drafting .top-actions button { height: 36px; padding: 0 14px; border: 0; border-radius: 0; text-align: left; font: 600 10px/1 var(--font); letter-spacing: .16em; text-transform: uppercase; cursor: pointer; transition: background 150ms; }
.stage.atlas.drafting .top-actions button + button { border-left: 1px solid var(--hair); }
.stage.atlas.drafting .top-actions .dark { background: none; color: var(--terra); }
.stage.atlas.drafting .top-actions .dark::after { content: ' →'; }
.stage.atlas.drafting .top-actions .outline { background: none; color: var(--rule); }
.stage.atlas.drafting .top-actions .outline::after { content: ' ▸'; font-size: 9px; }
.stage.atlas.drafting .top-actions button:hover { transform: none; box-shadow: none; background: rgba(47, 43, 39, .05); }

/* ---- a stage's caption, top left, and the way back to the whole sheet over it ---- */
.stage.atlas.drafting .view .card { left: 34px; top: 74px; width: 360px; padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; text-shadow: 0 0 5px var(--paper), 0 0 10px var(--paper), 0 0 16px var(--paper); }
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
.stage.atlas.drafting .station:has(.st) { padding: 4px 18px 6px 4px; border-color: transparent; background: rgba(244, 241, 232, .7); box-shadow: none; }
.stage.atlas.drafting .station:has(.st) b { width: 42px; height: 42px; font-size: 17px; }
.stage.atlas.drafting .station:has(.st) .sn { font: 300 24px/28px var(--font); letter-spacing: .02em; }
.stage.atlas.drafting .station:has(.st):hover { background: rgba(249, 247, 241, .95); border-color: var(--hair); }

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
.stage.atlas.drafting .station:not(:has(.st)) { padding: 3px 8px 3px 3px; border-color: transparent; background: rgba(244, 241, 232, .55); box-shadow: none; column-gap: 9px; }
.stage.atlas.drafting .station:not(:has(.st)):hover { background: rgba(249, 247, 241, .92); border-color: var(--hair); }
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
  text-transform: uppercase; color: var(--pencil); white-space: nowrap; pointer-events: auto; cursor: pointer; }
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
.stage.atlas.drafting .quote-form { right: 30px; top: 30px; width: 330px; border-radius: 0; background: rgba(249, 247, 241, .99); -webkit-backdrop-filter: none; backdrop-filter: none;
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
.stage.atlas.drafting.narrow .view .card { left: 12px; top: 48px; width: calc(100% - 24px); box-sizing: border-box; }
.stage.atlas.drafting.narrow .card p b { font-size: 21px; line-height: 26px; }
`;
