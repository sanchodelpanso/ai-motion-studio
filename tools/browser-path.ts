// The browser frames are rendered in. Google Chrome when it is installed; on Windows Microsoft Edge, which every
// Windows 10 and 11 has; else a headless Chromium the app installed for itself (tools/setup.ts), or Playwright's own
// (shipped with the Mac app, scripts/stage-app.mjs). A Windows app staged on a Mac ships no Chromium of its own.
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { TOOLS_HOME } from './local-runtime.ts';

const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const programFiles = () => [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean) as string[];

/** Where the setup page installs a headless Chromium (PLAYWRIGHT_BROWSERS_PATH for its install). */
export const OWN_BROWSERS = path.join(TOOLS_HOME, 'browsers');

/** The headless shell under a Playwright browsers folder, found by name: its folders carry Playwright's revision. */
function headlessShellIn(dir: string): string | undefined {
  const names = new Set(['chrome-headless-shell', 'chrome-headless-shell.exe', 'headless_shell', 'headless_shell.exe']);
  const walk = (d: string, depth: number): string | undefined => {
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) if (e.isFile() && names.has(e.name)) return path.join(d, e.name);
    if (depth) for (const e of entries) if (e.isDirectory()) { const f = walk(path.join(d, e.name), depth - 1); if (f) return f; }
  };
  return walk(dir, 3);
}

export interface FoundBrowser { name: string; path?: string }

/** The browser to render with: undefined path means Playwright's own, which must then be installed. */
export function renderBrowser(): FoundBrowser | null {
  if (process.env.CHROME_PATH) return { name: 'CHROME_PATH', path: process.env.CHROME_PATH };
  if (process.platform === 'darwin' && existsSync(MAC_CHROME)) return { name: 'Google Chrome', path: MAC_CHROME };
  if (process.platform === 'win32') {
    for (const base of programFiles()) {
      const chrome = path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe');
      if (existsSync(chrome)) return { name: 'Google Chrome', path: chrome };
    }
    for (const base of programFiles()) {
      const edge = path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe');
      if (existsSync(edge)) return { name: 'Microsoft Edge', path: edge };
    }
  }
  const own = headlessShellIn(OWN_BROWSERS);
  if (own) return { name: 'Headless Chromium', path: own };
  const shipped = process.env.PLAYWRIGHT_BROWSERS_PATH && headlessShellIn(process.env.PLAYWRIGHT_BROWSERS_PATH);
  if (shipped) return { name: 'Headless Chromium (shipped)', path: shipped };
  if (process.platform === 'linux') return { name: 'Playwright Chromium' };
  return null;
}

/** For chromium.launch: the browser's path, or undefined to try Playwright's own. */
export const browserExecutable = () => renderBrowser()?.path;
