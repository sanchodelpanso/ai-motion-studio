// Starts the desktop app from the checkout (npm run app). Editors built on Electron (VS Code, Cursor) set
// ELECTRON_RUN_AS_NODE in their terminals, which would start Electron as plain Node, so it is cleared here.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const electron = createRequire(import.meta.url)('electron');
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
const child = spawn(electron, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'app'), ...process.argv.slice(2)], { stdio: 'inherit', env });
child.on('exit', code => process.exit(code ?? 0));
