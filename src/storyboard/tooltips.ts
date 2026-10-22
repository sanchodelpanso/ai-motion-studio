// Escape hides the tooltip showing on hover or focus, wherever it is, without moving the pointer or the focus away
// (WCAG 1.4.13): the page is marked tips-off, and the stylesheet hides every tooltip while it is. The mark goes once
// the pointer moves or the focus moves on, so the next thing pointed at or focused shows its tooltip as usual.

const root = typeof document === 'undefined' ? null : document.documentElement;

if (root) {
  const on = () => root.classList.remove('tips-off');
  // Capture: a panel or a dialog that handles Escape itself stops it before the document would hear it.
  window.addEventListener('keydown', e => { if (e.key === 'Escape') root.classList.add('tips-off'); }, true);
  window.addEventListener('pointermove', e => { if (e.movementX || e.movementY) on(); }, { passive: true });
  window.addEventListener('focusin', on);
}
