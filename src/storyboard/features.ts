// Parts of the studio that can be turned off in Settings, per browser (or the desktop app). Turning one off hides
// it everywhere and changes nothing on disk: what was made with it stays, and comes back when it is turned on.
// Changing a setting reloads the page, so a component reads it as it renders.

const NO_3D_KEY = 'cs-motion.no-3d';

/** A desktop app built for 2D only (electron/main.ts sets VITE_CS_MOTION_NO_3D): the 3D features stay off, with no switch. */
export const locked3d = import.meta.env?.VITE_CS_MOTION_NO_3D === '1';

/** Whether the 3D features show: the 3D sequence, look tests and showcases in Blender, 3D views and exports, WebGL. On unless turned off. */
export function show3d(): boolean {
  if (locked3d) return false;
  try { return typeof localStorage === 'undefined' || localStorage.getItem(NO_3D_KEY) !== '1'; } catch { return true; }
}
export function setShow3d(on: boolean) {
  try { if (on) localStorage.removeItem(NO_3D_KEY); else localStorage.setItem(NO_3D_KEY, '1'); } catch { /* a convenience */ }
}
