// The arrow keys inside every radio group and tab list on the page, as their roles promise: ← → (↑ ↓ in a vertical
// list) move to the next option and choose it, Home and End to the first and last. One listener for the whole page,
// so each group needs nothing of its own; a group that handles its keys itself (it calls preventDefault) is left
// alone. A tab list marked data-activate="manual" only moves focus: Enter or Space opens the tab, for workspaces that
// take a moment to show.

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

function arrowKeys(e: KeyboardEvent) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !(e.target instanceof HTMLElement)) return;
  const item = e.target.closest<HTMLElement>('[role="radio"], [role="tab"]');
  const group = item?.closest<HTMLElement>('[role="radiogroup"], [role="tablist"]');
  if (!item || !group) return;
  const vertical = group.getAttribute('aria-orientation') === 'vertical';
  if (vertical ? e.key === 'ArrowLeft' || e.key === 'ArrowRight' : group.role === 'tablist' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return;
  const items = Array.from(group.querySelectorAll<HTMLElement>('[role="radio"], [role="tab"]'))
    .filter(el => el.closest('[role="radiogroup"], [role="tablist"]') === group && !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true');
  const at = items.indexOf(item);
  if (at < 0) return;
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key in NEXT ? (at + NEXT[e.key] + items.length) % items.length : -1;
  if (to < 0) return;
  e.preventDefault();
  items[to].focus();
  if (group.dataset.activate !== 'manual') items[to].click();
}

if (typeof document !== 'undefined') document.addEventListener('keydown', arrowKeys);
