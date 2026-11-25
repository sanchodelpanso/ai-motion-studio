// Two lessons on one page (check A7): removing one lets its WebGL context go; the other keeps working.
document.getElementById('remove')?.addEventListener('click', e => {
  const b = document.getElementById('b');
  if (!b) return;
  const debug = b.debug;
  b.remove();
  e.target.textContent = `Removed: its context ${debug.contextLost() ? 'was let go' : 'is still held'}`;
  e.target.disabled = true;
});
