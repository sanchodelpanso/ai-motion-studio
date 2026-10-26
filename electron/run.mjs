// Starts the desktop app from the checkout (npm run app). Editors built on Electron (VS Code, Cursor) set
// ELECTRON_RUN_AS_NODE in their terminals, which would start Electron as plain Node, so it is cleared here.
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const electron = createRequire(import.meta.url)('electron');
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const here = path.dirname(fileURLToPath(import.meta.url));
// What the app prints goes to the terminal and to renders/app-output.log: a page that dies prints why there (V8's
// fatal errors), where DevTools, gone with it, cannot show it.
const log = path.join(here, '..', 'renders', 'app-output.log');
mkdirSync(path.dirname(log), { recursive: true });
const out = createWriteStream(log, { flags: 'w' });
const child = spawn(electron, [path.join(here, 'app'), ...process.argv.slice(2)], { stdio: ['inherit', 'pipe', 'pipe'], env });
child.stdout.on('data', d => { process.stdout.write(d); out.write(d); });
child.stderr.on('data', d => { process.stderr.write(d); out.write(d); });
child.on('exit', code => out.end(() => process.exit(code ?? 0)));
