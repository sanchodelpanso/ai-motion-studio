// Where the studio's sections are, for the burger menu every page's top bar opens: React pages and the Look lab
// (plain DOM) both build it from this list. Importing it also sets up the rule that one menu is open at a time.
import './menus.ts';
import { show3d } from './features.ts';

export const APP_NAME = 'AI Motion Studio';
export const APP_ICON = '/app-icon.svg';

export type Section = 'storyboards' | 'looks' | 'look-lab' | 'scene2d' | 'characters' | 'dev';

export const sections = (): { id: Section; href: string; label: string }[] => [
  { id: 'storyboards', href: '/storyboard.html', label: 'Storyboards' },
  { id: 'looks', href: '/looks.html', label: 'Looks' },
  ...(show3d() ? [{ id: 'look-lab' as const, href: '/look-lab.html', label: 'Look lab' }] : []),
  { id: 'scene2d', href: '/scene2d-studio.html', label: 'Scene 2D' },
  { id: 'characters', href: '/characters.html', label: 'Characters' },
  { id: 'dev', href: '/dev.html', label: 'Dev' },
];

/** lucide's `menu` icon as markup, for the page without React. */
export const BURGER_ICON = '<svg class="lucide lucide-menu" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16" /></svg>';

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The burger menu and the brand, as markup, for a page without React. */
export function topBarStartHtml(current?: Section, label: (s: string) => string = s => s): string {
  const links = sections().map(s => `<a href="${s.href}"${s.id === current ? ' aria-current="page"' : ''}>${esc(label(s.label))}</a>`).join('');
  return `<details class="dropdown app-menu"><summary class="app-menu-btn" aria-label="${esc(label('Menu'))}" title="${esc(label('Menu'))}">${BURGER_ICON}</summary>`
    + `<nav class="app-menu-panel" aria-label="${esc(label('Sections'))}">${links}</nav></details>`
    + `<a class="brand" href="/storyboard.html"><img class="brand-icon" src="${APP_ICON}" alt="" />${APP_NAME}</a>`;
}
