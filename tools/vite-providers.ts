import type { Plugin } from 'vite';
import { KEY_IDS, keyStatus, saveApiKey } from './api-keys.ts';
import { cancelAuthSession, getAuthSession, sendAuthSessionInput, startAuthSession, type ProviderId } from './auth-session.ts';
import { PROVIDER_IDS, openLogin, providerStatuses } from './providers.ts';
import { probeLimits } from './claude-cli.ts';
import { readMeters } from './claude-meters.ts';
import { readBody, reply, sameOrigin } from './http.ts';
import { localModelsOn, setLocalModels } from './local-models.ts';
import { forgetElevenVoices } from './voice-eleven.ts';

const IDS = PROVIDER_IDS;
// The meters come free with every Claude call; with none for this long, one tiny call reads them (no more often).
const STALE_MS = 10 * 60_000;
let probed = 0;

/**
 * /api/providers/status and /api/providers/login: the picker's sign-in and allowance state for each CLI; /api/providers/keys: API keys set in Settings;
 * /api/providers/meters: Claude's plan meters as calls read them, the last eight days (src/agents/meters.ts);
 * /api/providers/local: whether local models (Ollama, MLX) are on, and turning them on or off.
 */
export function providersApi(): Plugin {
  return {
    name: 'cs-motion-providers',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [pathname, rawQuery = ''] = (req.url ?? '').split('?');
        if (!pathname.startsWith('/api/providers/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });

        const params = new URLSearchParams(rawQuery);

        if (pathname === '/api/providers/status' && req.method === 'GET') {
          return reply(res, 200, await providerStatuses(rawQuery.includes('fresh=1')));
        }

        if (pathname === '/api/providers/meters' && req.method === 'GET') {
          const readings = readMeters(), now = Date.now();
          if (now - (readings.at(-1)?.at ?? 0) > STALE_MS && now - probed > STALE_MS) { probed = now; void probeLimits().catch(() => null); }
          return reply(res, 200, { readings });
        }

        // API keys: the page sends a key in and learns only whether one is set, never the key itself.
        if (pathname === '/api/providers/keys' && req.method === 'GET') {
          return reply(res, 200, KEY_IDS.map(keyStatus));
        }

        if (pathname === '/api/providers/keys' && req.method === 'POST') {
          let body: { id?: unknown; key?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = KEY_IDS.find(i => i === body.id);
          if (!id || typeof body.key !== 'string') return reply(res, 400, { error: `Send a key string for one of ${KEY_IDS.join(', ')}.` });
          let status;
          try { status = saveApiKey(id, body.key); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          if (id === 'elevenlabs') forgetElevenVoices();
          return reply(res, 200, status);
        }

        // Local models: off until turned on, and nothing of them runs while off (tools/local-models.ts).
        if (pathname === '/api/providers/local' && req.method === 'GET') return reply(res, 200, { on: localModelsOn() });

        if (pathname === '/api/providers/local' && req.method === 'POST') {
          let body: { on?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          if (typeof body.on !== 'boolean') return reply(res, 400, { error: 'Send { on: true } or { on: false }.' });
          const said = await setLocalModels(body.on);
          console.log(`Local models ${body.on ? 'on' : 'off'}: ${said}`);
          return reply(res, 200, { on: body.on, said });
        }

        if (pathname === '/api/providers/login' && req.method === 'POST') {
          let body: { id?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = IDS.find(i => i === body.id);
          if (!id) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          return reply(res, 200, await openLogin(id));
        }

        if (pathname === '/api/providers/auth/start' && req.method === 'POST') {
          let body: { id?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = IDS.find(i => i === body.id) as ProviderId | undefined;
          if (!id) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          return reply(res, 200, startAuthSession(id));
        }

        if (pathname === '/api/providers/auth/input' && req.method === 'POST') {
          let body: { id?: unknown; input?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = IDS.find(i => i === body.id) as ProviderId | undefined;
          if (!id || typeof body.input !== 'string') return reply(res, 400, { error: 'Invalid id or input string' });
          try {
            return reply(res, 200, sendAuthSessionInput(id, body.input));
          } catch (e) {
            return reply(res, 400, { error: (e as Error).message });
          }
        }

        if (pathname === '/api/providers/auth/cancel' && req.method === 'POST') {
          let body: { id?: unknown };
          try { body = JSON.parse(await readBody(req)); } catch (e) { return reply(res, 400, { error: (e as Error).message }); }
          const id = IDS.find(i => i === body.id) as ProviderId | undefined;
          if (!id) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          return reply(res, 200, cancelAuthSession(id));
        }

        if (pathname === '/api/providers/auth/poll' && req.method === 'GET') {
          const id = params.get('id') as ProviderId | null;
          if (!id || !IDS.includes(id)) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          const session = getAuthSession(id);
          if (!session) return reply(res, 404, { error: 'No active session' });
          return reply(res, 200, session.getState());
        }

        if (pathname === '/api/providers/auth/stream' && req.method === 'GET') {
          const id = params.get('id') as ProviderId | null;
          if (!id || !IDS.includes(id)) return reply(res, 400, { error: `Choose one of ${IDS.join(', ')}.` });
          const session = getAuthSession(id);
          if (!session) return reply(res, 404, { error: 'No active session' });

          res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
          });

          const unsubscribe = session.subscribe({
            onUpdate(state) {
              res.write(`data: ${JSON.stringify(state)}\n\n`);
            },
            onChunk(chunk) {
              res.write(`event: chunk\ndata: ${JSON.stringify({ chunk })}\n\n`);
            },
          });

          req.on('close', () => { unsubscribe(); });
          return;
        }

        return reply(res, 404, { error: 'Not found' });
      });
    },
  };
}
