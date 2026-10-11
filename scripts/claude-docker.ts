// One command to get the Docker Claude account working: start Docker, build the image, sign in, check.
// Safe to run again at any time; each step is skipped when it is already done.
//   npm run claude:docker              set up (or confirm) everything
//   npm run claude:docker -- --rebuild rebuild the image (to update the CLI)
//   npm run claude:docker -- --logout  forget the container's login
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOCKER_IMAGE, DOCKER_VOLUME } from '../tools/claude-cli.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const image = DOCKER_IMAGE(), volume = DOCKER_VOLUME();
const flags = new Set(process.argv.slice(2));
const step = (n: number, text: string) => console.log(`\n[${n}/4] ${text}`);
const fail = (text: string): never => { console.error(`\n✗ ${text}`); process.exit(1); };
const docker = (args: string[], opts: { inherit?: boolean } = {}) =>
  spawnSync('docker', args, { encoding: 'utf8', stdio: opts.inherit ? 'inherit' : ['ignore', 'pipe', 'pipe'] });
const daemonUp = () => docker(['info']).status === 0;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const mount = ['-v', `${volume}:/home/node/.claude`];

const auth = () => {
  const r = docker(['run', '--rm', ...mount, image, 'auth', 'status']);
  try { return JSON.parse(r.stdout) as { loggedIn?: boolean; email?: string }; } catch { return { loggedIn: false }; }
};

async function main() {
  step(1, 'Docker');
  if (docker(['--version']).error) fail('Docker is not installed. Get Docker Desktop from https://www.docker.com/products/docker-desktop/ and run this again.');
  if (!daemonUp()) {
    if (process.platform === 'darwin') {
      console.log('  Docker is not running; starting Docker Desktop…');
      spawn('open', ['-a', 'Docker'], { detached: true, stdio: 'ignore' }).unref();
    } else console.log('  Docker is not running; waiting for it…');
    for (let i = 0; i < 60 && !daemonUp(); i++) { process.stdout.write('.'); await sleep(2000); }
    console.log();
    if (!daemonUp()) fail('Docker did not start within two minutes. Start it by hand and run this again.');
  }
  console.log('  running');

  step(2, `Image ${image}`);
  if (flags.has('--rebuild') || docker(['image', 'inspect', image]).status !== 0) {
    console.log('  building (a minute or two the first time)…');
    const build = docker(['build', ...(flags.has('--rebuild') ? ['--no-cache', '--pull'] : []), '-t', image, path.join(ROOT, 'tools', 'claude-docker')], { inherit: true });
    if (build.status !== 0) fail('The image did not build. The output above says why.');
  } else console.log('  already built (use --rebuild to update the CLI)');

  step(3, 'Sign in');
  if (flags.has('--logout')) { docker(['run', '--rm', ...mount, image, 'auth', 'logout']); console.log('  signed out'); }
  let who = auth();
  if (who.loggedIn) console.log(`  already signed in${who.email ? ` as ${who.email}` : ''}`);
  else {
    if (!process.stdin.isTTY) fail('Not signed in, and this is not an interactive terminal. Run `npm run claude:docker` in a terminal.');
    console.log('  Sign in with the OTHER Claude account (the one for Docker). A link appears; open it, approve, paste the code back here.\n');
    const login = docker(['run', '--rm', '-it', ...mount, image, 'auth', 'login'], { inherit: true });
    who = auth();
    if (!who.loggedIn) fail(`Sign-in did not complete${login.status ? ` (exit ${login.status})` : ''}. Run this again.`);
    console.log(`\n  signed in${who.email ? ` as ${who.email}` : ''}`);
  }

  step(4, 'Check');
  const hello = docker(['run', '--rm', ...mount, image, '-p', 'Reply with the single word: ready', '--model', 'haiku', '--tools', '', '--no-session-persistence']);
  if (hello.status !== 0) fail(`The CLI did not answer: ${(hello.stderr || hello.stdout).trim().split('\n').slice(-3).join(' ')}`);
  console.log(`  answered: ${hello.stdout.trim().slice(0, 60)}`);
  console.log('\n✓ Claude (Docker) is ready. Pick it in the engine menu in the app.\n');
}

main().catch(e => fail((e as Error).message));
