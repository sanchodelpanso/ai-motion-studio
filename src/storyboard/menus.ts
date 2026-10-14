// Menus that drop down from a button (the top bar's burger, engine, settings and activity, Share, a card's actions):
// one open at a time anywhere in the app. Opening one closes the one open; a press outside it, focus moving out of
// it or Escape closes it. A <details className="dropdown"> follows this on its own; a menu kept in React state
// says when it opens and closes with useMenu.
import { useEffect, type RefObject } from 'react';

interface OpenMenu { root(): Element | null; close(): void }
let current: OpenMenu | null = null;

const closeCurrent = (focusBack = false) => {
  const menu = current;
  if (!menu) return;
  current = null;
  const root = menu.root();
  menu.close();
  if (focusBack) root?.querySelector<HTMLElement>('summary, [aria-haspopup]')?.focus();
};

function opened(menu: OpenMenu) {
  if (current && current.root() !== menu.root()) closeCurrent();
  current = menu;
}
function closed(root: Element | null) { if (current && current.root() === root) current = null; }

const outside = (target: EventTarget | null) => !!current && !(target instanceof Node && current.root()?.contains(target));

if (typeof document !== 'undefined' && !(window as { __menus?: boolean }).__menus) {
  (window as { __menus?: boolean }).__menus = true;
  // toggle does not bubble, so it is listened for on the way down.
  document.addEventListener('toggle', e => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.classList.contains('dropdown')) return;
    if (d.open) opened({ root: () => d, close: () => { d.open = false; } }); else closed(d);
  }, true);
  document.addEventListener('pointerdown', e => { if (outside(e.target)) closeCurrent(); }, true);
  document.addEventListener('focusin', e => { if (outside(e.target)) closeCurrent(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) { e.stopPropagation(); closeCurrent(true); } });
}

/** A menu shown from React state: `root` holds its button and its panel both, so pressing the button is not outside it. */
export function useMenu(open: boolean, close: () => void, root: RefObject<Element | null>) {
  useEffect(() => {
    if (!open) return;
    const menu = { root: () => root.current, close };
    opened(menu);
    return () => closed(root.current);
  }, [open]);
}
