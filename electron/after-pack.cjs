// electron-builder leaves node_modules out of extraResources whatever the filter says, so the studio's (installed
// for the target by scripts/stage-app.mjs) is copied in here, after packing and before signing.
const { execFileSync } = require('node:child_process');
const { cpSync, existsSync, readdirSync, chmodSync } = require('node:fs');
const path = require('node:path');
const { Arch } = require('builder-util');

exports.default = async function afterPack(context) {
  const os = { darwin: 'mac', win32: 'win', linux: 'linux' }[context.electronPlatformName];
  const from = path.join(__dirname, 'stage', `${os}-${Arch[context.arch]}`, 'studio', 'node_modules');
  if (!existsSync(from)) throw new Error(`${from} is missing: run node scripts/stage-app.mjs ${os} ${Arch[context.arch]} first.`);
  const resources = context.electronPlatformName === 'darwin'
    ? path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
    : path.join(context.appOutDir, 'resources');
  cpSync(from, path.join(resources, 'studio', 'node_modules'), { recursive: true, verbatimSymlinks: true });

  const binDir = path.join(resources, 'bin');
  if (existsSync(binDir) && process.platform !== 'win32') {
    for (const file of readdirSync(binDir)) {
      try { chmodSync(path.join(binDir, file), 0o755); } catch { /* ignore */ }
    }
  }

  // Without a Developer ID electron-builder signs nothing, and Electron's own signature no longer matches the renamed
  // bundle: macOS calls a downloaded copy "damaged" and offers only the Trash. Signed ad hoc the bundle is whole, and
  // opens from System Settings > Privacy & Security > Open Anyway. --deep signs Electron's frameworks and helpers; what
  // Resources holds (claude, Python, Chromium) is sealed as it is, keeping the signatures it came with, claude's
  // Keychain sign-in among them. electron-builder signs over this when it finds an identity.
  if (context.electronPlatformName === 'darwin') {
    const app = path.join(resources, '..', '..');
    execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
    execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' });
  }
};
