// Lets a Claude CLI inside Docker use an MCP server that has to run on the host (it drives Blender and reads the
// project). The server stays a stdio process; the container only gets a tiny `node -e` command that connects to a
// loopback TCP port and pipes bytes. The host side spawns the real server per connection and pipes the socket to it.
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import net from 'node:net';
import { ROOT } from './scene-store.ts';

interface ServerCommand { command: string; args: string[]; env?: Record<string, string> }

/** The container side: send the token, then relay stdin/stdout. Runs under `node -e <script> host port token`. */
const CLIENT = "const[h,p,t]=process.argv.slice(1),s=require('net').connect(+p,h,()=>s.write(t+'\\n'));process.stdin.pipe(s);s.pipe(process.stdout);s.on('close',()=>process.exit())";

export interface McpBridge {
  /** The command to put in the container's MCP config in place of the server's own. */
  command: string; args: string[];
  close(): void;
}

export async function openMcpBridge(server: ServerCommand, hostName = 'host.docker.internal'): Promise<McpBridge> {
  const token = randomBytes(16).toString('hex');
  const children = new Set<ChildProcess>();
  const listener = net.createServer(socket => {
    let head = Buffer.alloc(0), child: ChildProcess | null = null;
    const stop = () => { child?.kill('SIGTERM'); socket.destroy(); };
    socket.on('close', stop);
    socket.on('error', stop);
    socket.on('data', (chunk: Buffer) => {
      if (child) return void child.stdin?.write(chunk);
      head = Buffer.concat([head, chunk]);
      const nl = head.indexOf('\n');
      if (nl < 0) return head.length > 256 ? stop() : undefined;
      if (head.subarray(0, nl).toString() !== token) return stop();
      child = spawn(server.command, server.args, { cwd: ROOT, env: { ...process.env, ...server.env }, stdio: ['pipe', 'pipe', 'ignore'] });
      children.add(child);
      child.on('close', () => { children.delete(child!); socket.destroy(); });
      child.on('error', stop);
      child.stdin!.on('error', () => undefined);
      child.stdout!.pipe(socket);
      const rest = head.subarray(nl + 1);
      if (rest.length) child.stdin!.write(rest);
    });
  });
  // Loopback is enough on Docker Desktop. On Linux the container reaches the host through the bridge address instead.
  await new Promise<void>((resolve, reject) => { listener.once('error', reject); listener.listen(0, process.env.CLAUDE_BRIDGE_BIND || '127.0.0.1', resolve); });
  const port = (listener.address() as net.AddressInfo).port;
  return {
    command: 'node', args: ['-e', CLIENT, hostName, String(port), token],
    close() { listener.close(); for (const c of children) c.kill('SIGTERM'); },
  };
}
