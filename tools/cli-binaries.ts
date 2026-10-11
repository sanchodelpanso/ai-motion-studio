import { existsSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from './scene-store.ts';

export type CliName = 'claude' | 'codex' | 'gemini' | 'agy';

/**
 * Returns the isolated auth / profile directory for the application.
 * In Electron, this is located inside the user data directory: <userData>/auth/<provider>.
 * In dev / standalone, this is located in ~/.config/cs-motion/auth/<provider>
 * (or ~/Library/Application Support/Explanation Motion Studio/auth on macOS).
 */
export function getAppAuthDir(provider?: string): string {
  if (process.env.CS_MOTION_AUTH_DIR) {
    const dir = provider ? path.join(process.env.CS_MOTION_AUTH_DIR, provider) : process.env.CS_MOTION_AUTH_DIR;
    try { mkdirSync(dir, { recursive: true }); } catch { /* ignore */ }
    return dir;
  }

  let baseAuthDir: string;
  if (process.platform === 'darwin') {
    baseAuthDir = path.join(os.homedir(), 'Library', 'Application Support', 'Explanation Motion Studio', 'auth');
  } else if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    baseAuthDir = path.join(appData, 'Explanation Motion Studio', 'auth');
  } else {
    baseAuthDir = path.join(os.homedir(), '.config', 'cs-motion', 'auth');
  }

  const target = provider ? path.join(baseAuthDir, provider) : baseAuthDir;
  try { mkdirSync(target, { recursive: true }); } catch { /* ignore */ }
  return target;
}

/**
 * Whether the user explicitly wants to use Docker for Claude isolation instead of native app isolation.
 * Defaults to false (native isolated profile). Set CLAUDE_FORCE_DOCKER=1 to opt into Docker.
 */
export const isDockerPreferred = (): boolean =>
  process.env.CLAUDE_FORCE_DOCKER === '1' ||
  process.env.CLAUDE_FORCE_DOCKER === 'true' ||
  Boolean(process.env.CLAUDE_DOCKER_IMAGE || process.env.CLAUDE_DOCKER_VOLUME);

/**
 * Finds a CLI binary by searching:
 * 1. Environment variable overrides (e.g. CLAUDE_BIN, CODEX_BIN, AGY_BIN, GEMINI_BIN)
 * 2. Bundled Electron application resources (<resources>/bin/<name>)
 * 3. Bundled studio dependencies (<resources>/studio/node_modules/.bin/<name>)
 * 4. Local checkout directories (ROOT/bin/<name>, ROOT/node_modules/.bin/<name>)
 * 5. Standard user installation locations (~/.local/bin/<name>, /opt/homebrew/bin/<name>, /usr/local/bin/<name>)
 * 6. Fallback to the binary name on system PATH
 */
export function resolveCliBin(name: CliName): string {
  const isWin = process.platform === 'win32';
  const exeName = isWin ? `${name}.exe` : name;
  const cmdName = isWin ? `${name}.cmd` : name;

  // 1. Env variable overrides
  if (name === 'claude' && process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  if (name === 'codex' && process.env.CODEX_BIN) return process.env.CODEX_BIN;
  if ((name === 'gemini' || name === 'agy') && process.env.AGY_BIN) return process.env.AGY_BIN;
  if ((name === 'gemini' || name === 'agy') && process.env.GEMINI_BIN) return process.env.GEMINI_BIN;

  const candidates: string[] = [];

  // 2. Electron packaged resources (process.resourcesPath)
  const resourcesPath = (process as unknown as { resourcesPath?: string }).resourcesPath;
  if (resourcesPath) {
    candidates.push(
      path.join(resourcesPath, 'bin', exeName),
      path.join(resourcesPath, 'bin', name),
      path.join(resourcesPath, 'studio', 'node_modules', '.bin', cmdName),
      path.join(resourcesPath, 'studio', 'node_modules', '.bin', name),
    );
  }

  // 3. Local checkout resources
  candidates.push(
    path.join(ROOT, 'bin', exeName),
    path.join(ROOT, 'bin', name),
    path.join(ROOT, 'node_modules', '.bin', cmdName),
    path.join(ROOT, 'node_modules', '.bin', name),
  );

  // 4. Standard platform directories
  const home = os.homedir();
  candidates.push(
    path.join(home, '.local', 'bin', exeName),
    path.join(home, '.local', 'bin', name),
    path.join(home, '.local', 'share', 'claude', 'versions', 'current'),
    path.join(home, '.local', 'share', 'claude', 'versions', 'default'),
  );

  if (process.platform === 'darwin') {
    candidates.push(
      path.join('/opt/homebrew/bin', name),
      path.join('/usr/local/bin', name),
    );
  }

  for (const candidate of candidates) {
    try {
      if (existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // ignore check error
    }
  }

  // 5. Fallback to system PATH
  return name === 'gemini' ? 'agy' : name;
}

/**
 * Returns environment variables configured with isolated CLI paths.
 */
export function getCliEnv(provider?: 'claude' | 'codex' | 'gemini', isolated = true): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };

  // Prepend bundled paths to PATH if they exist
  const prependPaths: string[] = [];
  const resourcesPath = (process as unknown as { resourcesPath?: string }).resourcesPath;
  if (resourcesPath) {
    prependPaths.push(path.join(resourcesPath, 'bin'), path.join(resourcesPath, 'studio', 'node_modules', '.bin'));
  }
  prependPaths.push(path.join(ROOT, 'bin'), path.join(ROOT, 'node_modules', '.bin'));

  const validPaths = prependPaths.filter(p => {
    try { return existsSync(p); } catch { return false; }
  });

  if (validPaths.length > 0) {
    env.PATH = `${validPaths.join(path.delimiter)}${path.delimiter}${env.PATH || ''}`;
  }

  if (isolated) {
    if (provider === 'claude' || !provider) {
      env.CLAUDE_CONFIG_DIR = getAppAuthDir('claude');
    }
    if (provider === 'codex' || !provider) {
      env.CODEX_HOME = getAppAuthDir('codex');
    }
    if (provider === 'gemini' || !provider) {
      const geminiDir = getAppAuthDir('gemini');
      env.HOME = geminiDir;
      if (process.platform === 'win32') {
        env.USERPROFILE = geminiDir;
        env.APPDATA = geminiDir;
        env.LOCALAPPDATA = geminiDir;
      }
      env.GEMINI_CLI_HOME = geminiDir;
      env.AGY_CONFIG_DIR = path.join(geminiDir, '.gemini');
    }
  }

  return env;
}
