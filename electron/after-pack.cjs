// electron-builder leaves node_modules out of extraResources whatever the filter says, so the studio's (installed
// for the target by scripts/stage-app.mjs) is copied in here, after packing and before signing.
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
};
