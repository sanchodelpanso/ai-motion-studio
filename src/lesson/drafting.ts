// The drafting skin (Lesson.skin "drafting"; showcases/homes/PLAN.md): the atlas chrome redrawn as a drafting sheet.
// Cream paper, a ruled border with registration ticks, the top bar as the sheet's title block (the stages in one ruled
// strip, the active one under a soft terracotta box), paper cards with hairline borders, terracotta for labels, leaders
// and what is active. Only a lesson with skin "drafting" (and chrome "atlas") wears it.
export const DRAFTING_CSS = `
.stage.atlas.drafting { --paper: #EFECE6; --paper2: #F6F4EF; --pencil: #8F897E; --rule: #2F2B27; --terra: #A5503A; --terra-soft: rgba(165, 80, 58, .12);
  --font: "Lesson Inter", Inter, -apple-system, system-ui, sans-serif; background: var(--paper); border-radius: 0; box-shadow: none; }
.stage.atlas.drafting .view { background: var(--paper); border-radius: 0; }
/* the sheet: a ruled border 14 px in, registration ticks at its corners and midpoints */
.stage.atlas.drafting .view::after { content: ''; position: absolute; inset: 14px; z-index: 3; pointer-events: none; border: 1px solid rgba(47, 43, 39, .55);
  background:
    linear-gradient(var(--rule), var(--rule)) 50% 0 / 1px 10px no-repeat, linear-gradient(var(--rule), var(--rule)) 50% 100% / 1px 10px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 0 50% / 10px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 100% 50% / 10px 1px no-repeat; }
.stage.atlas.drafting .view::before { content: ''; position: absolute; inset: 6px; z-index: 3; pointer-events: none;
  background:
    linear-gradient(var(--rule), var(--rule)) 0 8px / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 8px 0 / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 100% 8px / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) calc(100% - 8px) 0 / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 0 calc(100% - 8px) / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) 8px 100% / 1px 17px no-repeat,
    linear-gradient(var(--rule), var(--rule)) 100% calc(100% - 8px) / 17px 1px no-repeat, linear-gradient(var(--rule), var(--rule)) calc(100% - 8px) 100% / 1px 17px no-repeat; }
/* the title block: one ruled strip across the top of the sheet */
.stage.atlas.drafting .head { left: 14px; right: 14px; top: 14px; height: 58px; padding: 0 22px; border-radius: 0; background: rgba(239, 236, 230, .92);
  -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: inset 0 -1px 0 rgba(47, 43, 39, .55), inset 0 -4px 0 rgba(239, 236, 230, .92), inset 0 -5px 0 rgba(47, 43, 39, .35); }
.stage.atlas.drafting .wordmark { font: 500 11px/1 var(--font); letter-spacing: .2em; color: var(--rule); }
.stage.atlas.drafting .wordmark span { font-weight: 500; }
.stage.atlas.drafting .nav { gap: 0; align-items: center; }
.stage.atlas.drafting .nav button { height: 40px; padding: 0 18px; font: 400 21px/1 var(--font); letter-spacing: -.005em; color: #3A3632; }
.stage.atlas.drafting .nav button + button::before { content: '·'; position: absolute; left: -4px; color: var(--pencil); pointer-events: none; }
.stage.atlas.drafting .nav button[aria-current="page"] { color: var(--terra); background: var(--terra-soft); }
.stage.atlas.drafting .nav button[aria-current="page"]::after { display: none; }
.stage.atlas.drafting .nav button:disabled { color: #8F897E; }
.stage.atlas.drafting .top-actions button { height: 30px; border-radius: 0; font: 500 11px/1 var(--font); letter-spacing: .12em; text-transform: uppercase; }
.stage.atlas.drafting .top-actions .dark { border: 1px solid var(--terra); background: transparent; color: var(--terra); }
.stage.atlas.drafting .top-actions .outline { border: 1px solid rgba(47, 43, 39, .5); background: transparent; color: var(--rule); }
.stage.atlas.drafting .top-actions button:hover { transform: none; box-shadow: none; filter: brightness(.96); }
/* the dock: a paper card with a hairline border; the slider in ink with a terracotta handle */
.stage.atlas.drafting .dock { left: auto; right: 36px; bottom: 34px; width: 420px; padding: 10px 22px 6px 14px; border-radius: 0; border: 1px solid rgba(47, 43, 39, .45);
  background: rgba(246, 244, 239, .94); -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
.stage.atlas.drafting .timeline .play { background: transparent; border: 1px solid rgba(47, 43, 39, .45); border-radius: 0; color: var(--rule); }
.stage.atlas.drafting .tl { height: 44px; }
.stage.atlas.drafting .tl input { height: 44px; }
.stage.atlas.drafting .tl-groove { top: 16px; height: 1px; border-radius: 0; background: rgba(47, 43, 39, .55); }
.stage.atlas.drafting .tl-fill { top: 15.5px; height: 2px; border-radius: 0; background: var(--terra); }
.stage.atlas.drafting .tl-tick { display: block; top: 11px; width: 1px; height: 10px; margin-left: 0; border-radius: 0; background: rgba(47, 43, 39, .55); }
.stage.atlas.drafting .tl-tick.lit { background: var(--terra); }
.stage.atlas.drafting .tl-label:first-of-type { transform: none; }
.stage.atlas.drafting .tl-label { top: 30px; font: 500 10px/12px var(--font); letter-spacing: .14em; text-transform: uppercase; color: var(--pencil); }
.stage.atlas.drafting .tl-label.sel { color: var(--terra); }
.stage.atlas.drafting .tl-thumb { top: 16.5px; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: var(--terra); box-shadow: 0 0 0 3px var(--paper2); }
/* callouts: terracotta small caps on the paper, a hairline leader, a small ring on the part */
.stage.atlas.drafting .callout { padding: 2px 4px; border-radius: 0; background: transparent; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none;
  font: 500 11px/15px var(--font); letter-spacing: .16em; text-transform: uppercase; color: var(--terra); text-align: left; white-space: nowrap; }
.stage.atlas.drafting .callout:hover, .stage.atlas.drafting .callout.hot { box-shadow: inset 0 -1.5px 0 var(--terra); }
.stage.atlas.drafting .callout-dot { width: 6px; height: 6px; margin: -3px 0 0 -3px; background: var(--paper); box-shadow: 0 0 0 1.2px var(--terra); }
.stage.atlas.drafting .atlas-layer .lead, .stage.atlas.drafting .atlas-layer .lead.amber { stroke: var(--terra); stroke-width: 1; stroke-dasharray: 2 3; }
.stage.atlas.drafting .atlas-layer .lead.hot { stroke-width: 1.4; stroke-dasharray: none; }
/* the drawer and other cards: paper with a hairline border, no glass */
.stage.atlas.drafting .drawer, .stage.atlas.drafting .tour-pill, .stage.atlas.drafting .counters { border-radius: 0; background: rgba(246, 244, 239, .96); -webkit-backdrop-filter: none; backdrop-filter: none;
  box-shadow: none; border: 1px solid rgba(47, 43, 39, .45); color: var(--rule); }
.stage.atlas.drafting .tour-pill .tsay { color: #4A453F; }
.stage.atlas.drafting .tour-pill .bar span { background: var(--terra); }
`;
