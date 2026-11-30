// The lesson player's one file a page loads: <script type="module" src="player.js"></script>, then
// <lesson-player src="lessons/<id>.json"></lesson-player>. Its type is declared on the page (a shadow root cannot
// declare fonts), under a name of its own so a host page's fonts are never touched; the file travels beside player.js.
import { LessonPlayer } from './element.ts';

if (!document.getElementById('lesson-player-fonts')) {
  const font = new URL('./assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2', import.meta.url).href;
  const inter = new URL('./assets/fonts/inter-latin-wght-normal.woff2', import.meta.url).href;
  const dm = new URL('./assets/fonts/dm-sans-latin-wght-normal.woff2', import.meta.url).href;
  const serif = new URL('./assets/fonts/source-serif-4-latin-wght-normal.woff2', import.meta.url).href;
  const rc = (w: number) => ({ 400: new URL('./assets/fonts/roboto-condensed-latin-400-normal.woff2', import.meta.url), 500: new URL('./assets/fonts/roboto-condensed-latin-500-normal.woff2', import.meta.url), 600: new URL('./assets/fonts/roboto-condensed-latin-600-normal.woff2', import.meta.url), 700: new URL('./assets/fonts/roboto-condensed-latin-700-normal.woff2', import.meta.url) })[w]!.href;
  const style = document.createElement('style');
  style.id = 'lesson-player-fonts';
  // Roboto Condensed: an editorial lesson's type (editorial.ts); DM Sans: the older lessons'
  style.textContent = `@font-face { font-family: "Lesson Jakarta"; src: url("${font}") format("woff2"); font-weight: 200 800; font-style: normal; font-display: swap; }
@font-face { font-family: "Lesson DM Sans"; src: url("${dm}") format("woff2"); font-weight: 100 1000; font-style: normal; font-display: swap; }
@font-face { font-family: "Lesson Inter"; src: url("${inter}") format("woff2"); font-weight: 300 700; font-style: normal; font-display: swap; }
@font-face { font-family: "Lesson Serif"; src: url("${serif}") format("woff2"); font-weight: 200 900; font-style: normal; font-display: swap; }
${[400, 500, 600, 700].map(w => `@font-face { font-family: "Lesson Roboto Condensed"; src: url("${rc(w)}") format("woff2"); font-weight: ${w}; font-style: normal; font-display: swap; }`).join('\n')}`;
  document.head.append(style);
}
if (!customElements.get('lesson-player')) customElements.define('lesson-player', LessonPlayer);

export { LessonPlayer };
