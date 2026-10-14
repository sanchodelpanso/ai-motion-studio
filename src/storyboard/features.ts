// Parts of the studio that can be turned off in Settings, per browser (or the desktop app). Turning one off hides
// it everywhere and changes nothing on disk: what was made with it stays, and comes back when it is turned on.
// Changing a setting reloads the page, so a component reads it as it renders.

const NO_3D_KEY = 'cs-motion.no-3d';

/** Whether the 3D features show: the 3D sequence, look tests and showcases in Blender, 3D views and exports, WebGL. On unless turned off. */
export function show3d(): boolean {
  try { return typeof localStorage === 'undefined' || localStorage.getItem(NO_3D_KEY) !== '1'; } catch { return true; }
}
export function setShow3d(on: boolean) {
  try { if (on) localStorage.removeItem(NO_3D_KEY); else localStorage.setItem(NO_3D_KEY, '1'); } catch { /* a convenience */ }
}
