// The atlas chrome's own interface (Lesson.chrome 'atlas'; showcases/logistics/PLAN-v2.md): what a carrier's interactive
// world shows beside its 3D. The dossier drawer on the right (a photo with its status pill, figures, badges, a chart, a
// bento of tiles, a person, two buttons); hotspots on a diorama (a pulsing amber + opening a dark card with a photo and
// one figure, joined by a leader line); callouts on a model (a label, a line to the part, the part lit on hover); office
// pins (a glass label over an amber pin); a case study's panel, its waypoints and the switcher between stories; the
// guided tour's pill; the quote form, filled from what is on screen. Real HTML in the player's shadow root.
import { requestAnimationFrame } from './clock.ts';
import type { Balloon, Dossier, Handle, Inspector, Lesson, Pin, Step, Track } from './types.ts';

export const ATLAS_CSS = `
.atlas-layer { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.atlas-layer svg.leads { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.atlas-layer .lead { fill: none; stroke: rgba(255, 255, 255, .92); stroke-width: 1.3; }
.atlas-layer .lead.amber { stroke: #F2A93B; }
.atlas-layer .lead.cyan { stroke: #6CC7E8; }
.atlas-layer .lead.hot { stroke-width: 2.2; }
.spot { position: absolute; width: 26px; height: 34px; margin: -34px 0 0 -13px; padding: 0; border: 0; background: none; cursor: pointer; pointer-events: auto; filter: drop-shadow(0 3px 6px rgba(120, 70, 0, .35)); }
.spot svg { width: 26px; height: 34px; display: block; }
.spot::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: 22px; height: 9px; margin-left: -11px; border-radius: 50%; border: 2px solid rgba(245, 158, 11, .8); animation: spot-pulse 1.8s ease-out infinite; pointer-events: none; }
@keyframes spot-pulse { 0% { transform: scale(.4); opacity: 1; } 100% { transform: scale(2.2); opacity: 0; } }
.spot:hover { transform: translateY(-2px); }
.spot-card { position: absolute; width: 226px; padding: 6px; border-radius: 12px; background: rgba(52, 60, 72, .74); -webkit-backdrop-filter: blur(16px) saturate(1.2); backdrop-filter: blur(16px) saturate(1.2); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16), 0 14px 34px rgba(11, 18, 32, .35); color: #fff; pointer-events: auto; opacity: 0; transform: translateY(4px) scale(.98); transition: opacity 180ms, transform 180ms; }
.spot-card.open { opacity: 1; transform: none; }
.spot-card img { display: block; width: 100%; height: 104px; object-fit: cover; border-radius: 8px; }
.spot-card p { margin: 7px 4px 2px; font: 400 11.5px/16px var(--font); color: rgba(255, 255, 255, .86); }
.spot-card p b { font: 500 16px/18px var(--font); color: #fff; margin-right: 3px; font-variant-numeric: tabular-nums; }
.callout { position: absolute; transform: translate(-50%, -50%); padding: 5px 11px; border-radius: 9px; background: rgba(255, 255, 255, .86); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .8), 0 6px 18px rgba(11, 18, 32, .14); font: 450 12px/15px var(--font); color: #111827; text-align: center; white-space: pre-line; pointer-events: auto; cursor: default; transition: box-shadow 150ms, transform 150ms; }
.callout:hover, .callout.hot { box-shadow: inset 0 0 0 1px rgba(245, 158, 11, .7), 0 8px 22px rgba(245, 158, 11, .25); }
.callout-dot { position: absolute; width: 7px; height: 7px; margin: -3.5px 0 0 -3.5px; border-radius: 50%; background: #F59E0B; box-shadow: 0 0 0 3px rgba(245, 158, 11, .28), 0 0 10px 2px rgba(245, 158, 11, .7); }
.callout-dot.cyan { background: #49B8E0; box-shadow: 0 0 0 3px rgba(73, 184, 224, .25), 0 0 10px 2px rgba(73, 184, 224, .7); }
.office { position: absolute; display: grid; justify-items: center; transform: translate(-50%, -100%); pointer-events: auto; cursor: pointer; border: 0; padding: 0; background: none; }
.office .tag { padding: 6px 12px; border-radius: 10px; background: rgba(255, 255, 255, .88); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .8), 0 8px 22px rgba(11, 18, 32, .2); font: 500 12px/15px var(--font); color: #111827; white-space: nowrap; }
.office.on .tag { box-shadow: inset 0 0 0 1.5px rgba(245, 158, 11, .85), 0 8px 22px rgba(11, 18, 32, .2); }
.office .stem { width: 1px; height: 10px; background: rgba(255, 255, 255, .8); }
.office svg { width: 20px; height: 26px; margin-top: 0; filter: drop-shadow(0 2px 4px rgba(120, 70, 0, .35)); }
.office .ring { width: 34px; height: 12px; margin-top: -8px; border-radius: 50%; border: 2.5px solid rgba(245, 158, 11, .75); box-shadow: 0 0 12px rgba(245, 158, 11, .6); }
.office.flip .thumb { right: auto; left: calc(100% + 10px); }
.backchip { position: absolute; z-index: 3; left: 14px; top: 70px; height: 30px; padding: 0 14px 0 11px; border: 0; border-radius: 15px; background: rgba(255, 255, 255, .86); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .8), 0 8px 22px rgba(11, 18, 32, .16); font: 500 12px/1 var(--font); color: #0B1220; cursor: pointer; }
.backchip:hover { transform: translateY(-1px); }
.office .thumb { position: absolute; right: calc(100% + 10px); bottom: 14px; width: 92px; padding: 4px; border-radius: 10px; background: rgba(255, 255, 255, .86); box-shadow: 0 8px 22px rgba(11, 18, 32, .2); }
.office .thumb img { display: block; width: 100%; height: 58px; object-fit: cover; border-radius: 7px; }

.drawer { position: absolute; z-index: 4; right: 14px; top: 70px; max-height: calc(100% - 84px); width: 262px; padding: 7px 7px 9px; border-radius: 14px; background: rgba(250, 251, 252, .84); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .85), 0 16px 44px rgba(11, 18, 32, .22); display: flex; flex-direction: column; gap: 8px; overflow: hidden; color: #0B1220; }
.drawer .photo { position: relative; flex: none; height: 128px; border-radius: 9px; overflow: hidden; background: #DCE2E8; }
.drawer .photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.drawer .dpill { position: absolute; left: 7px; top: 7px; height: 19px; padding: 0 9px; border-radius: 10px; background: rgba(11, 18, 32, .8); color: #fff; font: 500 9px/19px var(--font); letter-spacing: .05em; text-transform: uppercase; white-space: nowrap; }
.drawer .dpill b { font-weight: 500; color: #34D399; }
.drawer .dpill i { display: inline-block; width: 6px; height: 6px; margin-left: 5px; border-radius: 50%; background: #34D399; vertical-align: 1px; }
.drawer h3 { margin: 2px 7px 0; font: 600 16.5px/21px var(--font); letter-spacing: -.01em; }
.drawer .place { margin: -5px 7px 0; display: flex; align-items: center; gap: 4px; font: 400 11px/15px var(--font); color: #4B5563; }
.drawer .place svg { width: 11px; height: 11px; flex: none; }
.kpis { margin: 0 7px; display: grid; grid-template-columns: 1fr 1fr; border-top: 1px solid rgba(11, 18, 32, .1); }
.kpis .kpi { padding: 7px 0 7px; border-bottom: 1px solid rgba(11, 18, 32, .1); min-width: 0; }
.kpis .kpi:nth-child(odd) { padding-right: 8px; border-right: 1px solid rgba(11, 18, 32, .1); }
.kpis .kpi:nth-child(even) { padding-left: 10px; }
.kpis.row { grid-template-columns: 1fr 1fr 1fr; border-top: 0; }
.kpis.row .kpi { border-bottom: 0; padding: 4px 6px; border-right: 1px solid rgba(11, 18, 32, .1); text-align: center; }
.kpis.row .kpi:last-child { border-right: 0; }
.kpis.row .kpi:nth-child(even) { padding-left: 6px; }
.kpi .v { font: 400 17.5px/22px var(--font); letter-spacing: -.01em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.kpis.row .kpi .v { font-size: 17px; font-weight: 500; }
.kpi .v small { font-size: 11.5px; font-weight: 400; }
.kpi .l { font: 400 10.5px/13px var(--font); color: #4B5563; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.kpis.row .kpi .l { font-size: 10px; white-space: normal; text-overflow: clip; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; min-height: 26px; }
.kpi .d { display: inline-block; margin-left: 6px; padding: 0 6px; border-radius: 8px; background: #D1FAE5; color: #047857; font: 500 9.5px/16px var(--font); vertical-align: 3px; }
.badges { margin: 0 7px; display: flex; gap: 5px; flex-wrap: wrap; }
.badges span { height: 20px; padding: 0 9px; border-radius: 10px; border: 1px solid rgba(11, 18, 32, .16); background: rgba(255, 255, 255, .5); font: 500 9.5px/18px var(--font); color: #1F2937; }
.dchart { margin: 0 7px; }
.dchart .t { display: flex; align-items: baseline; justify-content: space-between; font: 600 11.5px/15px var(--font); }
.dchart .t span { font: 400 9.5px/13px var(--font); color: #4B5563; }
.dchart .t span i { display: inline-block; width: 6px; height: 6px; margin: 0 3px 0 8px; border-radius: 1px; }
.dchart svg { width: 100%; height: 40px; overflow: visible; margin-top: 2px; }
.note { margin: 0 7px; font: 400 11px/15.5px var(--font); color: #374151; }
.bento { margin: 0; flex: none; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; height: 128px; }
.bento > :only-child { grid-column: 1 / -1; }
.bento .disp { position: relative; border-radius: 9px; overflow: hidden; background: #1F2630; }
.bento .disp .dimg { position: absolute; top: 0; left: 50%; height: 100%; transform: translateX(-50%); }
.bento .disp img { width: 100%; height: 100%; display: block; }
.bento .lcd { position: absolute; display: grid; place-content: center; text-align: center; color: #D9ECFF; text-shadow: 0 0 6px rgba(140, 200, 255, .8); }
.bento .lcd b { font: 400 13px/15px var(--font); letter-spacing: .02em; font-variant-numeric: tabular-nums; }
.bento .lcd span { font: 500 5.5px/8px var(--font); letter-spacing: .12em; }
.bento .livec { position: relative; border-radius: 9px; padding: 8px 9px; background: #2C3644; color: #fff; display: flex; flex-direction: column; overflow: hidden; }
.bento .livec b { font: 500 12px/15px var(--font); }
.bento .livec .st { font: 400 10px/13px var(--font); color: rgba(255, 255, 255, .8); }
.bento .livec .st i { display: inline-block; width: 6px; height: 6px; margin-right: 5px; border-radius: 50%; background: #10B981; box-shadow: 0 0 6px #10B981; }
.bento .livec svg { flex: 1; width: 100%; min-height: 0; margin: 4px 0 2px; overflow: hidden; }
.bento .livec .cap { font: 400 9.5px/12px var(--font); color: rgba(255, 255, 255, .7); }
.bento .livec .scroll { animation: live-scroll 9s linear infinite; }
@keyframes live-scroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.person { margin: 0 7px; display: grid; grid-template-columns: 74px 1fr; gap: 10px; padding-top: 8px; border-top: 1px solid rgba(11, 18, 32, .1); }
.person img { width: 74px; height: 88px; object-fit: cover; border-radius: 8px; }
.person b { display: block; font: 600 14px/18px var(--font); }
.person .role { display: block; font: 400 10.5px/14px var(--font); color: #4B5563; }
.person q { quotes: '“' '”'; display: block; margin-top: 5px; font: 400 10.5px/14.5px var(--font); color: #1F2937; }
.drawer .buttons { margin-top: 2px; padding: 8px 7px 0; border-top: 1px solid rgba(11, 18, 32, .1); display: flex; gap: 7px; }
.drawer .buttons button, .quote-form .send { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-height: 30px; padding: 4px 10px; border-radius: 16px; font: 500 11px/13px var(--font); cursor: pointer; transition: transform 150ms, box-shadow 150ms; }
.drawer .buttons .outline { border: 1px solid rgba(11, 18, 32, .3); background: rgba(255, 255, 255, .45); color: #0B1220; }
.drawer .buttons .amber, .quote-form .send { border: 0; background: linear-gradient(180deg, #F8AC3E, #EE941D); color: #fff; box-shadow: 0 6px 16px rgba(245, 158, 11, .35); }
.drawer .buttons button:hover, .quote-form .send:hover { transform: translateY(-1px); }

.chipcard { position: absolute; z-index: 3; left: 14px; top: 70px; padding: 9px 10px; border-radius: 12px; background: rgba(240, 243, 246, .66); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .7), 0 10px 30px rgba(11, 18, 32, .16); }
.chipcard .chips-label { display: none; }
.stage.atlas .chipcard .chips button { height: 28px; padding: 0 14px; font-size: 12px; background: rgba(255, 255, 255, .55); }
.stage.atlas .chipcard .chips button[aria-checked="true"] { background: linear-gradient(180deg, #F8AC3E, #EE941D); border-color: transparent; color: #fff; box-shadow: 0 4px 12px rgba(245, 158, 11, .35); }
.presets { position: absolute; z-index: 3; left: 50%; bottom: 16px; transform: translateX(calc(-50% - 140px)); display: flex; gap: 4px; padding: 4px; border-radius: 16px; background: rgba(255, 255, 255, .66); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .7), 0 8px 22px rgba(11, 18, 32, .14); }
.presets button { height: 24px; padding: 0 11px; border: 0; border-radius: 12px; background: none; font: 500 11px/1 var(--font); color: #374151; cursor: pointer; }
.presets button:hover { background: rgba(11, 18, 32, .06); }
.presets button[aria-pressed="true"] { background: #0B1220; color: #fff; }
.presets .hint { align-self: center; }
.presets .hint { align-self: center; padding: 0 8px 0 6px; line-height: 24px; font: 400 10.5px/1 var(--font); color: #6B7280; }

.stories, .switcher { position: absolute; z-index: 3; left: 14px; top: 70px; width: 300px; padding: 9px 10px 10px; border-radius: 12px; background: rgba(240, 243, 246, .66); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .7), 0 10px 30px rgba(11, 18, 32, .16); }
.switcher { top: 108px; width: auto; }
.stories { width: auto; min-width: 300px; }
.stories button { flex: none; padding: 0 10px; }
.stories .k, .switcher .k { margin: 0 0 7px 2px; font: 500 9.5px/12px var(--font); letter-spacing: .08em; text-transform: uppercase; color: #4B5563; }
.stories .row, .switcher .row { display: flex; gap: 5px; }
.stories button, .switcher button { flex: 1; height: 28px; padding: 0 6px; border-radius: 14px; border: 1px solid rgba(11, 18, 32, .18); background: rgba(255, 255, 255, .5); font: 500 11px/1 var(--font); color: #0B1220; cursor: pointer; white-space: nowrap; }
.switcher button { flex: none; padding: 0 12px; }
.stories button[aria-pressed="true"], .switcher button[aria-pressed="true"] { background: #0B1220; border-color: #0B1220; color: #fff; }
.stories .route { margin: 7px 2px 0; font: 400 11px/14px var(--font); color: #1F2937; }
.waypoints { position: absolute; z-index: 3; left: 14px; right: 290px; bottom: 14px; padding: 10px 22px 8px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, .14); background: rgba(36, 46, 62, .84); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: 0 10px 30px rgba(11, 18, 32, .25); }
.waypoints .track { position: relative; height: 40px; }
.waypoints .groove, .waypoints .fill { position: absolute; left: 0; top: 7px; height: 3px; border-radius: 2px; background: rgba(11, 18, 32, .55); }
.waypoints .groove { right: 0; }
.waypoints .fill { background: #F2A93B; box-shadow: 0 0 8px rgba(242, 169, 59, .7); transition: width 400ms; }
.waypoints button { position: absolute; top: 0; width: 18px; height: 18px; margin-left: -9px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
.waypoints button::before { content: ''; position: absolute; left: 4px; top: 3.5px; width: 10px; height: 10px; border-radius: 50%; background: #5B6676; box-shadow: 0 0 0 2px rgba(255, 255, 255, .5); }
.waypoints button.done::before { background: #F2A93B; box-shadow: none; }
.waypoints button.now::before { left: 2px; top: 1.5px; width: 14px; height: 14px; background: #F59E0B; box-shadow: 0 0 0 3px rgba(245, 158, 11, .35), 0 0 12px rgba(245, 158, 11, .8); }
.waypoints .wl { position: absolute; top: 20px; transform: translateX(-50%); font: 400 10.5px/12px var(--font); color: rgba(255, 255, 255, .7); white-space: nowrap; text-align: center; pointer-events: none; }
.waypoints .wl b { display: block; font-weight: 500; color: #fff; }
.waypoints .wl.first { transform: none; text-align: left; }
.waypoints .wl.last { transform: translateX(-100%); text-align: right; }

.tour-pill { position: absolute; z-index: 8; left: 364px; max-width: 300px; top: 70px; display: flex; align-items: center; gap: 10px; padding: 5px 6px 5px 6px; border-radius: 18px; background: rgba(11, 18, 32, .8); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); color: #fff; box-shadow: 0 10px 26px rgba(11, 18, 32, .3); font: 400 11.5px/1 var(--font); }
.tour-pill button { width: 26px; height: 26px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .14); color: #fff; cursor: pointer; display: grid; place-items: center; }
.tour-pill button svg { width: 12px; height: 12px; }
.tour-pill .tt { min-width: 0; flex: 1; }
.tour-pill .tsay { margin-top: 4px; font: 400 11px/15px var(--font); color: rgba(255, 255, 255, .8); white-space: normal; }
.tour-pill .tsay:empty { display: none; }
.tour-pill .tt b { font-weight: 600; margin-right: 6px; }
.tour-pill .bar { margin-top: 5px; height: 2px; border-radius: 1px; background: rgba(255, 255, 255, .2); overflow: hidden; }
.tour-pill .bar span { display: block; height: 100%; width: 0; background: #F59E0B; }

.quote-form { position: absolute; z-index: 9; right: 14px; top: 70px; max-height: calc(100% - 84px); width: 262px; box-sizing: border-box; padding: 16px 16px 14px; border-radius: 14px; background: rgba(250, 251, 252, .95); -webkit-backdrop-filter: blur(24px); backdrop-filter: blur(24px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .9), 0 20px 50px rgba(11, 18, 32, .3); display: flex; flex-direction: column; gap: 9px; color: #0B1220; animation: quote-in 260ms cubic-bezier(.2, .8, .2, 1); }
@keyframes quote-in { from { transform: translateX(30px); opacity: 0; } }
.quote-form h3 { margin: 0; font: 600 16px/20px var(--font); }
.quote-form .x { position: absolute; right: 10px; top: 10px; width: 26px; height: 26px; border: 0; border-radius: 50%; background: rgba(11, 18, 32, .06); color: #0B1220; cursor: pointer; font: 400 15px/1 var(--font); }
.quote-form .intro { margin: -4px 0 0; font: 400 11px/15px var(--font); color: #4B5563; }
.quote-form .ctx { display: flex; flex-wrap: wrap; gap: 4px; }
.quote-form .ctx span { padding: 3px 8px; border-radius: 9px; background: rgba(245, 158, 11, .12); color: #92400E; font: 500 10px/13px var(--font); }
.quote-form label { display: grid; gap: 3px; font: 500 10px/12px var(--font); color: #374151; }
.quote-form input, .quote-form select, .quote-form textarea { box-sizing: border-box; width: 100%; min-width: 0; height: 28px; padding: 0 9px; border-radius: 7px; border: 1px solid rgba(11, 18, 32, .16); background: #fff; font: 400 12px/1 var(--font); color: #0B1220; }
.quote-form textarea { height: 46px; padding: 6px 9px; resize: none; line-height: 15px; }
.quote-form .two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 7px; }
.quote-form .two.wide1 { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); }
.quote-form select { padding: 0 4px 0 7px; font-size: 11.5px; }
.quote-form input:focus, .quote-form select:focus, .quote-form textarea:focus { outline: none; border-color: #F59E0B; box-shadow: 0 0 0 3px rgba(245, 158, 11, .18); }
.quote-form .err { margin-top: -1px; font: 400 10px/12px var(--font); color: #C2410C; }
.quote-form .err:empty { display: none; }
.quote-form .send { flex: none; margin-top: 4px; height: 34px; font-size: 12px; }
.quote-form .fine { margin: 0; font: 400 11px/14px var(--font); color: #5B6472; text-align: center; }
.quote-form .bad { border-color: #E5484D; box-shadow: 0 0 0 2px rgba(229, 72, 77, .12); }
.quote-form.sent .done { margin: auto 0; display: grid; justify-items: center; gap: 8px; text-align: center; }
.quote-form .done svg { width: 44px; height: 44px; }
.quote-form .done b { font: 600 15px/20px var(--font); }
.quote-form .done p { margin: 0; font: 400 11.5px/16px var(--font); color: #4B5563; }
`;

export const ATLAS_MORE_CSS = `
/* the first load: the brand over the night sea, a thin amber line filling as the map's terrain lands */
.loader { position: absolute; inset: 0; z-index: 30; display: grid; place-content: center; justify-items: center; gap: 16px; border-radius: inherit; background: radial-gradient(120% 90% at 50% 40%, #13213A 0%, #0B1220 60%, #070C16 100%); color: #fff; transition: opacity 600ms ease, visibility 0s linear 600ms; }
.loader.done { opacity: 0; visibility: hidden; pointer-events: none; }
.loader .lw { margin: 0; font: 700 22px/1 var(--font); letter-spacing: .14em; text-transform: uppercase; }
.loader .lw span { font-weight: 400; }
.loader .lt { margin: 0; font: 400 12px/16px var(--font); color: rgba(255, 255, 255, .62); letter-spacing: .02em; }
.loader .lb { width: 180px; height: 2px; border-radius: 1px; background: rgba(255, 255, 255, .14); overflow: hidden; }
.loader .lb span { display: block; height: 100%; width: 0; background: #F59E0B; box-shadow: 0 0 8px rgba(245, 158, 11, .8); transition: width 300ms ease; }
/* a view whose model is still on its way */
.loadnote { position: absolute; z-index: 6; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 9px; padding: 9px 16px 9px 12px; border-radius: 18px; background: rgba(11, 18, 32, .78); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); color: #fff; font: 500 12px/1 var(--font); font-variant-numeric: tabular-nums; box-shadow: 0 10px 28px rgba(11, 18, 32, .3); pointer-events: none; }
.loadnote[hidden] { display: none; }
.loadnote i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, .25); border-top-color: #F59E0B; animation: vf-spin 800ms linear infinite; }
@keyframes vf-spin { to { transform: rotate(360deg); } }
/* a card that takes its page's shape: no frame round it */
.stage.atlas.fills, .stage.atlas.fills .view { border-radius: 0; box-shadow: none; }
.stage.atlas.fills .loader { border-radius: 0; }

/* ---- the narrow card (a phone): the bar in two rows, panels full width, the drawer a sheet at the foot ---- */
.stage.atlas.narrow .head { height: auto; flex-wrap: wrap; row-gap: 0; padding: 8px 10px 0 14px; left: 8px; right: 8px; top: 8px; }
.stage.atlas.narrow .wordmark { font-size: 13px; flex: 1; }
.stage.atlas.narrow .top-actions button { height: 28px; padding: 0 11px; font-size: 11.5px; }
.stage.atlas.narrow .nav { order: 3; flex: 1 0 100%; justify-content: space-between; gap: 0; }
.stage.atlas.narrow .nav button { height: 38px; padding: 0 6px; font-size: 12.5px; }
.stage.atlas.narrow .counters { left: 8px; right: 8px; top: 100px; }
.stage.atlas.narrow .counters .nums { grid-template-columns: 1fr 1.25fr .9fr; padding: 9px 6px 8px; }
.stage.atlas.narrow .counters .num { font-size: 16px; line-height: 20px; }
.stage.atlas.narrow .counters .lab { font-size: 9.5px; }
.stage.atlas.narrow .counters .extra .chips { flex-wrap: nowrap; justify-content: space-between; }
.stage.atlas.narrow .chips button, .stage.atlas.narrow .counters .extra .chips button { padding: 0 10px; }
.stage.atlas.narrow .dock { left: 8px; right: 8px; bottom: 8px; padding: 6px 12px 4px 10px; }
.stage.atlas.narrow .tl-label { font-size: 10px; }
.stage.atlas.narrow .drawer, .stage.atlas.narrow .quote-form { left: 8px; right: 8px; width: auto; top: auto; bottom: 8px; max-height: 54%; overflow-y: auto; }
.stage.atlas.narrow .drawer .photo { height: 118px; }
.stage.atlas.narrow .stories, .stage.atlas.narrow .switcher, .stage.atlas.narrow .chipcard { left: 8px; right: 8px; width: auto; top: 100px; }
.stage.atlas.narrow .switcher { top: 140px; }
.stage.atlas.narrow .stories .route { display: none; }
.stage.atlas.narrow .backchip { top: 100px; left: 8px; }
.stage.atlas.narrow .waypoints { display: none; }
.stage.atlas.narrow .presets { top: 152px; bottom: auto; left: auto; right: 8px; transform: none; }
.stage.atlas.narrow .presets .hint { display: none; }
.stage.atlas.narrow .callout { display: none !important; }
.stage.atlas.narrow .atlas-layer svg.leads .lead:not(.amber) { display: none; }
.stage.atlas.narrow .tour-pill { left: 8px; right: 8px; top: auto; bottom: calc(54% + 16px); }
.stage.atlas.narrow .tour-pill .tt { min-width: 0; flex: 1; }
.stage.atlas.narrow .spot-card { width: 170px; }
.stage.atlas.narrow .spot-card img { height: 78px; }
.stage.atlas.narrow .office .thumb { display: none; }
.stage.atlas.narrow .pin-label.open:not(:hover) .badge-card { opacity: 0; }
.stage.atlas.narrow .dock { bottom: 30px; padding-bottom: 8px; }
.stage.atlas.narrow .tl-note { font-size: 9px; }
`;

const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | undefined> = {}, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  if (html !== undefined) e.innerHTML = html;
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
/**
 * Words that name knobs, filled at their stops now: {{knob}} its stop, {{knob.note}} its note, {{knob|a;b;c}} the item
 * for its stop (split on commas when there is no semicolon); **bold** kept. Escaped for HTML.
 */
export function fillWords(text: string, lesson: Lesson, kn: Record<string, number>): string {
  return esc(fillPlain(text, lesson, kn)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}
/** The same, as plain words (a drawing's markup); one inside another's list is filled first. */
export function fillPlain(text: string, lesson: Lesson, kn: Record<string, number>): string {
  let out = text;
  for (let n = 0; n < 4 && out.includes('{{'); n++) {
    const next = out.replace(/\{\{\s*([\w-]+)(\.note)?(?:\|([^{}]*))?\s*\}\}/g, (all, name: string, note?: string, list?: string) => {
      const k = lesson.knobs[name]; if (!k) return all;
      const i = Math.max(0, Math.min(k.stops.length - 1, kn[name] ?? 0));
      if (list !== undefined) { const items = list.split(list.includes(';') ? ';' : ','); return (items[Math.min(i, items.length - 1)] ?? '').trim(); }
      return note ? k.notes?.[i] ?? k.stops[i] : k.stops[i];
    });
    if (next === out) break;
    out = next;
  }
  return out;
}
const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`;
/** A table read by knobs in order (a counter's values), at their stops now. */
function tableAt(values: unknown, knobs: string[], kn: Record<string, number>): number {
  let v = values;
  for (const k of knobs) { if (!Array.isArray(v)) break; v = v[Math.max(0, Math.min(v.length - 1, kn[k] ?? 0))]; }
  return typeof v === 'number' ? v : 0;
}
const CHECK = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 6.3l2.3 2.3 4.6-5"/></svg>';
const PIN_SVG = (id: string) => `<svg viewBox="0 0 26 34" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBBF4C"/><stop offset="1" stop-color="#EA8A12"/></linearGradient></defs><path d="M13 33C13 33 2 20.6 2 12.6A11 11 0 0 1 24 12.6C24 20.6 13 33 13 33Z" fill="url(#${id})" stroke="rgba(255,255,255,.85)" stroke-width="1.2"/><path d="M13 7.6v10M8 12.6h10" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const PLACE_SVG = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 11s3.8-3.6 3.8-6.3a3.8 3.8 0 1 0-7.6 0C2.2 7.4 6 11 6 11z"/><circle cx="6" cy="4.7" r="1.3"/></svg>';
const PAUSE = '<svg viewBox="0 0 12 12" fill="currentColor"><rect x="2.5" y="2" width="2.4" height="8" rx=".8"/><rect x="7.1" y="2" width="2.4" height="8" rx=".8"/></svg>';
const PLAY = '<svg viewBox="0 0 12 12" fill="currentColor"><path d="M3.5 2v8L10 6z"/></svg>';
const CLOSE = '<svg viewBox="0 0 12 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>';

export interface AtlasHandlers {
  /** A step opened by its id. */
  open(id: string): void;
  /** A button pressed (a call to action), with what the page knows about it. */
  cta(id: string, detail?: Record<string, unknown>): void;
  /** A channel held while a callout is hovered (null: let go). */
  hover(ch: [string, string, number] | null): void;
  /** The turntable to a preset angle (degrees). */
  orbit(deg: number): void;
  tour(cmd: 'pause' | 'resume' | 'stop'): void;
  /** A drawing a part makes (Stage.drawing). */
  drawing?(node: string, name: string): { key: () => string; svg: () => string } | null;
  /** A knob turned by a handle on the picture (the drafting skin), and held while it is dragged. */
  knob?(name: string, index: number): void;
  drag?(name: string, on: boolean): void;
}

type Anchor = (on: string, name: string) => [number, number] | null;

/** The atlas chrome's pieces for one step at a time, and the forms that open over any. */
export class Atlas {
  /** The marks over the picture (hotspots, callouts, office pins), under the panels. */
  readonly layer: HTMLDivElement;
  private readonly leads: SVGSVGElement;
  private spots: { id: string; pin: Pin; mark: HTMLButtonElement; card: HTMLDivElement; line: SVGPathElement; open: boolean }[] = [];
  private offices: { id: string; pin: Pin; el: HTMLButtonElement }[] = [];
  /** The drafting skin's stations (numbered marks that open a stage) and handles (knobs drawn as dimension lines). */
  private stations: { id: string; pin: Pin; el: HTMLButtonElement }[] = [];
  private handles: { hd: Handle; el: HTMLDivElement; knob: HTMLButtonElement; hit: HTMLDivElement; labels: HTMLDivElement[]; title: HTMLDivElement | null; path: SVGPathElement; marks: { m: NonNullable<Handle['marks']>[number]; i: number; el: HTMLButtonElement }[]; cap: HTMLDivElement | null; a?: [number, number]; b?: [number, number]; at?: number; stopNow?: number; dragging?: boolean; capKey?: string }[] = [];
  private callouts: { c: NonNullable<Step['callouts']>[number]; label: HTMLDivElement; dot: HTMLDivElement; line: SVGPathElement; base?: [number, number] }[] = [];
  /** The drafting skin's hotspots: a mark that pulses until opened, its card, the leader between them. */
  private infos: { id: string; pin: Pin; mark: HTMLButtonElement; card: HTMLDivElement; line: SVGPathElement; open: boolean; hover: boolean }[] = [];
  /** The hotspots opened this visit (their marks settle into checked pins). */
  private explored = new Set<string>();
  /** An assembly's numbered marks beside its pieces. */
  private balloons: { b: Balloon; el: HTMLDivElement }[] = [];
  /** The drawing over the picture (Step.sheet): its frame, what it last drew, how it is panned and zoomed. */
  private sheetEl: HTMLElement | null = null;
  private sheetKey = '';
  private sheetBox: [number, number, number, number] | null = null;
  private drawer: HTMLElement | null = null;
  private step: Step | null = null;
  private quoteEl: HTMLElement | null = null;
  private tourEl: HTMLElement | null = null;
  private seq = 0;
  /** The knobs' stops now (callouts shown for some stops only). */
  private kn: Record<string, number> = {};

  private readonly loader: HTMLElement;
  private readonly loadBar: HTMLElement;
  private readonly loadNote: HTMLElement;

  constructor(host: HTMLElement, private readonly view: HTMLElement, private readonly lesson: Lesson, private readonly on: AtlasHandlers, private readonly root: URL) {
    this.layer = h('div', { class: 'atlas-layer' });
    const [w0, ...wr] = (lesson.brand ?? lesson.title ?? '').split(' ');
    this.loader = h('div', { class: 'loader', role: 'status', 'aria-live': 'polite' }, `<p class="lw">${esc(w0)}${wr.length ? ` <span>${esc(wr.join(' '))}</span>` : ''}</p><div class="lb"><span></span></div><p class="lt">${esc(lesson.drafting?.loading ?? 'Loading the live network…')}</p>`);
    this.loadBar = this.loader.querySelector('.lb span')!;
    host.append(this.loader);
    this.loadNote = h('div', { class: 'loadnote', role: 'status', hidden: true }, '<i></i><span></span>');
    view.append(this.loadNote);
    // a press anywhere but on the tour's own pill takes the tour's hand off: it pauses
    host.addEventListener('pointerdown', e => { if (this.tourEl && !this.tourEl.contains(e.target as Node)) this.on.tour('pause'); }, { capture: true });
    this.leads = document.createElementNS(NS, 'svg'); this.leads.setAttribute('class', 'leads'); this.leads.setAttribute('aria-hidden', 'true');
    this.layer.append(this.leads);
    try { for (const id of JSON.parse(sessionStorage.getItem(`lesson-player:explored:${lesson.id}`) ?? '[]') as string[]) this.explored.add(id); } catch { /* storage off */ }
    // a press on the picture away from an open hotspot's card closes it
    view.addEventListener('pointerdown', e => { const t = e.target as Node; if (this.infos.some(it => it.open && !it.card.contains(t) && !it.mark.contains(t))) this.closeInfos(); });
  }

  private src(p: string) { return new URL(p, this.root).href; }

  /** Pins this chrome draws itself (the UI's own pin layer leaves them out). */
  static owns(pin: Pin | undefined) { return !!pin && (pin.look === 'spot' || pin.look === 'office' || pin.look === 'station' || pin.look === 'info'); }

  /**
   * The step's panels, for the UI to slide in (the drawer, a story's switcher and waypoints, a turntable's presets), and
   * its marks over the picture (hotspots, callouts, office pins), placed by frame().
   */
  panels(step: Step, knobs: Record<string, number>): HTMLElement[] {
    this.step = step; this.kn = { ...knobs };
    this.clearMarks();
    const out: HTMLElement[] = [];
    const tr = step.track ? this.lesson.tracks?.[step.track] : undefined;
    if (tr) out.push(...this.story(step, tr));
    else if (step.inspector) { const d = this.inspectorOf(step, knobs); this.drawer = d ? this.inspectorEl(d, knobs) : null; if (this.drawer) out.push(this.drawer); }
    else { const d = this.dossierOf(step, knobs); if (d) { this.drawer = this.dossierEl(d, step, knobs); out.push(this.drawer); } else this.drawer = null; }
    // a way back to the map from a place with nothing else in its corner (a hub's diorama, an office)
    // the opening: the title on the paper at the left, the picture washed back to paper under it, two ways in
    if (step.opening) {
      const o = step.opening, wash = h('div', { class: 'opening-wash', 'aria-hidden': 'true' }, '<i></i><i></i><i></i><i></i><i></i>');
      const el = h('section', { class: 'opening', 'aria-label': o.title });
      el.innerHTML = `${o.kicker ? `<p class="ok">${esc(o.kicker)}</p>` : ''}<h1>${esc(o.title).replace(/\n/g, '<br>')}</h1>${o.body ? `<p class="ob">${esc(o.body).replace(/\n/g, '<br>')}</p>` : ''}<div class="oa"></div>`;
      const row = el.querySelector('.oa')!;
      const p = h('button', { type: 'button', class: 'primary' }, `${esc(o.primary.label)} <span aria-hidden="true">→</span>`); p.onclick = () => this.on.open(o.primary.go); row.append(p);
      if (o.secondary) { const b = h('button', { type: 'button', class: 'second' }, `${esc(o.secondary.label)} <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M5.6 7l2.4 2.4L10.4 7" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`); b.onclick = () => this.on.cta(o.secondary!.id); row.append(b); }
      out.push(wash, el);
    }
    // (none in the drafting skin: its route bar's chapters lead back, and its parts row is the switcher)
    const routed = this.lesson.skin === 'drafting';
    if (!routed && !tr && !step.opening && step.id !== (this.lesson.home ?? this.lesson.steps[0].id) && !(step.controls ?? []).length) {
      const b = h('button', { class: 'backchip', type: 'button' }, esc(this.lesson.drafting?.home ?? '← Network map'));
      b.onclick = () => this.on.open(this.lesson.home ?? this.lesson.steps[0].id);
      out.push(b);
    }
    if (step.switcher?.items.length && !routed) {
      const sw = h('div', { class: 'switcher', role: 'group', 'aria-label': step.switcher.label });
      sw.append(h('p', { class: 'k' }, esc(step.switcher.label)));
      const row = h('div', { class: 'row' });
      for (const it of step.switcher.items) { if (it.when && !it.when.stops.includes(this.lesson.knobs[it.when.knob]?.stops[knobs[it.when.knob] ?? 0] ?? '')) continue; const b = h('button', { type: 'button', 'aria-pressed': String(it.go === step.id) }, esc(it.label)); b.onclick = () => { if (it.go !== step.id) this.on.open(it.go); }; row.append(b); }
      sw.append(row); out.push(sw);
    }
    if (step.orbit?.presets?.length) {
      const p = h('div', { class: 'presets', role: 'group', 'aria-label': 'Angles' });
      p.append(h('span', { class: 'hint' }, 'Drag to turn'));
      for (const s of step.orbit.presets) { const b = h('button', { type: 'button', 'aria-pressed': String(s.deg === 0) }, esc(s.label)); b.onclick = () => { p.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); this.on.orbit(s.deg); }; p.append(b); }
      out.push(p);
    }
    // marks: the step's hotspots and office pins, its callouts
    for (const id of step.pins ?? []) {
      const pin = this.lesson.pins?.[id];
      if (pin?.look === 'spot' && pin.spot) this.addSpot(id, pin);
      else if (pin?.look === 'office') this.addOffice(id, pin, step);
      else if (pin?.look === 'station') this.addStation(id, pin, step);
      else if (pin?.look === 'info' && pin.info) this.addInfo(id, pin);
    }
    for (const c of step.callouts ?? []) this.addCallout(c);
    for (const hd of step.handles ?? []) this.addHandle(hd);
    for (const b of step.balloons ?? []) this.addBalloon(b);
    if (step.sheet) out.push(this.sheetOf(step));
    return out;
  }

  /** The drawer again when a knob it follows changes (a dossier by a knob's stop; a chart's marker). */
  knobs(knobs: Record<string, number>) {
    this.kn = { ...knobs };
    const step = this.step;
    for (const it of this.infos) if (it.open) this.fillInfo(it);
    for (const it of this.handles) { it.capKey = undefined; this.fillMarks(it, it.stopNow); for (const x of it.marks) { const l = x.el.querySelector('em'); if (l) l.innerHTML = fillWords(x.m.label ?? x.m.title, this.lesson, this.kn); } }
    for (const it of this.callouts) it.label.innerHTML = fillWords(it.c.text, this.lesson, this.kn);
    for (const it of this.balloons) it.el.lastElementChild!.innerHTML = fillWords(it.b.text, this.lesson, this.kn);
    if (!step || step.track || !this.drawer) return;
    if (step.inspector) {
      const d = this.inspectorOf(step, knobs); if (!d) return;
      const el = this.inspectorEl(d, knobs);
      this.drawer.replaceChildren(...el.childNodes); this.drawer.setAttribute('aria-label', d.title);
      return;
    }
    const d = this.dossierOf(step, knobs);
    if (!d) return;
    // its contents swapped in place: the drawer itself stays the element the UI slides out when the step changes
    const el = this.dossierEl(d, step, knobs);
    this.drawer.replaceChildren(...el.childNodes); this.drawer.setAttribute('aria-label', d.title);
  }

  private dossierOf(step: Step, knobs: Record<string, number>): Dossier | null {
    const d = step.dossier;
    if (!d) return null;
    if ('each' in d) return d.each[Math.max(0, Math.min(d.each.length - 1, knobs[d.knob] ?? 0))] ?? null;
    return d;
  }

  private inspectorOf(step: Step, knobs: Record<string, number>): Inspector | null {
    const d = step.inspector;
    if (!d) return null;
    if ('each' in d) return d.each[Math.max(0, Math.min(d.each.length - 1, knobs[d.knob] ?? 0))] ?? null;
    return d;
  }

  /** The drafting skin's drawer of specs: kicker, headline, words, the QC stamp, time against the site-built way, rows, the steps either side. */
  private inspectorEl(d: Inspector, knobs: Record<string, number>): HTMLElement {
    const L = this.lesson, el = h('aside', { class: 'drawer inspector', 'aria-label': d.title });
    el.insertAdjacentHTML('beforeend', `${d.kicker ? `<p class="ik">${fillWords(d.kicker, L, knobs)}</p>` : ''}<h3>${fillWords(d.title, L, knobs)}</h3><p class="ib">${fillWords(d.body, L, knobs)}</p>`);
    if (d.tabs && L.knobs[d.tabs]) {
      const k = d.tabs, row = h('div', { class: 'itabs', role: 'tablist', 'aria-label': L.knobs[k].label });
      L.knobs[k].stops.forEach((s, i) => { const b = h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === (knobs[k] ?? 0)) }, esc(s)); b.onclick = () => this.on.knob?.(k, i); row.append(b); });
      el.append(row);
    }
    if (d.stamp) el.insertAdjacentHTML('beforeend', `<p class="stamp"><span>QC</span>${fillWords(d.stamp, L, knobs)}</p>`);
    if (d.saved) {
      const k = Math.max(.04, Math.min(1, d.saved.k ?? .1));
      el.insertAdjacentHTML('beforeend', `<div class="saved"><p class="sl">${esc(d.saved.label ?? 'Time at this station')}</p><div class="bar ours"><span style="width:${(k * 100).toFixed(1)}%"></span><b>${esc(d.saved.ours)}</b><em>On our line</em></div><div class="bar theirs"><span style="width:100%"></span><b>${esc(d.saved.theirs)}</b><em>The same work on a building site</em></div></div>`);
    }
    if (d.rows?.length) el.insertAdjacentHTML('beforeend', `<dl class="rows">${d.rows.map(([a, b]) => `<div><dt>${fillWords(a, L, knobs)}</dt><dd>${fillWords(b, L, knobs)}</dd></div>`).join('')}</dl>`);
    if (d.prev || d.next) {
      const nav = h('div', { class: 'inav' });
      for (const [it, cls] of [[d.prev, 'prev'], [d.next, 'next']] as const) {
        if (!it) { nav.append(h('span')); continue; }
        const b = h('button', { type: 'button', class: cls }, esc(it.label)); b.onclick = () => this.on.open(it.go); nav.append(b);
      }
      el.append(nav);
    }
    return el;
  }

  private dossierEl(d: Dossier, step: Step, knobs: Record<string, number>): HTMLElement {
    const el = h('aside', { class: 'drawer', 'aria-label': d.title });
    const pill = d.pill ? `<span class="dpill">${esc(d.pill)}${d.status ? ` · <b>${esc(d.status)}</b><i></i>` : ''}</span>` : '';
    el.insertAdjacentHTML('beforeend', `<div class="photo"><img src="${esc(this.src(d.photo))}" alt="">${pill}</div>`);
    if (d.display || d.live) el.append(this.bento(d));
    el.insertAdjacentHTML('beforeend', `<h3>${esc(d.title)}</h3>${d.place ? `<p class="place">${PLACE_SVG}${esc(d.place)}</p>` : ''}`);
    if (d.kpis?.length) el.insertAdjacentHTML('beforeend', `<div class="kpis${d.row ? ' row' : ''}">${d.kpis.map(k => `<div class="kpi"><div class="v">${esc(k.value)}${k.unit ? ` <small>${esc(k.unit)}</small>` : ''}${k.delta ? `<span class="d">${esc(k.delta)}</span>` : ''}</div><div class="l">${esc(k.label)}</div></div>`).join('')}</div>`);
    if (d.badges?.length) el.insertAdjacentHTML('beforeend', `<div class="badges">${d.badges.map(b => `<span>${esc(b)}</span>`).join('')}</div>`);
    if (d.chart) el.append(this.chart(d.chart, d.chart.knob ? knobs[d.chart.knob] : undefined));
    if (d.note) el.insertAdjacentHTML('beforeend', `<p class="note">${esc(d.note)}</p>`);
    if (d.person) { const p = d.person; el.insertAdjacentHTML('beforeend', `<div class="person"><img src="${esc(this.src(p.photo))}" alt="${esc(p.name)}"><div><b>${esc(p.name)}</b><span class="role">${esc(p.role)}</span><q>${esc(p.quote)}</q></div></div>`); }
    if (d.buttons?.length) {
      const row = h('div', { class: 'buttons' });
      for (const b of d.buttons) { const btn = h('button', { type: 'button', class: b.tone ?? 'outline' }, esc(b.label)); btn.onclick = () => this.on.cta(b.id, { from: step.id }); row.append(btn); }
      el.append(row);
    }
    return el;
  }

  /** The bento's tiles: a close-up whose screen reads as the page draws it, and a live line in a dark card. */
  private bento(d: Dossier): HTMLElement {
    const b = h('div', { class: 'bento' });
    if (d.display) {
      const [x, y, w, hh] = d.display.screen;
      // the photo at its own proportions, centred in the tile (its sides cut off), the reading over its screen
      b.insertAdjacentHTML('beforeend', `<div class="disp"><div class="dimg" style="aspect-ratio:${d.display.aspect ?? 1}"><img src="${esc(this.src(d.display.photo))}" alt=""><div class="lcd" style="left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${hh * 100}%"><b>${esc(d.display.text)}</b>${d.display.sub ? `<span>${esc(d.display.sub)}</span>` : ''}</div></div></div>`);
    }
    if (d.live) {
      const v = d.live.values, n = v.length, mid = (Math.min(...v) + Math.max(...v)) / 2, span = Math.max(1e-6, Math.max(...v) - Math.min(...v)) * 1.9, lo = mid - span / 2, hi = mid + span / 2;
      // the line twice over, scrolled by half its width: a reading that never stops
      const pts = [...v, ...v].map((x, i) => `${(i / (n - 1) * 100).toFixed(1)},${(30 - (x - lo) / Math.max(1e-6, hi - lo) * 22).toFixed(1)}`);
      const id = `lg${++this.seq}`;
      b.insertAdjacentHTML('beforeend', `<div class="livec"><b>${esc(d.live.title)}</b><span class="st"><i></i>${esc(d.live.status)}</span><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10B981" stop-opacity=".45"/><stop offset="1" stop-color="#10B981" stop-opacity="0"/></linearGradient></defs><line x1="0" y1="17" x2="100" y2="17" stroke="rgba(255,255,255,.35)" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/><g class="scroll"><path d="M${pts.join(' L')} L${(2 * n - 1) / (n - 1) * 100},34 L0,34Z" fill="url(#${id})" transform="scale(.5 1)"/><path d="M${pts.join(' L')}" fill="none" stroke="#34D399" stroke-width="1.4" vector-effect="non-scaling-stroke" transform="scale(.5 1)"/></g></svg><span class="cap">${esc(d.live.caption)}</span></div>`);
    }
    return b;
  }

  /** Two lines over the year (peak, current), the current one filled, a marker at the knob's stop. */
  private chart(c: NonNullable<Dossier['chart']>, at?: number): HTMLElement {
    const all = [...c.peak, ...c.current], lo = Math.min(...all), hi = Math.max(...all), n = Math.max(c.peak.length, c.current.length);
    const pt = (v: number, i: number) => [i / (n - 1) * 240, 36 - (v - lo) / Math.max(1e-6, hi - lo) * 30];
    const line = (vs: number[]) => vs.map((v, i) => pt(v, i).map(q => q.toFixed(1)).join(' ')).join(' L');
    const k = at === undefined ? n - 1 : Math.max(0, Math.min(n - 1, at)), mk = pt(c.current[k] ?? c.current[c.current.length - 1], k);
    const [la, lb] = c.labels ?? ['Peak', 'Current'];
    const el = h('div', { class: 'dchart' });
    el.innerHTML = `<div class="t">${esc(c.title)}<span><i style="background:#F59E0B"></i>${esc(la)}<i style="background:#2563EB"></i>${esc(lb)}</span></div><svg viewBox="0 0 240 40" aria-hidden="true"><defs><linearGradient id="dc${++this.seq}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2563EB" stop-opacity=".22"/><stop offset="1" stop-color="#2563EB" stop-opacity="0"/></linearGradient></defs><path d="M${line(c.current)} L240 40 L0 40Z" fill="url(#dc${this.seq})"/><path d="M${line(c.peak)}" fill="none" stroke="#F59E0B" stroke-width="1.6"/><path d="M${line(c.current)}" fill="none" stroke="#2563EB" stroke-width="1.6"/><line x1="${mk[0].toFixed(1)}" y1="2" x2="${mk[0].toFixed(1)}" y2="40" stroke="rgba(11,18,32,.25)"/><circle cx="${mk[0].toFixed(1)}" cy="${mk[1].toFixed(1)}" r="3.4" fill="#2563EB" stroke="#fff" stroke-width="1.5"/></svg>`;
    return el;
  }

  // ---- a case study: its switcher (the stories), its stop's panel, its waypoints

  private story(step: Step, tr: Track): HTMLElement[] {
    const stories = Object.entries(this.lesson.tracks ?? {}).filter(([, t]) => t.label);
    const now = tr.stops.findIndex(s => s.step === step.id), stop = tr.stops[now];
    const out: HTMLElement[] = [];
    if (stories.length > 1) {
      const sw = h('div', { class: 'stories', role: 'group', 'aria-label': 'Case studies' });
      sw.append(h('p', { class: 'k' }, 'Case studies'));
      const row = h('div', { class: 'row' });
      for (const [id, t] of stories) {
        const b = h('button', { type: 'button', 'aria-pressed': String(t === tr) }, esc(t.label!));
        b.onclick = () => { if (t !== tr) this.on.open(t.stops[0].step); };
        row.append(b);
        b.dataset.track = id;
      }
      sw.append(row, h('p', { class: 'route' }, esc(`${tr.route ?? tr.title} · ${tr.stops.length} stops`)));
      out.push(sw);
    }
    if (stop) {
      const el = h('aside', { class: 'drawer story', 'aria-label': stop.place });
      el.insertAdjacentHTML('beforeend', `<div class="photo"><img src="${esc(this.src(stop.photo ?? ''))}" alt=""><span class="dpill">${esc(`Case study · ${tr.label ?? tr.title}`)}</span></div><h3>${esc(stop.title ?? stop.place)}</h3><p class="place">${PLACE_SVG}${esc(`${stop.place} · ${stop.time}`)}</p>`);
      if (stop.kpis?.length) el.insertAdjacentHTML('beforeend', `<div class="kpis row">${stop.kpis.map(k => `<div class="kpi"><div class="v">${esc(k.value)}</div><div class="l">${esc(k.label)}</div></div>`).join('')}</div>`);
      if (stop.note) el.insertAdjacentHTML('beforeend', `<p class="note">${esc(stop.note)}</p>`);
      const row = h('div', { class: 'buttons' });
      if (now < tr.stops.length - 1) {
        const back = h('button', { type: 'button', class: 'outline' }, now > 0 ? 'Previous stop' : 'All stories');
        back.onclick = () => this.on.open(now > 0 ? tr.stops[now - 1].step : (this.lesson.home ?? this.lesson.steps[0].id));
        const next = h('button', { type: 'button', class: 'amber' }, 'Next stop');
        next.onclick = () => this.on.open(tr.stops[now + 1].step);
        row.append(back, next);
      } else {
        const again = h('button', { type: 'button', class: 'outline' }, 'Replay story');
        again.onclick = () => this.on.open(tr.stops[0].step);
        const cta = h('button', { type: 'button', class: 'amber' }, esc(tr.cta?.label ?? 'Quote a Similar Lane'));
        cta.onclick = () => this.on.cta(tr.cta?.id ?? 'quote-lane', { from: step.id });
        row.append(again, cta);
      }
      el.append(row);
      out.push(el);
      // the waypoints: each stop a dot on a line (passed, here, to come), its place and time under it
      const wp = h('nav', { class: 'waypoints', 'aria-label': `${tr.label ?? tr.title}: stops` }), track = h('div', { class: 'track' });
      const pct = (i: number) => tr.stops.length > 1 ? i / (tr.stops.length - 1) * 100 : 0;
      track.append(h('div', { class: 'groove' }), h('div', { class: 'fill', style: `width:${pct(now)}%` }));
      tr.stops.forEach((s, i) => {
        const b = h('button', { type: 'button', class: i < now ? 'done' : i === now ? 'now' : '', style: `left:${pct(i)}%`, 'aria-label': `${s.place}, ${s.time}`, ...(i === now && { 'aria-current': 'step' }) });
        b.onclick = () => this.on.open(s.step);
        track.append(b, h('span', { class: `wl${i === 0 ? ' first' : i === tr.stops.length - 1 ? ' last' : ''}`, style: `left:${pct(i)}%` }, `<b>${esc(s.short ?? s.place)}</b>${esc(s.time)}`));
      });
      wp.append(track);
      out.push(wp);
    }
    return out;
  }

  // ---- marks over the picture

  private clearMarks() {
    this.spots.forEach(s => { s.mark.remove(); s.card.remove(); s.line.remove(); });
    this.offices.forEach(o => o.el.remove());
    this.callouts.forEach(c => { c.label.remove(); c.dot.remove(); c.line.remove(); });
    this.stations.forEach(o => o.el.remove());
    this.handles.forEach(it => { it.el.remove(); it.path.remove(); if (it.dragging) this.on.drag?.(it.hd.knob, false); });
    this.infos.forEach(it => { it.mark.remove(); it.card.remove(); it.line.remove(); });
    this.balloons.forEach(it => it.el.remove());
    this.spots = []; this.offices = []; this.callouts = []; this.stations = []; this.handles = []; this.infos = []; this.balloons = []; this.sheetEl = null;
    this.on.hover(null);
  }

  private addSpot(id: string, pin: Pin) {
    const s = pin.spot!, gid = `sp${++this.seq}`;
    const mark = h('button', { class: 'spot', type: 'button', 'aria-label': `${pin.text}: ${s.value} ${s.label}`, 'aria-expanded': String(!!s.open) }, PIN_SVG(gid));
    const card = h('div', { class: `spot-card${s.open ? ' open' : ''}`, role: 'note' }, `<img src="${esc(this.src(s.photo))}" alt=""><p><b>${esc(s.value)}</b>${esc(s.label)}</p>`);
    const line = document.createElementNS(NS, 'path'); line.setAttribute('class', 'lead amber');
    const it = { id, pin, mark, card, line, open: !!s.open };
    mark.onclick = e => { e.stopPropagation(); this.toggleSpot(it); };
    card.style.display = mark.style.display = 'none';
    this.layer.append(card, mark); this.leads.append(line);
    this.spots.push(it);
  }
  private toggleSpot(it: Atlas['spots'][number], open = !it.open) {
    for (const o of this.spots) { o.open = o === it ? open : false; o.card.classList.toggle('open', o.open); o.mark.setAttribute('aria-expanded', String(o.open)); }
    if (open) this.on.cta('hotspot', { pin: it.id });
  }
  /** A hotspot opened by its pin's id (the guided tour's). */
  openSpot(id: string) { const it = this.spots.find(s => s.id === id); if (it) this.toggleSpot(it, true); else this.openInfo(id); }

  private addOffice(id: string, pin: Pin, step: Step) {
    const gid = `of${++this.seq}`, on = !!pin.go && pin.go === step.id;
    const el = h('button', { class: `office${on ? ' on' : ''}`, type: 'button', 'aria-label': pin.text, ...(on && { 'aria-current': 'true' }) }, `${pin.thumb && on ? `<span class="thumb"><img src="${esc(this.src(pin.thumb))}" alt=""></span>` : ''}<span class="tag">${esc(pin.text)}</span><span class="stem"></span>${PIN_SVG(gid)}${on ? '<span class="ring"></span>' : ''}`);
    el.onclick = e => { e.stopPropagation(); if (pin.go) this.on.open(pin.go); };
    el.style.display = 'none';
    this.layer.append(el);
    this.offices.push({ id, pin, el });
  }

  /** A station: a numbered mark at a part's point that opens its stage ("02 Build", a line under it). */
  private addStation(id: string, pin: Pin, step: Step) {
    const m = /^([A-Z]|\d\d)\s+(.*)$/.exec(pin.text), here = !!pin.go && pin.go === step.id, detail = !!m && /^[A-Z]$/.test(m[1]);
    const el = h('button', { class: `station${here ? ' here' : ''}${detail ? ' detail' : ''}${pin.edge ? ' edge' : ''}`, type: 'button', 'aria-label': pin.tip ? `${pin.text}: ${pin.tip}` : pin.text, ...(here && { 'aria-current': 'true' }) },
      `${m ? `<b>${esc(m[1])}</b>` : ''}<span class="sn">${esc(m ? m[2] : pin.text)}</span>${pin.tip ? `<span class="st">${esc(pin.tip)}</span>` : ''}`);
    el.onclick = e => { e.stopPropagation(); if (pin.go && !here) this.on.open(pin.go); };
    el.style.display = 'none';
    this.layer.append(el);
    this.stations.push({ id, pin, el });
  }

  /** A handle's milestones: the passed ones lit, the last one passed told in its caption (at the stop the part says it is at, while a move plays it). */
  private fillMarks(it: Atlas['handles'][number], at?: number) {
    if (!it.marks.length || !it.cap) return;
    const v = at ?? this.kn[it.hd.knob] ?? 0;
    let now: (typeof it.marks)[number] | null = null;
    for (const x of it.marks) { const on = x.i <= v; x.el.classList.toggle('past', on); if (on && (!now || x.i > now.i)) now = x; }
    it.marks.forEach(x => x.el.classList.toggle('now', x === now));
    const key = `${now?.i ?? -1}|${JSON.stringify(this.kn)}`;
    if (key === it.capKey) return;
    it.capKey = key;
    it.cap.hidden = !now;
    if (now) it.cap.innerHTML = `<p class="ct">${now.m.tag === '' ? '' : `<b>${esc(now.m.tag ?? now.m.stop)}</b> — `}${fillWords(now.m.title, this.lesson, this.kn)}</p>${now.m.text ? `<p class="cx">${fillWords(now.m.text, this.lesson, this.kn)}</p>` : ''}`;
  }

  /** A hotspot of the drafting skin: a mark that pulses until opened (then a checked pin) and the card it opens. */
  private addInfo(id: string, pin: Pin) {
    const seen = this.explored.has(id), label = pin.text ? `<span class="il">${esc(pin.text)}</span>` : '';
    const mark = h('button', { class: `info-mark${seen ? ' seen' : ''}${pin.quiet ? ' quiet' : ''}`, type: 'button', 'aria-label': pin.text || pin.info!.title, 'aria-expanded': 'false' }, `<i class="pulse"></i><i class="pulse p2"></i><b>${seen ? CHECK : '+'}</b>${label}`);
    const card = h('div', { class: 'info-card', role: 'dialog', 'aria-label': pin.info!.title });
    const line = document.createElementNS(NS, 'path'); line.setAttribute('class', 'lead info');
    const it: Atlas['infos'][number] = { id, pin, mark, card, line, open: false, hover: false };
    // (one that opens a step flies there in place of opening a card)
    mark.onclick = e => { e.stopPropagation(); if (pin.go) { this.see(it); this.on.cta('hotspot', { pin: id }); this.on.open(pin.go); } else this.toggleInfo(it); };
    const hot = (on: boolean) => { it.hover = on; this.holdInfo(); };
    mark.addEventListener('pointerenter', () => hot(true)); mark.addEventListener('pointerleave', () => hot(false));
    mark.addEventListener('focus', () => hot(true)); mark.addEventListener('blur', () => hot(false));
    card.addEventListener('pointerdown', e => e.stopPropagation());
    mark.style.display = 'none'; card.style.display = 'none'; line.setAttribute('visibility', 'hidden');
    this.layer.append(mark, card); this.leads.append(line);
    this.infos.push(it);
  }
  /** The channel a hotspot shows its thing by: the hovered one's, else the open one's. */
  private holdInfo() {
    const it = this.infos.find(x => x.hover && x.pin.hl) ?? this.infos.find(x => x.open && x.pin.hl);
    this.on.hover(it ? [it.pin.hl![0].split('.')[0], it.pin.hl![0].split('.')[1], it.pin.hl![1]] : null);
  }
  private fillInfo(it: Atlas['infos'][number]) {
    const f = it.pin.info!, L = this.lesson, kn = this.kn;
    it.card.innerHTML = `<button type="button" class="x" aria-label="Close">×</button>${f.kicker ? `<p class="ik">${fillWords(f.kicker, L, kn)}</p>` : ''}<h4>${fillWords(f.title, L, kn)}</h4>${f.art ? `<div class="art">${fillPlain(f.art, L, kn)}</div>` : ''}${f.body ? `<p class="ib">${fillWords(f.body, L, kn)}</p>` : ''}${f.rows?.length ? `<dl class="ir">${f.rows.map(([a, b]) => `<div><dt>${fillWords(a, L, kn)}</dt><dd>${fillWords(b, L, kn)}</dd></div>`).join('')}</dl>` : ''}${f.stamp ? `<p class="stamp"><span>✓</span>${fillWords(f.stamp, L, kn)}</p>` : ''}`;
    it.card.querySelector<HTMLButtonElement>('.x')!.onclick = e => { e.stopPropagation(); this.toggleInfo(it, false); };
    if (f.actions?.length) {
      const row = h('div', { class: 'ia' });
      for (const a of f.actions) {
        const b = h('button', { type: 'button' }, esc(a.label));
        b.onclick = e => {
          e.stopPropagation();
          for (const [k, v] of Object.entries(a.set ?? {})) { const i = this.lesson.knobs[k]?.stops.indexOf(v) ?? -1; if (i >= 0) this.on.knob?.(k, i); }
          if (a.go) this.on.open(a.go);
          else { b.classList.add('done'); b.innerHTML = `${CHECK} Loaded`; this.on.cta('load-config', { pin: it.id, set: a.set }); }
        };
        row.append(b);
      }
      it.card.append(row);
    }
  }
  private toggleInfo(it: Atlas['infos'][number], open = !it.open) {
    for (const o of this.infos) {
      const on = o === it ? open : false;
      if (on && !o.open) this.fillInfo(o);
      o.open = on; o.card.classList.toggle('open', on); o.mark.classList.toggle('open', on); o.mark.setAttribute('aria-expanded', String(on));
    }
    if (open) this.see(it);
    if (open) this.on.cta('hotspot', { pin: it.id });
    this.holdInfo();
  }
  /** A hotspot opened: its mark a checked pin from now on. */
  private see(it: Atlas['infos'][number]) {
    if (this.explored.has(it.id)) return;
    this.explored.add(it.id); it.mark.classList.add('seen'); it.mark.querySelector('b')!.innerHTML = CHECK;
    try { sessionStorage.setItem(`lesson-player:explored:${this.lesson.id}`, JSON.stringify([...this.explored])); } catch { /* storage off */ }
  }
  private closeInfos() { for (const o of this.infos) if (o.open) this.toggleInfo(o, false); }
  /** The stop a knob's handle stands at on the picture, when the part says where (Handle.now). */
  stopOf(knob: string): number | undefined { return this.handles.find(x => x.hd.knob === knob)?.stopNow; }
  /** A hotspot opened by its pin's id (the guided tour's). */
  openInfo(id: string) { const it = this.infos.find(s => s.id === id); if (it && !it.pin.go) this.toggleInfo(it, true); }

  /** A handle: the knob as a dimension line on the picture, dragged along it, its stops clicked, its arrows keyed. */
  private addHandle(hd: Handle) {
    const k = this.lesson.knobs[hd.knob];
    if (!k) return;
    const n = k.stops.length, el = h('div', { class: 'handle' });
    const title = hd.label ? h('div', { class: 'hd-t' }, esc(hd.label)) : null;
    const knob = h('button', { class: 'hd-k', type: 'button', role: 'slider', 'aria-label': hd.label ?? k.label, 'aria-valuemin': '0', 'aria-valuemax': String(n - 1) });
    const hit = h('div', { class: 'hd-hit', 'aria-hidden': 'true' });
    const labels = k.stops.map((s, i) => {
      const shown = !!s && (!hd.every || i % hd.every === 0 || i === n - 1), l = h('div', { class: 'hd-l' }, shown ? esc(s) : '');
      l.hidden = !shown; l.onclick = e => { e.stopPropagation(); this.on.knob?.(hd.knob, i); };
      return l;
    });
    const path = document.createElementNS(NS, 'path'); path.setAttribute('class', 'hd-track');
    // milestones: a mark at each one's stop (pressed, the knob jumps there), the last one passed told over the line
    const marks = (hd.marks ?? []).map(m => {
      const i = k.stops.indexOf(m.stop), b = h('button', { class: 'hd-m', type: 'button', 'aria-label': `${m.stop}: ${m.title}` }, `<i></i><span><b>${esc(m.tag ?? m.stop)}</b><em>${fillWords(m.label ?? m.title, this.lesson, this.kn)}</em></span>`);
      b.onclick = e => { e.stopPropagation(); if (i >= 0) this.on.knob?.(hd.knob, i); };
      b.addEventListener('pointerdown', e => e.stopPropagation());
      return { m, i, el: b };
    }).filter(x => x.i >= 0);
    const cap = marks.length ? h('div', { class: 'hd-cap', role: 'status', 'aria-live': 'polite' }) : null;
    el.append(hit, ...labels, ...(title ? [title] : []), ...marks.map(x => x.el), ...(cap ? [cap] : []), knob);
    this.layer.append(el); this.leads.append(path);
    const it: Atlas['handles'][number] = { hd, el, knob, hit, labels, title, path, marks, cap };
    this.fillMarks(it);
    // the press, as a stop: the nearest along the line to where the pointer is
    const stopAt = (e: PointerEvent) => {
      if (!it.a || !it.b) return null;
      const r = this.layer.getBoundingClientRect(), sx = this.layer.offsetWidth / (r.width || 1), sy = this.layer.offsetHeight / (r.height || 1);
      const x = (e.clientX - r.left) * sx, y = (e.clientY - r.top) * sy, dx = it.b[0] - it.a[0], dy = it.b[1] - it.a[1];
      const t = Math.max(0, Math.min(1, ((x - it.a[0]) * dx + (y - it.a[1]) * dy) / (dx * dx + dy * dy || 1)));
      return Math.round(t * (n - 1));
    };
    const grab = (e: PointerEvent) => {
      e.preventDefault(); e.stopPropagation();
      const target = e.currentTarget as HTMLElement; target.setPointerCapture(e.pointerId);
      it.dragging = true; el.classList.add('drag'); this.on.drag?.(hd.knob, true);
      const go = (ev: PointerEvent) => { const i = stopAt(ev); if (i !== null && i !== (this.kn[hd.knob] ?? 0)) this.on.knob?.(hd.knob, i); };
      go(e);
      const up = () => { target.removeEventListener('pointermove', go); target.removeEventListener('pointerup', up); target.removeEventListener('pointercancel', up); it.dragging = false; el.classList.remove('drag'); this.on.drag?.(hd.knob, false); };
      target.addEventListener('pointermove', go); target.addEventListener('pointerup', up); target.addEventListener('pointercancel', up);
    };
    knob.addEventListener('pointerdown', grab); hit.addEventListener('pointerdown', grab);
    knob.addEventListener('keydown', e => {
      const i = this.kn[hd.knob] ?? 0, d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : d ? Math.max(0, Math.min(n - 1, i + d)) : -1;
      if (to < 0) return;
      e.preventDefault(); e.stopPropagation(); if (to !== i) this.on.knob?.(hd.knob, to);
    });
    el.style.display = 'none'; path.setAttribute('visibility', 'hidden');
    this.handles.push(it);
  }

  private addCallout(c: NonNullable<Step['callouts']>[number]) {
    const label = h('div', { class: 'callout', tabindex: '0' }, fillWords(c.text, this.lesson, this.kn));
    const dot = h('div', { class: `callout-dot${c.tone === 'cyan' ? ' cyan' : ''}` });
    const line = document.createElementNS(NS, 'path'); line.setAttribute('class', `lead ${c.tone ?? 'amber'}`);
    const it: Atlas['callouts'][number] = { c, label, dot, line };
    const hot = (on: boolean) => { label.classList.toggle('hot', on); line.classList.toggle('hot', on); if (c.hl) this.on.hover(on ? [c.hl[0].split('.')[0], c.hl[0].split('.')[1], c.hl[1]] : null); };
    label.addEventListener('pointerenter', () => hot(true)); label.addEventListener('pointerleave', () => hot(false));
    label.addEventListener('focus', () => hot(true)); label.addEventListener('blur', () => hot(false));
    dot.style.display = 'none';
    this.layer.append(label, dot); this.leads.append(line);
    this.callouts.push(it);
  }

  /** Each mark where its point is now (frame px); hidden while the camera flies or the point is off the picture. */
  frame(anchor: Anchor, flying: boolean, w: number, hh: number, turned = false) {
    // what lies under the drawer (or the stories' panels) cannot be pressed: hidden as if off the picture
    const panels = [this.drawer, this.quoteEl, ...this.view.querySelectorAll<HTMLElement>('.drawer, .stories, .switcher, .waypoints, .backchip, .chipcard, .counters:not([hidden]), .dock')].filter((e): e is HTMLElement => !!e && e.isConnected && e.offsetWidth > 0);
    const narrow = !!this.view.closest('.narrow');
    // (the drafting skin's route bar, at the sheet's top left, outside the picture's layer: a panel all the same)
    const route = this.view.parentElement?.querySelector<HTMLElement>(':scope > .route:not([hidden])'); if (route) panels.push(route);
    const boxes = [...new Set(panels)].map(e => e.matches('.drawer, .quote-form') ? (narrow ? [-1e4, e.offsetTop - 8, 1e4, 1e4] : [e.offsetLeft - 8, -1e4, 1e4, 1e4]) : [e.offsetLeft - 8, e.offsetTop - 8, e.offsetLeft + e.offsetWidth + 8, e.offsetTop + e.offsetHeight + 8]);
    const under = (p: [number, number]) => boxes.some(([l, t, r, b]) => p[0] > l && p[0] < r && p[1] > t && p[1] < b);
    const right = this.drawer?.isConnected && !narrow ? this.drawer.offsetLeft - 10 : w - 8;
    // (the tour's pill keeps left of a drawer on the right)
    if (this.tourEl) this.tourEl.style.right = this.drawer?.isConnected && !narrow ? `${w - this.drawer.offsetLeft + 12}px` : '';
    // (a callout's label stays below the panels at the top left: the chips' card)
    // (a chips' card at the top keeps the labels under it; one at the foot, as the drafting skin's, does not)
    const chips = this.view.querySelector<HTMLElement>('.chipcard'), top = chips?.isConnected && chips.offsetTop < hh / 2 ? chips.offsetTop + chips.offsetHeight + 10 : 70;
    const inside = (p: [number, number] | null): p is [number, number] => !!p && p[0] > 4 && p[0] < w - 4 && p[1] > 4 && p[1] < hh - 4 && !under(p);
    for (const s of this.spots) {
      const p = flying ? null : anchor(s.pin.on, s.pin.anchor), shown = inside(p);
      s.mark.style.display = s.card.style.display = shown ? '' : 'none';
      s.line.setAttribute('visibility', shown && s.open ? 'visible' : 'hidden');
      if (!shown) continue;
      const [x, y] = p!, [dx, dy] = s.pin.spot!.at, cw = s.card.offsetWidth || 226, ch = s.card.offsetHeight || 150;
      s.mark.style.left = `${x}px`; s.mark.style.top = `${y}px`;
      const cx = Math.max(8, Math.min(right - cw, x + dx)), cy = Math.max(64, Math.min(hh - ch - 8, y + dy));
      s.card.style.left = `${cx}px`; s.card.style.top = `${cy}px`;
      // the line from the pin's head to the nearest point of the card's edge
      const hx = x, hy = y - 22, nx = Math.max(cx, Math.min(cx + cw, hx)), ny = Math.max(cy, Math.min(cy + ch, hy));
      s.line.setAttribute('d', `M${hx.toFixed(1)} ${hy.toFixed(1)} L${nx.toFixed(1)} ${ny.toFixed(1)}`);
    }
    for (const o of this.offices) {
      const p = flying ? null : anchor(o.pin.on, o.pin.anchor), shown = inside(p);
      o.el.style.display = shown ? '' : 'none';
      // (a pin whose label would sit under the top bar is left out; a label near the left edge is held inside the picture)
      if (shown && p![1] < 150) { o.el.style.display = 'none'; continue; }
      if (shown) {
        o.el.style.left = `${p![0]}px`; o.el.style.top = `${p![1]}px`;
        const tag = o.el.querySelector<HTMLElement>('.tag'), tw = tag?.offsetWidth ?? 0, push = Math.max(0, 10 - (p![0] - tw / 2)) - Math.max(0, p![0] + tw / 2 - right);
        if (tag) tag.style.transform = push ? `translateX(${push}px)` : '';
        o.el.classList.toggle('flip', p![0] - tw / 2 + push - 110 < 8);
      }
    }
    for (const st of this.stations) {
      const p = flying ? null : anchor(st.pin.on, st.pin.anchor), shown = inside(p);
      st.el.style.display = shown ? '' : 'none';
      // (the next stage at the right edge's middle; under a drawer when one stands there)
      if (st.pin.edge === 'right') { const dr = this.drawer?.isConnected && !narrow ? this.drawer : null; st.el.style.display = flying ? 'none' : ''; st.el.style.left = `${w - 40 - st.el.offsetWidth / 2}px`; st.el.style.top = `${dr ? dr.offsetTop + dr.offsetHeight + 34 : hh * .5}px`; continue; }
      if (shown) { const [ox, oy] = st.pin.offset ?? [0, 0]; st.el.style.left = `${p![0] + ox}px`; st.el.style.top = `${p![1] + oy}px`; }
    }
    for (const it of this.handles) {
      const k = this.lesson.knobs[it.hd.knob], n = k.stops.length;
      const A = flying ? null : anchor(it.hd.on, it.hd.from), B = flying ? null : anchor(it.hd.on, it.hd.to), shown = !!A && !!B;
      it.el.style.display = shown ? '' : 'none'; it.path.setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (!shown) continue;
      it.a = A!; it.b = B!;
      const dx = B![0] - A![0], dy = B![1] - A![1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, side = it.hd.side ?? 1, nx = -uy * side, ny = ux * side;
      const P = (i: number): [number, number] => [A![0] + dx * i / Math.max(1, n - 1), A![1] + dy * i / Math.max(1, n - 1)];
      // the line, a tick at every stop (longer where a stop is named), short end bars as a dimension line has
      let d = `M${A![0].toFixed(1)} ${A![1].toFixed(1)} L${B![0].toFixed(1)} ${B![1].toFixed(1)}`;
      for (let i = 0; i < n; i++) { const [x, y] = P(i), t = it.labels[i].hidden ? 4 : 8; d += ` M${(x - nx * t).toFixed(1)} ${(y - ny * t).toFixed(1)} L${(x + nx * t).toFixed(1)} ${(y + ny * t).toFixed(1)}`; }
      it.path.setAttribute('d', d);
      it.labels.forEach((l, i) => { if (l.hidden) return; const [x, y] = P(i); l.style.left = `${x + nx * 20}px`; l.style.top = `${y + ny * 20}px`; l.classList.toggle('sel', i === (this.kn[it.hd.knob] ?? 0)); l.dataset.side = Math.abs(nx) > .5 ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'below' : 'above'); });
      // the handle: where the part says the thing is now (on the line), else at the knob's stop
      const v = this.kn[it.hd.knob] ?? 0, now = it.hd.now && !it.dragging ? anchor(it.hd.on, it.hd.now) : null;
      let hx = P(v)[0], hy = P(v)[1];
      if (now) { const t = Math.max(0, Math.min(1, ((now[0] - A![0]) * dx + (now[1] - A![1]) * dy) / (L * L))); hx = A![0] + dx * t; hy = A![1] + dy * t; it.stopNow = Math.round(t * (n - 1) + 1e-6); this.fillMarks(it, it.stopNow); } else it.stopNow = undefined;
      it.knob.style.left = `${hx}px`; it.knob.style.top = `${hy}px`;
      it.knob.setAttribute('aria-valuenow', String(v)); it.knob.setAttribute('aria-valuetext', k.notes?.[v] ?? k.stops[v] ?? '');
      // the line's own hit strip, as long as it and turned along it
      Object.assign(it.hit.style, { left: `${A![0]}px`, top: `${A![1]}px`, width: `${L}px`, transform: `rotate(${Math.atan2(dy, dx)}rad)` });
      if (it.title && it.hd.titleEnd) { it.title.style.left = `${B![0] + ux * 26}px`; it.title.style.top = `${B![1] + uy * 26}px`; it.title.dataset.side = Math.abs(ux) > .5 ? (ux > 0 ? 'right' : 'left') : (uy > 0 ? 'below' : 'above'); }
      else if (it.title) { it.title.style.left = `${A![0] - ux * 22}px`; it.title.style.top = `${A![1] - uy * 22}px`; it.title.dataset.side = Math.abs(ux) > .5 ? (ux > 0 ? 'left' : 'right') : (uy > 0 ? 'above' : 'below'); }
      // the milestones on the other side of the line from its stop names, the caption beyond them over the line's start
      for (const x of it.marks) { const [mx, my] = P(x.i); x.el.style.left = `${mx - nx * 13}px`; x.el.style.top = `${my - ny * 13}px`; }
      if (it.cap) { it.cap.style.left = `${A![0] - nx * 64}px`; it.cap.style.top = `${A![1] - ny * 64}px`; }
    }
    // the hotspots: the mark on its point; an open card beside it (right if there is room, else left), a leader to it
    for (const it of this.infos) {
      const p = flying ? null : anchor(it.pin.on, it.pin.anchor), shown = inside(p) && p[0] > 24 && p[0] < w - 24 && p[1] > 24 && p[1] < hh - 24;
      it.mark.style.display = shown ? '' : 'none';
      const open = shown && it.open;
      it.card.style.display = open ? '' : 'none'; it.line.setAttribute('visibility', open ? 'visible' : 'hidden');
      if (!shown) { if (it.open) { it.open = false; it.card.classList.remove('open'); it.mark.classList.remove('open'); this.holdInfo(); } continue; }
      const [x, y] = p!, [ox, oy] = it.pin.offset ?? [0, 0], mx = x + ox, my = y + oy;
      it.mark.style.left = `${mx}px`; it.mark.style.top = `${my}px`;
      if (!open) continue;
      const cw = it.card.offsetWidth || 300, ch = it.card.offsetHeight || 200, gap = 34;
      // (a card keeps above a handle's caption it would cover: the milestone's words stay readable)
      let floor = hh - 12;
      const side = it.pin.info?.side, toRight = side === 'left' ? mx - gap - cw < 8 : side === 'right' ? mx + gap + cw <= right - 8 || mx - gap - cw < 8 : mx + gap + cw <= right - 8 || mx - gap - cw < 8;
      // (to the right, past the mark's own name; up, above the mark with its right edge near it)
      const tag = it.mark.querySelector<HTMLElement>('.il'), tagW = tag && toRight ? tag.offsetWidth + 6 : 0, up = side === 'up';
      const cx = up ? Math.max(8, Math.min(right - 8 - cw, mx - cw + 60)) : toRight ? Math.min(right - 8 - cw, mx + gap + tagW) : mx - gap - cw;
      // (and clear of the title block in the corner: above it, where it would cover it)
      { const hd = this.view.parentElement?.querySelector<HTMLElement>('.head'), lr = this.layer.getBoundingClientRect(); if (hd && hd.offsetWidth && !narrow) { const r = hd.getBoundingClientRect(), k = this.layer.offsetWidth / (lr.width || 1), l = (r.left - lr.left) * k, t = (r.top - lr.top) * k; if (cx + cw > l - 8) floor = Math.min(floor, t - 12); } }
      for (const hd of this.handles) { const cap = hd.cap; if (!cap || cap.hidden || hd.el.style.display === 'none' || !cap.offsetHeight) continue; const l = parseFloat(cap.style.left), t = parseFloat(cap.style.top) - cap.offsetHeight; if (cx < l + cap.offsetWidth && cx + cw > l) floor = Math.min(floor, t - 12); }
      const cy = up ? Math.max(40, Math.min(floor - ch, my - ch - 28)) : Math.max(40, Math.min(floor - ch, my - ch * .38));
      it.card.style.left = `${cx}px`; it.card.style.top = `${cy}px`;
      const ex = up ? Math.max(cx + 14, Math.min(cx + cw - 14, mx)) : toRight ? cx : cx + cw, ey = up ? cy + ch : Math.max(cy + 14, Math.min(cy + ch - 14, my));
      it.line.setAttribute('d', up ? `M${mx.toFixed(1)} ${(my - 14).toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}` : `M${(mx + (toRight ? 14 : -14) + (toRight ? tagW : 0)).toFixed(1)} ${my.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`);
    }
    // an assembly's balloons: the number and the name beside its piece, filled while the line stands at it
    for (const it of this.balloons) {
      const p = flying ? null : anchor(it.b.on, it.b.anchor), shown = !!p && p[0] > 4 && p[0] < w - 4 && p[1] > 4 && p[1] < hh - 4 && !(this.sheetEl?.classList.contains('open'));
      it.el.style.display = shown ? '' : 'none';
      if (!shown) continue;
      it.el.style.left = `${p![0]}px`; it.el.style.top = `${p![1]}px`;
      const k = it.b.knob ? this.lesson.knobs[it.b.knob] : null, hd = it.b.knob ? this.handles.find(x => x.hd.knob === it.b.knob) : null;
      it.el.classList.toggle('now', !!k && !!it.b.stop && (hd?.stopNow ?? this.kn[it.b.knob!] ?? 0) === k.stops.indexOf(it.b.stop));
    }
    this.drawSheet();
    const placed: [number, number, number, number][] = [];
    for (const c of this.callouts) {
      const off = !!c.c.knob && !(c.c.stops ?? []).includes(this.kn[c.c.knob] ?? 0);
      const p = flying || off ? null : anchor(c.c.on, c.c.anchor), shown = !!p && p[0] > 0 && p[0] < right && p[1] > 60 && p[1] < hh;
      c.label.style.display = shown ? '' : 'none';
      c.dot.style.display = shown ? '' : 'none';
      c.line.setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (!shown) continue;
      // at rest the label sits where it was laid out, and its point there is kept; turned, it moves with its point
      if (!turned) c.base = [p![0], p![1]];
      const [x, y] = p!, lw = c.label.offsetWidth, lh = c.label.offsetHeight, d = turned && c.base ? [x - c.base[0], y - c.base[1]] : [0, 0];
      // (the drafting skin sets its labels in a column on their left edges; the others centre them)
      const flush = this.lesson.skin === 'drafting';
      const lx = flush ? Math.max(8, Math.min(right - lw, c.c.at[0] + d[0])) : Math.max(lw / 2 + 8, Math.min(right - lw / 2, c.c.at[0] + d[0]));
      // (and above the turntable's angle buttons at the foot)
      let ly = Math.max(top + lh / 2, Math.min(hh - lh / 2 - 58, c.c.at[1] + d[1]));
      // turned, two labels may meet: the later one steps clear of those already placed (below, else above)
      for (let k = 0; k < 4; k++) {
        const hit = placed.find(([l, t, r, b]) => (flush ? lx : lx - lw / 2) < r && (flush ? lx + lw : lx + lw / 2) > l && ly - lh / 2 < b && ly + lh / 2 > t);
        if (!hit) break;
        ly = hit[3] + lh / 2 + 6 <= hh - 8 ? hit[3] + lh / 2 + 6 : hit[1] - lh / 2 - 6;
      }
      placed.push(flush ? [lx, ly - lh / 2, lx + lw, ly + lh / 2] : [lx - lw / 2, ly - lh / 2, lx + lw / 2, ly + lh / 2]);
      c.label.style.left = `${lx}px`; c.label.style.top = `${ly}px`;
      c.dot.style.left = `${x}px`; c.dot.style.top = `${y}px`;
      // out of the label's side toward the point, along a short level run, then straight to the point
      const toR = x > (flush ? lx + lw / 2 : lx), sx = flush ? (toR ? lx + lw : lx) : lx + (toR ? lw / 2 : -lw / 2), ex = sx + (toR ? 1 : -1) * Math.min(28, Math.abs(x - sx) * .4);
      c.line.setAttribute('d', `M${sx.toFixed(1)} ${ly.toFixed(1)} L${ex.toFixed(1)} ${ly.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}`);
      void lh;
    }
  }

  // ---- an assembly's balloons, a part's drawing over the picture

  private addBalloon(b: Balloon) {
    const el = h('div', { class: `balloon${b.side === 'left' ? ' left' : ''}` }, `<i></i><b>${esc(b.n)}</b><span>${fillWords(b.text, this.lesson, this.kn)}</span>`);
    if (b.knob && b.stop) { const i = this.lesson.knobs[b.knob]?.stops.indexOf(b.stop) ?? -1; if (i >= 0) { el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer'; el.onclick = e => { e.stopPropagation(); this.on.knob?.(b.knob!, i); }; } }
    el.style.display = 'none';
    this.layer.append(el);
    this.balloons.push({ b, el });
  }

  /** The sheet a part's drawing is laid on: dragged to pan, the wheel zooms about the pointer, a double click puts it back. */
  private sheetOf(step: Step): HTMLElement {
    const el = h('section', { class: 'cad-sheet', 'aria-label': step.sheet!.label ?? 'Drawing' });
    el.innerHTML = '<div class="cad-draw"></div><p class="cad-hint">Drag to move · scroll to zoom · double-click to fit</p>';
    this.sheetEl = el; this.sheetKey = ''; this.sheetBox = null;
    const draw = el.querySelector<HTMLElement>('.cad-draw')!, svg = () => draw.querySelector('svg'), full = (): [number, number, number, number] => (svg()?.dataset.box ?? '0 0 1000 700').split(' ').map(Number) as [number, number, number, number];
    const put = (b: [number, number, number, number]) => { this.sheetBox = b; svg()?.setAttribute('viewBox', b.map(v => v.toFixed(2)).join(' ')); };
    const unit = () => { const r = draw.getBoundingClientRect(), b = this.sheetBox ?? full(); return Math.max(b[2] / (r.width || 1), b[3] / (r.height || 1)); };
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); if (e.button) return;
      const b0 = this.sheetBox ?? full(), k = unit(), x0 = e.clientX, y0 = e.clientY;
      draw.setPointerCapture(e.pointerId); draw.classList.add('drag');
      const go = (ev: PointerEvent) => put([b0[0] - (ev.clientX - x0) * k, b0[1] - (ev.clientY - y0) * k, b0[2], b0[3]]);
      const up = () => { draw.removeEventListener('pointermove', go); draw.removeEventListener('pointerup', up); draw.removeEventListener('pointercancel', up); draw.classList.remove('drag'); };
      draw.addEventListener('pointermove', go); draw.addEventListener('pointerup', up); draw.addEventListener('pointercancel', up);
    });
    el.addEventListener('wheel', e => {
      e.preventDefault(); e.stopPropagation();
      const r = draw.getBoundingClientRect(), f = full(), b = this.sheetBox ?? f, w = Math.max(f[2] / 6, Math.min(f[2], b[2] * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * .004))), q = w / b[2];
      const px = b[0] + b[2] * (e.clientX - r.left) / (r.width || 1), py = b[1] + b[3] * (e.clientY - r.top) / (r.height || 1);
      put(w >= f[2] - .01 ? f : [px - (px - b[0]) * q, py - (py - b[1]) * q, w, b[3] * q]);
    }, { passive: false });
    el.addEventListener('dblclick', e => { e.stopPropagation(); put(full()); });
    return el;
  }
  /** The sheet open while its knob says so, drawn again when the part's drawing would come out different. */
  private drawSheet() {
    const el = this.sheetEl, s = this.step?.sheet;
    if (!el || !s) return;
    const k = this.lesson.knobs[s.knob], open = !!k && k.stops[this.kn[s.knob] ?? 0] === s.stop, was = el.classList.contains('open');
    if (open !== was) { el.classList.toggle('open', open); if (!open) this.sheetKey = ''; }
    if (!open) return;
    const d = this.on.drawing?.(s.on, s.drawing), key = d?.key() ?? '';
    if (!d || key === this.sheetKey) return;
    const again = this.sheetKey !== '';
    this.sheetKey = key; this.sheetBox = null;
    const draw = el.querySelector<HTMLElement>('.cad-draw')!;
    draw.innerHTML = d.svg();
    // (drawn line by line as it opens; a change of units or cladding is simply redrawn)
    draw.querySelector('svg')?.classList.toggle('draws', !again);
  }

  // ---- the guided tour's pill

  tourShow(t: { i: number; n: number; title: string; text?: string; paused: boolean; k: number } | null) {
    if (!t) { this.tourEl?.remove(); this.tourEl = null; return; }
    if (!this.tourEl) {
      const el = this.tourEl = h('div', { class: 'tour-pill', role: 'status' });
      el.innerHTML = `<button type="button" class="pp"></button><div class="tt"><div class="tx"></div><div class="tsay"></div><div class="bar"><span></span></div></div><button type="button" class="x" aria-label="End the tour">${CLOSE}</button>`;
      el.querySelector<HTMLButtonElement>('.pp')!.onclick = e => { e.stopPropagation(); this.on.tour(el.dataset.paused === '1' ? 'resume' : 'pause'); };
      el.querySelector<HTMLButtonElement>('.x')!.onclick = e => { e.stopPropagation(); this.on.tour('stop'); };
      this.view.append(el);
    }
    const el = this.tourEl, pp = el.querySelector<HTMLButtonElement>('.pp')!;
    el.dataset.paused = t.paused ? '1' : '0';
    pp.innerHTML = t.paused ? PLAY : PAUSE; pp.setAttribute('aria-label', t.paused ? 'Resume the tour' : 'Pause the tour');
    el.querySelector('.tx')!.innerHTML = `<b>Guided tour ${t.i + 1}/${t.n}</b>${esc(t.title)}`;
    el.querySelector('.tsay')!.textContent = t.text ?? '';
    (el.querySelector('.bar span') as HTMLElement).style.width = `${(t.k * 100).toFixed(1)}%`;
  }

  // ---- the quote form

  get quoteOpen() { return !!this.quoteEl; }
  closeQuote() { this.quoteEl?.remove(); this.quoteEl = null; }

  /** The quote form over the drawer, filled from the context (a hub, the cargo, a story, a lane); `spec`: the spec sheet's. */
  quote(ctx: Record<string, string>, kind: 'quote' | 'spec' = 'quote') {
    const q = this.lesson.quote;
    if (!q) return;
    this.closeQuote();
    const desk = q.desks.find(d => d.match.some(m => Object.values(ctx).some(v => v.toLowerCase().includes(m.toLowerCase())))) ?? q.desks[q.desks.length - 1];
    const el = this.quoteEl = h('form', { class: 'quote-form', 'aria-label': kind === 'spec' ? 'Spec sheet' : q.title, novalidate: true });
    const est = kind === 'quote' && q.estimate ? this.estimate(q.estimate) : '';
    const chips = est ? '' : Object.entries(ctx).filter(([k]) => k !== 'desk' && k !== 'origin' && k !== 'destination').map(([k, v]) => `<span>${esc(k[0].toUpperCase() + k.slice(1))}: ${esc(v)}</span>`).join('');
    const field = (name: string, label: string, type = 'text', value = '', req = true) => `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}"${req ? ' required' : ''} autocomplete="${type === 'email' ? 'email' : name === 'name' ? 'name' : name === 'company' ? 'organization' : 'off'}"><span class="err"></span></label>`;
    const lab = (k: string, d: string) => q.labels?.[k] ?? d, sel = q.labels?.cargoKey ?? 'cargo';
    const cargo = q.cargo.map(c => `<option${c === ctx[sel] || (!!ctx[sel] && ctx[sel].includes(c)) ? ' selected' : ''}>${esc(c)}</option>`).join('');
    const vols = (q.volumes ?? ['1–5 / week', '6–20 / week', '21–50 / week', '50+ / week']).map(v => `<option>${esc(v)}</option>`).join('');
    el.innerHTML = kind === 'spec'
      ? `<button type="button" class="x" aria-label="Close">×</button><h3>Download the spec sheet</h3><p class="intro">${esc(ctx.hub ?? 'The facility')}'s spec sheet (PDF): floor plan, dock schedule, certifications.</p>${chips ? `<div class="ctx">${chips}</div>` : ''}${field('name', 'Name')}${field('email', 'Work email', 'email')}${field('company', 'Company')}<button class="send" type="submit">Email me the spec sheet</button><p class="fine">The PDF arrives in a minute. No newsletters.</p>`
      : `<button type="button" class="x" aria-label="Close">×</button><h3>${esc(q.title)}</h3><p class="intro">${esc(q.intro ?? '')} It goes straight to our <b>${esc(desk.name)}</b>.</p>${est}${chips ? `<div class="ctx">${chips}</div>` : ''}<div class="two">${field('name', 'Name')}${lab('company', 'Company') ? field('company', lab('company', 'Company')) : ''}</div>${field('email', lab('email', 'Work email'), 'email')}<div class="two">${lab('origin', 'Origin') ? field('origin', lab('origin', 'Origin'), 'text', ctx.origin ?? ctx.hub ?? '') : ''}${lab('destination', 'Destination') ? field('destination', lab('destination', 'Destination'), 'text', ctx.destination ?? '') : ''}</div><div class="two wide1"><label>${esc(lab('cargo', 'Cargo'))}<select name="cargo">${cargo}</select></label><label>${esc(lab('volume', 'Volume'))}<select name="volume">${vols}</select></label></div><label>Notes<textarea name="notes"></textarea></label><button class="send" type="submit">${esc(lab('send', 'Send to the') + ' ' + desk.name)}</button><p class="fine">No obligation, no newsletters.</p>`;
    el.querySelector<HTMLButtonElement>('.x')!.onclick = () => this.closeQuote();
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('submit', e => {
      e.preventDefault();
      const bad = [...el.querySelectorAll<HTMLInputElement>('input[required]')].filter(i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
      el.querySelectorAll('.bad').forEach(i => i.classList.remove('bad'));
      el.querySelectorAll('.err').forEach(e => { e.textContent = ''; });
      const say: Record<string, string> = { name: 'Enter your name', company: 'Enter your company', email: 'Enter an email, as name@example.com', origin: q.labels?.originAsk ?? 'From where?', destination: 'To where?' };
      if (bad.length) { bad.forEach(i => { i.classList.add('bad'); const e = i.nextElementSibling; if (e?.classList.contains('err')) e.textContent = i.value.trim() && i.type === 'email' ? 'That email looks incomplete' : say[i.name] ?? 'Needed'; }); bad[0].focus(); return; }
      const data = Object.fromEntries(new FormData(el as HTMLFormElement).entries()) as Record<string, string>;
      // the lead, as a CRM would get it: the form, the context it was opened from, the desk it routes to
      this.on.cta(kind === 'spec' ? 'spec-sheet' : 'lead', { ...ctx, ...data, desk: desk.name, kind });
      el.classList.add('sent');
      el.innerHTML = `<button type="button" class="x" aria-label="Close">×</button><div class="done"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="21" fill="#D1FAE5"/><path d="M13 22.5l6 6 12-13" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><b>${kind === 'spec' ? 'On its way' : `Sent to the ${esc(desk.name)}`}</b><p>${kind === 'spec' ? `The spec sheet goes to ${esc(data.email)}.` : esc(q.labels?.reply ?? 'A lane specialist replies within one business day, with this view attached.')}</p></div>`;
      el.querySelector<HTMLButtonElement>('.x')!.onclick = () => this.closeQuote();
    });
    this.view.append(el);
    requestAnimationFrame(() => el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }));
  }

  /** The estimate from the knobs now: each row's words and cost ("Included" at none), the total as a range. */
  private estimate(e: NonNullable<NonNullable<Lesson['quote']>['estimate']>): string {
    const L = this.lesson, kn = this.kn;
    let sum = 0;
    const rows = e.rows.map(r => {
      const v = r.cost ? tableAt(r.cost.values, r.cost.knobs, kn) : 0; sum += v;
      const val = v > 0 ? `${r.plus ? '+' : r.est ? 'Est. ' : ''}${money(v)}` : 'Included';
      return `<div class="er"><dt>${esc(r.label)}</dt><dd><span>${fillWords(r.text, L, kn)}</span><b${v > 0 ? '' : ' class="inc"'}>${val}</b></dd></div>`;
    }).join('');
    const round = (v: number) => Math.round(v / 1000) * 1000, [a, b] = e.total.spread;
    return `<div class="estimate" aria-label="${esc(e.title ?? 'Your configuration')}"><p class="et">${esc(e.title ?? 'Your configuration')}</p><dl>${rows}</dl><div class="etot"><span>${esc(e.total.label)}</span><b>${money(round(sum * a))} – ${money(round(sum * b))}</b>${e.total.note ? `<small>${esc(e.total.note)}</small>` : ''}</div></div>`;
  }

  /** The first load's screen: how much has landed (0 → 1), gone for good at null. */
  loading(k: number | null) {
    if (k === null) { this.loader.classList.add('done'); return; }
    this.loadBar.style.width = `${Math.round(Math.max(.06, k) * 100)}%`;
  }
  /** A note in the middle of the picture while a view's own model loads (null: none). */
  note(text: string | null) {
    this.loadNote.hidden = !text;
    if (text) { const sp = this.loadNote.lastElementChild!; if (sp.textContent !== text) sp.textContent = text; if (this.loadNote.parentElement !== this.view || this.view.lastElementChild !== this.loadNote) this.view.append(this.loadNote); }
  }

  /** Escape: the quote form closes first; false when there was nothing to close. */
  escape(): boolean { if (this.quoteEl) { this.closeQuote(); return true; } if (this.infos.some(it => it.open)) { this.closeInfos(); return true; } return false; }

  dispose() { this.clearMarks(); this.closeQuote(); this.tourShow(null); }
}
