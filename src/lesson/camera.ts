// The camera chrome (Lesson.chrome "camera"): a camera-first, dark interface, after the creator's two reference pictures
// of the aperture lesson (showcases/photography/refs-v2): matte charcoal hardware, shutter amber for what is live and
// what to press, a pass green, monospace telemetry, frosted dark glass over the picture so the photo breathes.
// Its CSS restyles the card chrome's own elements (ui.ts, tools.ts) under .stage.camera. CameraChrome adds what the card
// chrome has not: a reading card that folds to a pill, iris drawings at the scale's ends, a round shutter button on the
// picture's right edge, the viewfinder's telemetry and focus point (it confirms with a beep as the camera settles), a
// live histogram by the light meter, a picture-in-picture viewfinder beside the lens, a passed task that folds to a
// badge once the learner turns on (so it never contradicts the picture), and the capture's blackout and its print.
import type { Lesson, State, Step } from './types.ts';

const AMBER = '#F8A933', GREEN = '#69A65F', RED = '#E5604F';

export const CAMERA_CSS = `
.stage.camera {
  --canvas: #0E1013; --surface: #14171B; --subtle: #1C2025; --border: rgba(255, 255, 255, .10); --ink: #EDEAE4; --ink2: #A3A9B0;
  --teal: ${AMBER}; --teal-strong: ${AMBER}; --teal-soft: rgba(248, 169, 51, .16); --blue: ${AMBER}; --amber: ${AMBER}; --coral: ${RED}; --mint: ${GREEN}; --mint-soft: rgba(105, 166, 95, .16);
  --e1: 0 10px 30px rgba(0, 0, 0, .35); --e2: 0 16px 40px rgba(0, 0, 0, .5);
  --glass: rgba(13, 15, 18, .72); --line: rgba(255, 255, 255, .09); --hair: rgba(255, 255, 255, .16);
  --font: "Lesson Inter", "Lesson DM Sans", Inter, -apple-system, system-ui, sans-serif;
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  background: radial-gradient(120% 90% at 10% 0%, #191C21 0%, #111316 46%, #0C0E10 100%); border: 1px solid #23272D; border-radius: 22px;
  box-shadow: 0 30px 80px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .05);
}
.stage.camera :focus-visible { outline: 2px solid ${AMBER}; outline-offset: 2px; }
/* the header: the step's number in amber, its title in spaced monospace capitals, dark keys, a segmented progress */
.stage.camera .head { top: 18px; height: 44px; gap: 14px; }
.stage.camera .badge { width: 36px; height: 36px; background: ${AMBER}; color: #1B1307; font: 700 14px/36px var(--mono); box-shadow: 0 0 18px rgba(248, 169, 51, .35); }
.stage.camera .title { flex: 0 1 auto; max-width: 300px; font: 500 19px/26px var(--mono); letter-spacing: .16em; color: #E6E8EA; }
.stage.camera .icon { width: 40px; height: 40px; border-radius: 11px; border: 1px solid #2A2F36; background: #171A1F; color: #C9CDD2; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04); }
.stage.camera .icon:hover:not(:disabled) { transform: translateY(-1px); border-color: #4A4236; box-shadow: 0 6px 16px rgba(0, 0, 0, .4); }
.stage.camera .icon:disabled { opacity: .35; }
.stage.camera .rail { flex: 1; justify-content: center; margin: 0 6px; gap: 0; }
.stage.camera .rail button { width: 40px; height: 40px; }
.stage.camera .rail button::after { width: 34px; height: 7px; border-radius: 4px; background: #3A3122; box-shadow: none; transition: background 280ms, box-shadow 280ms; }
.stage.camera .rail button:disabled::after { background: #33291B; }
.stage.camera .rail button.done::after { background: ${GREEN}; box-shadow: 0 0 10px rgba(105, 166, 95, .35); }
.stage.camera .rail button.now::after { background: ${AMBER}; box-shadow: 0 0 12px rgba(248, 169, 51, .65); }
/* the picture */
.stage.camera .view { background: #08090B; border-radius: 16px; box-shadow: 0 0 0 1px rgba(255, 255, 255, .06), 0 20px 50px rgba(0, 0, 0, .5); }
.stage.camera .seam { border-color: #121417; }
.stage.camera .nogl { background: #101215; }
/* pins and tips: dark glass, an amber point */
.stage.camera .pins line { stroke: ${AMBER}; stroke-width: 1.5; stroke-dasharray: 3 3; }
.stage.camera .pin-dot { background: #101215; box-shadow: 0 0 0 2px ${AMBER}, 0 0 14px rgba(248, 169, 51, .7); }
.stage.camera .pin-label { border: 1px solid var(--hair); background: var(--glass); color: #F1EEE8; font: 600 13px/16px var(--font); box-shadow: 0 8px 22px rgba(0, 0, 0, .4); }
.stage.camera .pin-label .i { background: ${AMBER}; color: #1B1307; }
.stage.camera .tip { background: #16191D; border: 1px solid var(--hair); color: #E4E1DB; box-shadow: var(--e2); }
/* the reading card: frosted dark glass that folds to a pill */
.stage.camera .card { left: 18px; top: 18px; width: 318px; padding: 15px 17px 16px; border: 1px solid var(--hair); border-left: 1px solid var(--hair); border-radius: 14px;
  background: linear-gradient(180deg, rgba(52, 46, 40, .62), rgba(26, 23, 20, .62)); -webkit-backdrop-filter: blur(14px) saturate(1.15); backdrop-filter: blur(14px) saturate(1.15); box-shadow: 0 14px 36px rgba(0, 0, 0, .38); }
.stage.camera .card h3 { display: flex; align-items: center; gap: 8px; margin: 0 0 6px; font: 600 16px/22px var(--font); color: #F6F3ED; }
.stage.camera .card h3 .fold { margin-left: auto; flex: none; width: 26px; height: 26px; padding: 0; border-radius: 8px; border: 1px solid var(--line); background: rgba(255, 255, 255, .04); color: #B9BEC5; display: grid; place-items: center; cursor: pointer; }
.stage.camera .card h3 .fold:hover { border-color: rgba(248, 169, 51, .55); color: ${AMBER}; }
.stage.camera .card h3 .fold svg { width: 14px; height: 14px; transition: transform 200ms var(--lift); }
.stage.camera .card p { font: 400 15.5px/23px var(--font); color: #E2DDD5; }
.stage.camera .panel.end .card { padding: 0; background: none; border: 0; }
.stage.camera .card strong { color: #FFFFFF; font-weight: 650; }
.stage.camera .card.folded { width: auto; max-width: 300px; padding: 7px 8px 7px 14px; border-radius: 9999px; }
.stage.camera .card.folded h3 { margin: 0; font-size: 14px; line-height: 20px; }
.stage.camera .card.folded h3 .fold svg { transform: rotate(180deg); }
.stage.camera .card.folded > :not(h3) { display: none; }
/* the split step's panel */
.stage.camera .panel { background: radial-gradient(130% 62% at 0% 0%, rgba(255, 150, 30, .2), rgba(0, 0, 0, 0) 62%), #141210; border-right: 1px solid var(--line); padding: 22px 22px 100px; }
.stage.camera .panel .card { position: static; width: auto; background: rgba(255, 255, 255, .025); border: 1px solid var(--hair); border-left: 1px solid var(--hair); border-radius: 14px; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: none; }
.stage.camera .kicker { font: 600 11.5px/16px var(--mono); letter-spacing: .14em; color: #8E949B; }
.stage.camera .prompt { font: 500 15px/22px var(--font); color: #EDEAE4; }
.stage.camera .prompt .tick { background: rgba(248, 169, 51, .14); color: ${AMBER}; }
.stage.camera .hint-toggle { color: #A3A9B0; }
.stage.camera .hint { background: rgba(255, 255, 255, .04); color: #C3C7CC; }
.stage.camera .status { font: 500 15px/22px var(--font); color: #EEF2EC; padding: 12px 14px; }
.stage.camera .status.pass { background: rgba(105, 166, 95, .16); box-shadow: inset 0 0 0 1px rgba(105, 166, 95, .45); }
.stage.camera .status.retry { background: rgba(229, 96, 79, .14); box-shadow: inset 0 0 0 1px rgba(229, 96, 79, .5); color: #F6E4E0; }
.stage.camera .status.settled { align-self: flex-start; padding: 6px 12px 6px 8px; border-radius: 9999px; font: 600 13px/18px var(--font); }
.stage.camera .checklist li { color: #E6E3DD; }
.stage.camera .checklist .mark { background: ${GREEN}; color: #0F150E; }
.stage.camera .checklist .mark.num { background: rgba(248, 169, 51, .14); color: ${AMBER}; }
.stage.camera .xp { background: rgba(248, 169, 51, .14); box-shadow: inset 0 0 0 1px rgba(248, 169, 51, .5); color: #F6DDB0; }
/* buttons: shutter amber for the way on */
.stage.camera .primary { height: 42px; border-radius: 11px; background: linear-gradient(180deg, #FFB948, #F5A21F); color: #1B1307; font: 650 15px/1 var(--font); box-shadow: 0 6px 18px rgba(248, 169, 51, .28), inset 0 1px 0 rgba(255, 255, 255, .35); }
.stage.camera .primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 26px rgba(248, 169, 51, .42), inset 0 1px 0 rgba(255, 255, 255, .35); }
.stage.camera .primary:disabled { background: #202328; color: #6A7077; box-shadow: inset 0 0 0 1px #2C3036; }
.stage.camera .primary.ready { animation: cam-ready 900ms var(--lift) 1; }
@keyframes cam-ready { 30% { box-shadow: 0 0 0 7px rgba(248, 169, 51, .28); } }
.stage.camera .secondary { border: 1px solid #353A41; background: rgba(255, 255, 255, .03); color: #E8E5DF; }
.stage.camera .secondary:hover { border-color: #4A4236; box-shadow: none; }
.stage.camera .split .continue, .stage.camera .actions { left: 22px; bottom: 22px; width: 321px; }
.stage.camera .split .continue { height: 52px; border-radius: 13px; font-size: 17px; }
.stage.camera .actions .again { color: #A3A9B0; }
/* the dock: slim frosted dark glass */
.stage.camera .dock { bottom: 14px; padding: 8px 18px 6px; gap: 2px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, .12); background: rgba(12, 14, 17, .8); -webkit-backdrop-filter: blur(16px) saturate(1.2); backdrop-filter: blur(16px) saturate(1.2); box-shadow: 0 18px 44px rgba(0, 0, 0, .5); }
.stage.camera .lab .dock { left: 96px; width: 720px; }
.stage.camera .split .dock { left: 383px; width: 511px; }
.stage.camera .taskrow { min-height: 42px; padding-bottom: 6px; margin-bottom: 0; border-bottom: 1px solid var(--line); gap: 12px; }
.stage.camera .taskrow .prompt { font: 500 15px/21px var(--font); }
.stage.camera .taskrow.pass .tick { background: ${AMBER}; color: #1B1307; }
.stage.camera .taskrow.retry .tick { background: ${RED}; color: #fff; }
.stage.camera .taskrow.settled .tick { background: rgba(105, 166, 95, .22); color: ${GREEN}; }
.stage.camera .taskrow.settled .prompt .text { color: #A9B0A6; font-size: 13.5px; }
.stage.camera .chip { background: rgba(255, 255, 255, .06); box-shadow: inset 0 0 0 1px var(--line); color: #BFC4CA; font: 600 12px/26px var(--mono); }
/* the f-stop scale: nodes on a hairline, the stop under each, the chosen one ringed in amber */
.stage.camera .scale { column-gap: 12px; }
.stage.camera .ends { height: 22px; font: 600 11.5px/16px var(--font); letter-spacing: .09em; color: #8F959C; }
.stage.camera .readout { gap: 7px; font: 600 14px/18px var(--mono); color: #F1EEE8; }
.stage.camera .readout .light { font: 500 12.5px/16px var(--mono); color: #9AA0A7; letter-spacing: 0; }
.stage.camera .readout svg { width: 18px; height: 18px; }
.stage.camera .scale > span[aria-hidden] svg.iris, .stage.camera .scale > span .cam-iris { width: 30px; height: 30px; }
.stage.camera .track { height: 36px; }
.stage.camera .groove { top: 17px; height: 2px; background: rgba(255, 255, 255, .14); box-shadow: none; }
.stage.camera .fill { top: 17px; height: 2px; background: rgba(248, 169, 51, .28); box-shadow: none; }
.stage.camera .stop { top: 18px; background: #121417; box-shadow: 0 0 0 1.5px rgba(255, 255, 255, .32); }
.stage.camera .stop.lit { box-shadow: 0 0 0 1.5px rgba(248, 169, 51, .85); }
.stage.camera .thumb { top: 18px; width: 24px; height: 24px; margin: -12px 0 0 -12px; background: #121417; box-shadow: 0 0 0 2.5px ${AMBER}, 0 0 16px rgba(248, 169, 51, .65); }
.stage.camera .scale.focus .thumb, .stage.camera .scale.hover .thumb { box-shadow: 0 0 0 2.5px ${AMBER}, 0 0 0 7px rgba(248, 169, 51, .22), 0 0 18px rgba(248, 169, 51, .7); }
.stage.camera .flag { background: ${AMBER}; color: #1B1307; font: 700 13px/16px var(--mono); }
.stage.camera .pills { height: 26px; }
.stage.camera .pill { height: 24px; border: 1.5px solid transparent; background: none; color: #C2C7CD; font: 600 13px/21px var(--mono); }
.stage.camera .pill.wide, .stage.camera .pill.mid, .stage.camera .pill.f11, .stage.camera .pill.f16, .stage.camera .pill.f22 { background: none; border-color: transparent; }
.stage.camera .pill:hover { color: #FFFFFF; }
.stage.camera .pill.sel { border: 1.5px solid ${AMBER}; background: rgba(248, 169, 51, .1); color: ${AMBER}; line-height: 21px; box-shadow: 0 0 12px rgba(248, 169, 51, .25); }
.stage.camera .scale.irises .track { height: 44px; }
.stage.camera .scale.irises .groove, .stage.camera .scale.irises .fill { opacity: 0; }
.stage.camera .scale.irises .stop { top: 22px; width: 30px !important; height: 30px !important; background: none; box-shadow: none; opacity: .72; transition: opacity 160ms, transform 160ms var(--spring); }
.stage.camera .scale.irises .stop.lit { box-shadow: none; }
.stage.camera .scale.irises .stop svg { display: block; width: 30px; height: 30px; }
.stage.camera .scale.irises .thumb { top: 22px; width: 38px; height: 38px; margin: -19px 0 0 -19px; background: none; }
.stage.camera .scale.irises > span[aria-hidden] { visibility: hidden; }
.stage.camera .split .ends { justify-content: space-between; }
.stage.camera .split .ends > span:not(.readout) { visibility: visible; font-size: 10.5px; }
.stage.camera .split .readout .light { font-size: 11px; }
/* the viewfinder: white corner marks, the stop as a recording badge, telemetry, a focus point */
.stage.camera .vf svg.marks path:not([stroke-linecap]) { stroke: rgba(255, 255, 255, .3); }
.stage.camera .vf svg.marks path[stroke-linecap] { stroke: rgba(255, 255, 255, .82); stroke-width: 2; }
.stage.camera .vf-badge { top: 14px; height: 32px; padding: 0 14px 0 11px; background: rgba(10, 11, 13, .66); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); font: 650 15px/32px var(--mono); color: #F4F1EA; }
.stage.camera .vf-badge .dot { width: 9px; height: 9px; background: #E24B3E; box-shadow: 0 0 10px rgba(226, 75, 62, .9); animation: cam-rec 1.6s ease-in-out infinite; }
@keyframes cam-rec { 50% { opacity: .45; } }
.cam-tele { position: absolute; z-index: 2; right: 66px; top: 20px; display: flex; gap: 11px; padding: 5px 10px; border-radius: 8px; background: rgba(10, 11, 13, .5); font: 600 11.5px/14px var(--mono); letter-spacing: .04em; color: #E9E5DD; pointer-events: none; text-shadow: 0 1px 2px rgba(0, 0, 0, .6); }
.cam-tele b { color: ${AMBER}; font-weight: 700; }
.cam-tele .mode { padding: 0 5px; border-radius: 4px; background: rgba(248, 169, 51, .18); color: ${AMBER}; }
.cam-tele .ev.plus { color: #FFD08A; } .cam-tele .ev.minus { color: #9DB3D6; }
.cam-af { position: absolute; z-index: 2; width: 64px; height: 44px; margin: -22px 0 0 -32px; pointer-events: none; opacity: 0; transition: opacity 200ms; }
.cam-af.on { opacity: 1; }
.cam-af svg { width: 100%; height: 100%; overflow: visible; }
.cam-af path { fill: none; stroke: rgba(255, 255, 255, .85); stroke-width: 2; }
.cam-af.lock path { stroke: #7EE08B; filter: drop-shadow(0 0 4px rgba(126, 224, 139, .8)); }
.stage.camera .reticle { width: 58px; height: 46px; margin: -23px 0 0 -29px; border: 0; border-radius: 0; box-shadow: none; background:
  linear-gradient(${AMBER}, ${AMBER}) 0 0 / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 0 0 / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 100% 0 / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 100% 0 / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 0 100% / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 0 100% / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 100% 100% / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 100% 100% / 2px 12px no-repeat; filter: drop-shadow(0 0 3px rgba(0, 0, 0, .6)); }
.stage.camera .reticle.good { background:
  linear-gradient(#7EE08B, #7EE08B) 0 0 / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 0 0 / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 100% 0 / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 100% 0 / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 0 100% / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 0 100% / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 100% 100% / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 100% 100% / 2px 12px no-repeat; }
.stage.camera .reticle span { top: 52px; background: rgba(10, 11, 13, .78); color: #EDEAE4; font: 600 12px/16px var(--font); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); }
.stage.camera .reticle span b { color: #FFC56B; }
.stage.camera .reticle.good span b { color: #9BE6A4; }
/* the loupe: a dark-rimmed lens with amber focus brackets */
.stage.camera .loupe { box-shadow: 0 0 0 1.5px rgba(255, 244, 225, .85), 0 0 18px rgba(255, 190, 110, .25), 0 18px 40px rgba(0, 0, 0, .5); background: #0B0C0E; }
.stage.camera .loupe::after { content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none; background:
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cg fill='none' stroke='%23F8A933' stroke-width='2.4' stroke-linecap='square'%3E%3Cpath d='M26 37V26h11M63 26h11v11M74 63v11H63M37 74H26V63'/%3E%3C/g%3E%3C/svg%3E") center / 100% 100% no-repeat,
  radial-gradient(circle, rgba(0, 0, 0, 0) 78%, rgba(0, 0, 0, .22) 100%); }
.stage.camera .loupe-tag { background: rgba(10, 11, 13, .8); color: #EDEAE4; font: 600 12px/16px var(--font); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); }
/* the comparison's divider */
.stage.camera .compare .divider::before { background: rgba(255, 255, 255, .92); box-shadow: 0 0 10px rgba(0, 0, 0, .5); }
.stage.camera .compare .divider span { background: #15181C; color: ${AMBER}; box-shadow: 0 0 0 1.5px rgba(248, 169, 51, .7), 0 8px 20px rgba(0, 0, 0, .5); }
.stage.camera .compare .side { top: 16px; background: rgba(10, 11, 13, .72); font: 650 13px/18px var(--mono); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); }
.stage.camera .ring-arrows .arc { stroke: ${AMBER}; filter: drop-shadow(0 0 6px rgba(248, 169, 51, .55)); }
/* the light meter: EV in amber, a balanced zone, the histogram beside it */
.stage.camera .meter { grid-template-columns: 96px 150px 1fr; gap: 12px; padding: 4px 0 2px; }
.stage.camera .meter .ev { min-width: 0; width: 150px; }
.stage.camera .meter .ev span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stage.camera .panel .meter { grid-template-columns: 96px 1fr; row-gap: 6px; padding: 10px 12px; border-radius: 12px; background: rgba(255, 255, 255, .03); box-shadow: inset 0 0 0 1px var(--line); }
.stage.camera .panel .meter .ev { width: auto; }
.stage.camera .panel .meter .scale-ev { grid-column: 1 / -1; height: 38px; }
.stage.camera .panel .meter .ev b { font-size: 19px; line-height: 22px; }
.stage.camera .panel .meter .cam-histo { width: 90px; height: 44px; }
.stage.camera .panel:has(.meter) { gap: 10px; }
.stage.camera .panel:has(.meter) .card p { font-size: 14px; line-height: 20.5px; }
.stage.camera .panel:has(.meter) .kicker { display: none; }
.stage.camera .panel:has(.meter) .status { padding: 8px 12px; font-size: 14px; line-height: 19px; }
.stage.camera .meter .ev b { font: 700 22px/26px var(--mono); color: ${AMBER}; }
.stage.camera .meter .ev span { font: 600 11px/15px var(--mono); letter-spacing: .06em; color: #969CA3; }
.stage.camera .meter .scale-ev { height: 44px; }
.stage.camera .meter .bar { top: 14px; height: 6px; background: linear-gradient(90deg, #FFE3B0, #6B5634 42%, #2A2D31 50%, #1A1C20 58%, #0B0C0E); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08); }
.stage.camera .meter .zone { position: absolute; top: 9px; height: 16px; width: 12.5%; margin-left: -6.25%; border-radius: 4px; box-shadow: inset 0 0 0 1.5px rgba(105, 166, 95, .8); background: rgba(105, 166, 95, .12); }
.stage.camera .meter .tick { background: #5C6269; } .stage.camera .meter .tick.major { background: #9AA0A7; }
.stage.camera .meter .lab { font: 600 11px/12px var(--mono); color: #9AA0A7; }
.stage.camera .meter .needle { top: 1px; border-top-color: ${AMBER}; filter: drop-shadow(0 0 4px rgba(248, 169, 51, .8)); }
.cam-histo { position: relative; width: 96px; height: 50px; border-radius: 8px; background: #0B0C0E; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); overflow: hidden; }
.cam-histo canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.cam-histo .clip { position: absolute; top: 3px; bottom: 3px; width: 3px; border-radius: 2px; background: ${RED}; box-shadow: 0 0 8px rgba(229, 96, 79, .9); opacity: 0; transition: opacity 160ms; }
.cam-histo .clip.l { left: 2px; } .cam-histo .clip.r { right: 2px; }
.cam-histo .clip.on { opacity: 1; }
.cam-histo i { position: absolute; left: 6px; top: 3px; font: 700 8.5px/10px var(--mono); letter-spacing: .08em; color: #7D838A; font-style: normal; }
/* the ring's readout, the view buttons, the answers */
.stage.camera .ringctl .stopchip { background: #101215; box-shadow: inset 0 0 0 1px rgba(248, 169, 51, .45), 0 0 14px rgba(248, 169, 51, .15); color: ${AMBER}; font: 700 18px/1 var(--mono); }
.stage.camera .ringctl .how { color: #A3A9B0; }
.stage.camera .ringctl .how kbd { background: #1C2025; box-shadow: inset 0 0 0 1px #33383F; color: #E8E5DF; }
.stage.camera .views button { border: 1px solid #30353C; background: rgba(255, 255, 255, .03); color: #E8E5DF; }
.stage.camera .views button[aria-pressed="true"] { background: rgba(248, 169, 51, .12); border-color: ${AMBER}; box-shadow: inset 0 0 0 1px ${AMBER}; color: ${AMBER}; }
.stage.camera .answer { border: 1px solid #2E3339; background: rgba(255, 255, 255, .03); color: #F1EEE8; font: 650 17px/1.2 var(--mono); }
.stage.camera .answer:hover:not(:disabled) { border-color: #4A4236; box-shadow: none; }
.stage.camera .answer .letter { background: #1F2328; color: #A3A9B0; font-family: var(--mono); }
.stage.camera .answer.right { border-color: ${GREEN}; background: rgba(105, 166, 95, .14); }
.stage.camera .answer.wrong { border-color: ${RED}; background: rgba(229, 96, 79, .12); }
.stage.camera .answer.right .letter { background: ${GREEN}; color: #0F150E; }
.stage.camera .answer.wrong .letter { background: ${RED}; color: #fff; }
.stage.camera .celebrate .trophy { background: rgba(248, 169, 51, .14); color: ${AMBER}; }
.stage.camera .progress .row { color: #A3A9B0; }
.stage.camera .progress .track2 { background: #1C2025; box-shadow: inset 0 0 0 1px var(--line); }
.stage.camera .progress .fill2 { background: linear-gradient(90deg, ${GREEN}, #8CCB7E); }
/* the shutter: a round button on the picture's right edge, the capture's blackout and its print */
.cam-shutter { position: absolute; z-index: 6; right: 18px; top: 50%; width: 64px; height: 64px; margin-top: -54px; padding: 0; border: 0; border-radius: 50%; cursor: pointer; background: radial-gradient(circle at 50% 38%, #FFFFFF, #E2DED6 62%, #BEB9B0); box-shadow: 0 0 0 4px rgba(12, 14, 17, .85), 0 0 0 5.5px rgba(255, 255, 255, .55), 0 12px 30px rgba(0, 0, 0, .55); transition: transform 120ms var(--lift), box-shadow 160ms; }
.cam-shutter::after { content: ''; position: absolute; inset: 9px; border-radius: 50%; background: radial-gradient(circle at 50% 35%, #FFC260, ${AMBER} 70%); box-shadow: inset 0 1px 2px rgba(255, 255, 255, .6), inset 0 -2px 4px rgba(120, 60, 0, .35); }
.cam-shutter:hover { box-shadow: 0 0 0 4px rgba(12, 14, 17, .85), 0 0 0 5.5px ${AMBER}, 0 0 26px rgba(248, 169, 51, .45), 0 12px 30px rgba(0, 0, 0, .55); }
.cam-shutter:active, .cam-shutter.press { transform: scale(.92); }
.cam-shutter-label { position: absolute; z-index: 6; right: 18px; top: 50%; width: 64px; margin-top: 18px; text-align: center; font: 700 10.5px/12px var(--mono); letter-spacing: .14em; color: #F1EEE8; text-shadow: 0 1px 3px rgba(0, 0, 0, .8); pointer-events: none; }
.stage.camera .flash { background: #000; }
.stage.camera .flash.go { animation: cam-blackout 340ms ease-out; }
@keyframes cam-blackout { 0%, 42% { opacity: 1; } 100% { opacity: 0; } }
.cam-print { position: absolute; z-index: 7; width: 214px; padding: 9px 9px 11px; border-radius: 4px; background: linear-gradient(180deg, #F7F4EC, #ECE7DC); box-shadow: 0 20px 44px rgba(0, 0, 0, .55), 0 2px 0 rgba(255, 255, 255, .6) inset; color: #1D1B17; transform-origin: 80% 100%; }
.cam-print canvas { display: block; width: 196px; height: 111px; border-radius: 2px; background: #111; }
.cam-print .exif { margin-top: 8px; font: 600 10.5px/13px var(--mono); letter-spacing: .03em; color: #4C4840; }
.cam-print .verdict { display: flex; align-items: center; gap: 7px; margin-top: 4px; font: 650 13.5px/18px var(--font); }
.cam-print .stamp { margin-left: auto; padding: 2px 7px; border-radius: 4px; border: 1.5px solid currentColor; font: 800 10px/13px var(--mono); letter-spacing: .12em; transform: rotate(-6deg); }
.cam-print.ok .stamp { color: #2F7A3A; } .cam-print.no .stamp { color: #B2402F; }
.cam-print.in { animation: cam-print-in 700ms cubic-bezier(.2, .9, .25, 1.15) both; }
.cam-print.out { animation: cam-print-out 260ms ease-in both; }
@keyframes cam-print-in { 0% { opacity: 0; translate: 120px 30px; rotate: 14deg; scale: .6; } 60% { opacity: 1; } 100% { opacity: 1; translate: 0 0; rotate: -3deg; scale: 1; } }
@keyframes cam-print-out { to { opacity: 0; translate: 0 18px; } }
.cam-print .x { position: absolute; right: -9px; top: -9px; width: 26px; height: 26px; padding: 0; border-radius: 50%; border: 0; background: #1B1E22; color: #E8E5DF; display: grid; place-items: center; cursor: pointer; box-shadow: 0 4px 10px rgba(0, 0, 0, .5); }
.cam-print .x svg { width: 12px; height: 12px; }
/* the picture in picture: the live viewfinder beside the lens */
.cam-pip { position: absolute; z-index: 4; left: 380px; top: 14px; width: 214px; padding: 8px; border-radius: 14px; background: rgba(12, 14, 17, .78); border: 1px solid rgba(255, 255, 255, .14); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); box-shadow: 0 16px 36px rgba(0, 0, 0, .5); pointer-events: none; }
.cam-pip .frame { position: relative; width: 198px; height: 107px; border-radius: 8px; overflow: hidden; background: #050607; }
.cam-pip canvas { display: block; width: 100%; height: 100%; }
.cam-pip .frame::after { content: ''; position: absolute; inset: 8px; background:
  linear-gradient(#fff, #fff) 0 0 / 12px 1.5px no-repeat, linear-gradient(#fff, #fff) 0 0 / 1.5px 12px no-repeat,
  linear-gradient(#fff, #fff) 100% 0 / 12px 1.5px no-repeat, linear-gradient(#fff, #fff) 100% 0 / 1.5px 12px no-repeat,
  linear-gradient(#fff, #fff) 0 100% / 12px 1.5px no-repeat, linear-gradient(#fff, #fff) 0 100% / 1.5px 12px no-repeat,
  linear-gradient(#fff, #fff) 100% 100% / 12px 1.5px no-repeat, linear-gradient(#fff, #fff) 100% 100% / 1.5px 12px no-repeat; opacity: .8; }
.cam-pip .cap { display: flex; justify-content: space-between; align-items: center; margin-top: 7px; padding: 0 2px; font: 600 11px/14px var(--mono); letter-spacing: .08em; color: #9AA0A7; }
.cam-pip .cap b { color: ${AMBER}; font-size: 12.5px; letter-spacing: .02em; }
.cam-pip .cap .rec { display: inline-flex; align-items: center; gap: 6px; }
.cam-pip .cap .rec::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #E24B3E; box-shadow: 0 0 8px rgba(226, 75, 62, .9); }
@media (prefers-reduced-motion: reduce) { .cam-print.in { animation: none; } .stage.camera .vf-badge .dot { animation: none; } }
:host([reduced-motion]) .cam-print.in { animation: none; }
:host([reduced-motion]) .stage.camera .vf-badge .dot { animation: none; }
`;

const ICON = {
  fold: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5L7 5l3.5 3.5"/></svg>',
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
  close: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>',
};

/**
 * An iris of nine blades as a small drawing, for a dark ground: brushed blades round an opening `open` (0 a pinhole …
 * 1 wide), its nine-sided hole turning a little as it closes, as the lens's does.
 */
export function camIris(open: number, size = 30): string {
  const o = Math.max(0, Math.min(1, open)), c = 16, R = 14.2, r = 1.6 + 10.2 * o, turn = (1 - o) * .35;
  const hole: string[] = [], seams: string[] = [];
  for (let i = 0; i < 9; i++) {
    const a = turn + i * 2 * Math.PI / 9, x = c + r * Math.cos(a), y = c + r * Math.sin(a);
    hole.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    // each blade's edge runs on from its corner of the hole to the rim, tangent to the hole
    const t = a + Math.PI / 2 + .55, L = R * 1.2;
    seams.push(`M${x.toFixed(2)} ${y.toFixed(2)}L${(x + Math.cos(t) * L).toFixed(2)} ${(y + Math.sin(t) * L).toFixed(2)}`);
  }
  const id = `ci${Math.round(o * 1000)}`;
  return `<svg viewBox="0 0 32 32" class="cam-iris" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#5A6069"/><stop offset="1" stop-color="#23272C"/></radialGradient><clipPath id="${id}c"><circle cx="${c}" cy="${c}" r="${R}"/></clipPath></defs><circle cx="${c}" cy="${c}" r="${R + 1.3}" fill="#0F1113" stroke="#8C9198" stroke-width="1"/><circle cx="${c}" cy="${c}" r="${R}" fill="url(#${id})"/><path d="${seams.join('')}" stroke="#14171A" stroke-width=".9" clip-path="url(#${id}c)"/><polygon points="${hole.join(' ')}" fill="#FFF3D9"/><circle cx="${c}" cy="${c}" r="${Math.max(.5, r * .55).toFixed(2)}" fill="#FFFFFF" opacity=".55"/></svg>`;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e;
};
const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

export class CameraChrome {
  private step: Step | null = null;
  private folded = false;
  private knobs: Record<string, number> = {};
  private tele: HTMLElement | null = null;
  private af: { el: HTMLElement; on: string; anchor: string } | null = null;
  private histo: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; l: HTMLElement; r: HTMLElement; small: HTMLCanvasElement; sctx: CanvasRenderingContext2D; at: number } | null = null;
  private pip: { root: HTMLElement; canvas: HTMLCanvasElement; stop: HTMLElement } | null = null;
  private print: HTMLElement | null = null;
  private shutter: HTMLButtonElement | null = null;
  private extra: HTMLElement[] = [];
  private lockTimer = 0;
  /** The picture in picture is to be drawn again (a knob moved, the step opened). */
  pipDue = false;

  constructor(private readonly stage: HTMLElement, private readonly view: HTMLElement, private readonly lesson: Lesson) {}

  private get spec(): NonNullable<Lesson['camera']> { return this.lesson.camera ?? {}; }
  private get knobName() { return this.spec.knob ?? Object.keys(this.lesson.knobs)[0]; }

  /** A step shown (its panels already in the view): what the camera chrome adds to it. */
  show(step: Step, state: State, passed: boolean, layer: HTMLElement[]) {
    this.dispose();
    this.step = step; this.knobs = { ...state.knobs }; this.layer = layer; this.touchedStep = false;
    this.decorateCard();
    // the scale's ends: iris drawings, wide open on the left and closed down on the right
    this.all('.scale').forEach(s => {
      const ends = [...s.children].filter(c => c.tagName === 'SPAN' && c.querySelector('svg.iris'));
      if (ends[0]) ends[0].innerHTML = camIris(1);
      if (ends[1]) ends[1].innerHTML = camIris(.06);
      // a light meter's step: each stop drawn as its iris (the reference's row of apertures)
      if (step.meter) {
        s.classList.add('irises');
        const stops = [...s.querySelectorAll<HTMLElement>('.stop')], n = stops.length;
        stops.forEach((e, i) => { e.innerHTML = camIris(Math.pow(2, -i / 2 * 8 / Math.max(1, n - 1)), 30); });
      }
    });
    // a capture step: the shutter on the picture's right edge, in place of the task row's button
    const cap = this.one<HTMLButtonElement>('.capture');
    if (cap) {
      const b = this.shutter = el('button', 'cam-shutter') as HTMLButtonElement;
      b.type = 'button'; b.setAttribute('aria-label', 'Capture: press the shutter');
      b.onclick = () => { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 140); cap.click(); };
      cap.style.display = 'none';
      const label = el('span', 'cam-shutter-label', 'CAPTURE');
      this.view.append(b, label); this.extra.push(b, label);
    }
    // the viewfinder's telemetry and focus point
    if (step.viewfinder) {
      this.tele = el('div', 'cam-tele'); this.tele.setAttribute('aria-hidden', 'true');
      this.view.append(this.tele); this.extra.push(this.tele);
      const af = step.af;
      if (af) {
        const e = el('div', 'cam-af', '<svg viewBox="0 0 64 44"><path d="M0 12V0h14M50 0h14v12M64 32v12H50M14 44H0V32"/></svg>');
        this.view.append(e); this.extra.push(e);
        this.af = { el: e, on: af.on, anchor: af.anchor };
      }
    }
    // the light meter: a balanced zone round its 0, and the picture's histogram beside it
    const meter = this.one('.meter');
    const panel = this.one('.panel');
    if (meter && panel) panel.insertBefore(meter, panel.querySelector('.status') ?? null);
    if (meter) {
      const sc = meter.querySelector<HTMLElement>('.scale-ev'), zeroLab = [...meter.querySelectorAll<HTMLElement>('.lab')].find(l => l.textContent === '0');
      if (sc && zeroLab) { const z = el('span', 'zone'); z.style.left = zeroLab.style.left; sc.prepend(z); }
      const box = el('div', 'cam-histo'), canvas = el('canvas'), l = el('span', 'clip l'), r = el('span', 'clip r');
      canvas.width = 192; canvas.height = 100;
      box.append(canvas, l, r, el('i', undefined, 'HIST'));
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'The picture\'s histogram: its tones from dark on the left to bright on the right');
      meter.prepend(box);
      const small = el('canvas'); small.width = 120; small.height = 64;
      this.histo = { canvas, ctx: canvas.getContext('2d')!, l, r, small, sctx: small.getContext('2d', { willReadFrequently: true })!, at: 0 };
    }
    // the picture in picture: the photo through the lens, live, beside the lens itself
    const pip = step.pip;
    if (pip) {
      const root = el('div', 'cam-pip'), frame = el('div', 'frame'), canvas = el('canvas'), stop = el('b');
      root.setAttribute('role', 'img'); root.setAttribute('aria-label', 'The viewfinder: the photo through the lens at the stop the ring is on');
      frame.append(canvas);
      const cap2 = el('div', 'cap'); cap2.append(el('span', 'rec', esc(pip.label ?? 'VIEWFINDER')), stop);
      root.append(frame, cap2);
      this.view.append(root); this.extra.push(root);
      this.pip = { root, canvas, stop };
      this.pipDue = true;
    }
    this.knob(this.knobName, state.knobs[this.knobName] ?? 0);
    // a step passed before and opened at a stop its task no longer holds: its success folds at once (it would say "f/4"
    // over a picture at f/1.4)
    if (passed) this.sync();
  }
  /** Whether the knobs now still do what a knob goal asked (a stop, a range); true for any other goal. */
  private holds(step: Step, knobs: Record<string, number>): boolean {
    const g = step.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range')) return true;
    const k = this.lesson.knobs[g.knob], i = knobs[g.knob] ?? 0;
    if (!k) return true;
    if (g.kind === 'equals') return k.stops[i] === g.value;
    const a = k.stops.indexOf(g.from), b = k.stops.indexOf(g.to);
    return i >= Math.min(a, b) && i <= Math.max(a, b);
  }

  /** The step's own elements (its panels, dock and cards), not the last step's that are still sliding out. */
  private layer: HTMLElement[] = [];
  private all<T extends HTMLElement = HTMLElement>(sel: string): T[] { return this.layer.flatMap(e => [...(e.matches(sel) ? [e as T] : []), ...e.querySelectorAll<T>(sel)]); }
  private one<T extends HTMLElement = HTMLElement>(sel: string): T | null { return this.all<T>(sel)[0] ?? null; }

  /** Whether the step's task is passed now (its success shown). */
  private get passedNow() { return !!this.one('.taskrow.pass, .status.pass'); }
  /** The reading card folded to its pill (on the learner's first turn: they have read it; while a print shows). */
  foldCard(on: boolean) {
    const card = this.all('.card').find(c => !c.closest('.panel'));
    if (!card) return;
    this.folded = on;
    card.classList.toggle('folded', on);
    card.querySelector('.fold')?.setAttribute('aria-expanded', String(!on));
  }
  private touchedStep = false;

  /** The reading card's fold: a chevron in its title; folded, the card is a pill with only its title. */
  private decorateCard() {
    const card = this.all('.card').find(c => !c.closest('.panel'));
    if (!card || card.querySelector('.fold')) return;
    const h3 = card.querySelector('h3');
    if (!h3) return;
    const b = el('button', 'fold', ICON.fold) as HTMLButtonElement;
    b.type = 'button';
    const set = () => { card.classList.toggle('folded', this.folded); b.setAttribute('aria-expanded', String(!this.folded)); b.setAttribute('aria-label', this.folded ? 'Show the card' : 'Fold the card away'); };
    b.onclick = e => { e.stopPropagation(); this.folded = !this.folded; set(); };
    h3.append(b); set();
  }
  /** A card that waited for the task, shown now: it can fold too. */
  cardShown(card: HTMLElement) { if (!this.layer.includes(card)) this.layer.push(card); this.decorateCard(); }

  /** A knob's stop, shown: the telemetry, the picture in picture's stop. */
  knob(name: string, index: number) {
    this.knobs[name] = index;
    if (name !== this.knobName) return;
    const k = this.lesson.knobs[name], stop = k?.stops[index] ?? '', sp = this.spec, step = this.step;
    if (this.tele && step) {
      const meter = step.meter, zero = meter ? k.stops.indexOf(meter.zero) : -1, ev = zero >= 0 ? zero - index : 0;
      // M where the shutter is locked (the meter's step), A where the camera sets it for the stop; a quiz shows no setting
      const quiz = step.goal?.kind === 'choice' && !this.passedNow;
      const shutter = quiz ? '–' : meter ? sp.locked ?? '1/250' : sp.shutter?.[index] ?? '1/250';
      this.tele.innerHTML = `<span class="mode">${meter ? 'M' : 'A'}</span><span>${esc(sp.focal ?? '50mm')}</span><span>${esc(shutter)}${quiz ? '' : 's'}</span><span>ISO ${sp.iso ?? 100}</span><span class="ev${ev > 0 ? ' plus' : ev < 0 ? ' minus' : ''}">${ev > 0 ? '+' : ev < 0 ? '−' : '±'}${Math.abs(ev).toFixed(1)} EV</span>`;
    }
    if (this.pip) { this.pip.stop.textContent = stop; this.pipDue = true; }
    this.sync();
  }

  /** The learner turned a knob themselves: a task passed before folds to a quiet badge (the picture may no longer show it). */
  input(stepPassed: boolean) {
    // the first turn of a step folds its card away: the photo gets the room
    if (!this.touchedStep) { this.touchedStep = true; if (this.step?.layout === 'lab') this.foldCard(true); }
    // a stop's or a range's success follows the knob both ways (sync); any other task's folds once the hand moves on
    if (!stepPassed || this.knobGoal()) return;
    this.settle(true);
  }
  private knobGoal() { const g = this.step?.goal; return !!g && (g.kind === 'equals' || g.kind === 'range'); }
  /** The success folded to a quiet "Step complete" (true), or its own words back (false). */
  private settle(on: boolean) {
    const row = this.one('.taskrow.pass'), t = row?.querySelector<HTMLElement>('.prompt .text');
    if (row && t) {
      if (on && !row.classList.contains('settled')) { row.dataset.said = t.textContent ?? ''; row.classList.add('settled'); t.textContent = this.target() ?? 'Step complete · keep exploring'; }
      else if (on) t.textContent = this.target() ?? t.textContent;
      else if (!on && row.classList.contains('settled') && row.dataset.said !== undefined) { row.classList.remove('settled'); t.textContent = row.dataset.said; }
    }
    const st = this.one('.status.pass');
    if (st) {
      if (on && !st.classList.contains('settled')) st.dataset.said = st.innerHTML;
      if (on) { st.classList.add('settled'); st.innerHTML = `<span class="mark">${ICON.check}</span><span>${esc(this.target() ?? 'Step complete')}</span>`; }
      else if (!on && st.classList.contains('settled') && st.dataset.said !== undefined) { st.classList.remove('settled'); st.innerHTML = st.dataset.said; }
    }
  }
  /** A passed step's success as the knobs now have it: its words while they still do what it said, folded when not. */
  /** "Step complete · target f/4, now f/8": what a passed stop or range asked, against the stop now. */
  private target(): string | null {
    const g = this.step?.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range')) return null;
    const k = this.lesson.knobs[g.knob], now = k?.stops[this.knobs[g.knob] ?? 0];
    return `Step complete · target ${g.kind === 'equals' ? g.value : `${g.from}–${g.to}`}, now ${now}`;
  }
  private sync() { if (this.step && this.knobGoal()) this.settle(!this.holds(this.step, this.knobs)); }

  /** After each frame: the telemetry and focus point placed, the histogram read from the picture just drawn. */
  frame(canvas: HTMLCanvasElement, resting: boolean, anchor: (on: string, name: string) => [number, number] | null) {
    if (this.af) {
      const p = resting ? anchor(this.af.on, this.af.anchor) : null;
      this.af.el.style.display = p ? '' : 'none';
      if (p) { this.af.el.style.left = `${p[0]}px`; this.af.el.style.top = `${p[1]}px`; }
    }
    const h = this.histo;
    if (h && resting) {
      const now = performance.now();
      if (now - h.at < 60) return;
      h.at = now;
      const { small, sctx } = h, W = small.width, H = small.height;
      sctx.drawImage(canvas, 0, 0, W, H);
      const px = sctx.getImageData(0, 0, W, H).data, bins = new Float32Array(64);
      for (let i = 0; i < px.length; i += 4) bins[Math.min(63, (px[i] * .2126 + px[i + 1] * .7152 + px[i + 2] * .0722) / 4 | 0)]++;
      const n = W * H, ctx = h.ctx, cw = h.canvas.width, ch = h.canvas.height;
      let peak = 0; for (let i = 1; i < 63; i++) peak = Math.max(peak, bins[i]);
      ctx.clearRect(0, 0, cw, ch);
      const grad = ctx.createLinearGradient(0, ch, 0, 0); grad.addColorStop(0, 'rgba(248, 169, 51, .25)'); grad.addColorStop(1, 'rgba(255, 236, 200, .95)');
      ctx.beginPath(); ctx.moveTo(0, ch);
      for (let i = 0; i < 64; i++) { const v = Math.min(1, bins[i] / Math.max(1, peak)); ctx.lineTo(i / 63 * cw, ch - 6 - v * (ch - 34)); }
      ctx.lineTo(cw, ch); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 215, .9)'; ctx.lineWidth = 1.5; ctx.stroke();
      // tones piled against either wall: highlights blown, or shadows crushed
      h.r.classList.toggle('on', (bins[63] + bins[62]) / n > .035);
      h.l.classList.toggle('on', (bins[0] + bins[1]) / n > .2);
    }
  }

  /** The camera came to rest on a photo: the focus point confirms (the beep is the player's). */
  focusLock() {
    if (!this.af) return;
    const e = this.af.el;
    e.classList.add('on', 'lock');
    clearTimeout(this.lockTimer);
    this.lockTimer = window.setTimeout(() => { e.classList.remove('lock'); this.lockTimer = window.setTimeout(() => e.classList.remove('on'), 900); }, 700);
  }

  /** The picture in picture's canvas, sized for the picture drawn into it, or null when the step has none. */
  pipCanvas(): HTMLCanvasElement | null { return this.pip?.canvas ?? null; }
  /** The picture in picture drawn from a canvas just rendered. */
  pipFrom(src: HTMLCanvasElement) {
    const c = this.pip?.canvas;
    if (!c) return;
    const w = 516, h = Math.round(w * src.height / src.width);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, w, h);
  }

  /** A capture: the blackout is the tools' flash; the print of the photo pops out by the shutter, its EXIF and a verdict. */
  capture(shot: HTMLCanvasElement | null, exif: string, verdict: string, ok: boolean, crop?: [number, number, number, number]) {
    this.print?.remove();
    const p = this.print = el('div', `cam-print ${ok ? 'ok' : 'no'}`);
    p.setAttribute('role', 'status');
    const c = el('canvas');
    if (shot) { c.width = 392; c.height = 222; const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; const sr = shot.width / shot.height, dr = c.width / c.height; let [sx, sy, sw, sh] = crop ?? [0, 0, shot.width, shot.height]; if (sw / sh > dr) { const w2 = sh * dr; sx += (sw - w2) / 2; sw = w2; } else { const h2 = sw / dr; sy += (sh - h2) / 2; sh = h2; } void sr; ctx.drawImage(shot, sx, sy, sw, sh, 0, 0, c.width, c.height); }
    const x = el('button', 'x', ICON.close) as HTMLButtonElement; x.type = 'button'; x.setAttribute('aria-label', 'Put the print away');
    x.onclick = e => { e.stopPropagation(); p.classList.add('out'); setTimeout(() => p.remove(), 260); };
    p.append(c, el('div', 'exif', esc(exif)), el('div', 'verdict', `<span>${esc(verdict)}</span><span class="stamp">${ok ? 'KEEPER' : 'RETAKE'}</span>`), x);
    // above the dock, left of the shutter
    p.style.left = '18px'; p.style.top = '18px';
    this.foldCard(true);
    this.view.append(p); this.extra.push(p);
    requestAnimationFrame(() => p.classList.add('in'));
  }

  dispose() {
    clearTimeout(this.lockTimer);
    this.extra.forEach(e => e.remove()); this.extra = [];
    this.tele = null; this.af = null; this.histo = null; this.pip = null; this.print = null; this.shutter = null; this.pipDue = false;
  }
}
