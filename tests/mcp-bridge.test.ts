// The host-side MCP bridge that lets the Dockerised Claude CLI reach stdio servers, tested with a stand-in server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentRunner } from '../tools/cli-agent.ts';
import { openMcpBridge } from '../tools/mcp-bridge.ts';
import { SCENE_MCP } from '../tools/shot-agent.ts';

const ECHO = { command: process.execPath, args: ['-e', "process.stdin.on('data',d=>process.stdout.write('echo:'+d))"], env: { X: '1' } };
const run = (bridge: { command: string; args: string[] }, args: string[]) => spawn(bridge.command, [bridge.args[0], bridge.args[1], '127.0.0.1', ...args], { stdio: ['pipe', 'pipe', 'ignore'] });

test('the container-side command relays bytes to a host server once the token matches', async () => {
  const bridge = await openMcpBridge(ECHO);
  try {
    const [host, port, token] = bridge.args.slice(2);
    assert.equal(host, 'host.docker.internal');
    const client = spawn(bridge.command, [bridge.args[0], bridge.args[1], '127.0.0.1', port, token], { stdio: ['pipe', 'pipe', 'ignore'] });
    let out = '';
    client.stdout.on('data', d => { out += d; });
    client.stdin.write('hello');
    await new Promise<void>(resolve => { const t = setInterval(() => { if (out.includes('echo:hello')) { clearInterval(t); resolve(); } }, 20); });
    client.kill();
  } finally { bridge.close(); }
});

test('a connection without the token gets nothing and no server is started', async () => {
  const bridge = await openMcpBridge(ECHO);
  try {
    const client = run(bridge, [bridge.args[3], 'wrong']);
    let out = '';
    client.stdout.on('data', d => { out += d; });
    client.stdin.write('hello');
    await new Promise(resolve => client.on('close', resolve));
    assert.equal(out, '');
  } finally { bridge.close(); }
});

test('in Docker the agent is started through docker run with the server bridged and the config inline', async () => {
  const log = path.join(os.tmpdir(), `fake-docker-agent-${process.pid}.json`);
  const keep = { ...process.env };
  Object.assign(process.env, {
    CLAUDE_DOCKER_IMAGE: 'img', CLAUDE_DOCKER_VOLUME: 'vol', FAKE_CLAUDE_LOG: log,
    CLAUDE_DOCKER_BIN: fileURLToPath(new URL('./fixtures/fake-claude-agent.mjs', import.meta.url)),
  });
  try {
    await agentRunner('claude-docker')({ server: SCENE_MCP, system: 's', prompt: 'p', model: 'sonnet', effort: 'low' });
    const argv: string[] = JSON.parse(await readFile(log, 'utf8'));
    assert.deepEqual(argv.slice(0, 2), ['run', '--rm']);
    assert.equal(argv.at(-1) === undefined, false);
    const config = JSON.parse(argv[argv.indexOf('--mcp-config') + 1]);
    assert.equal(config.mcpServers[SCENE_MCP.name].command, 'node');
    assert.equal(config.mcpServers[SCENE_MCP.name].args[0], '-e');
    assert.ok(argv.includes('img') && argv.indexOf('img') < argv.indexOf('-p'));
  } finally {
    for (const k of ['CLAUDE_DOCKER_IMAGE', 'CLAUDE_DOCKER_VOLUME', 'CLAUDE_DOCKER_BIN', 'FAKE_CLAUDE_LOG']) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; }
    await rm(log, { force: true });
  }
});
