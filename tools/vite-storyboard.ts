import type { Plugin } from 'vite';
import { reply, sameOrigin, type Routes } from './http.ts';
import { animaticRoutes } from './storyboard-api/animatic.ts';
import { assetRoutes } from './storyboard-api/assets.ts';
import { boardRoutes } from './storyboard-api/boards.ts';
import { exploreRoutes } from './storyboard-api/explore.ts';
import { look2dRoutes } from './storyboard-api/look2d.ts';
import { motionRoutes } from './storyboard-api/motion.ts';
import { pageJobRoutes } from './storyboard-api/page-jobs.ts';
import { lookTestRoutes } from './storyboard-api/look-tests.ts';
import { lessonRoutes } from './storyboard-api/lesson.ts';
import { stageRoutes } from './storyboard-api/stage.ts';
import { revisionRoutes } from './storyboard-api/revisions.ts';
import { newBoardRoutes } from './storyboard-api/new-board.ts';
import { objectRoutes } from './storyboard-api/objects.ts';
import { projectRoutes } from './storyboard-api/project.ts';
import { publishingRoutes } from './storyboard-api/publishing.ts';
import { reviewRoutes } from './storyboard-api/review.ts';
import { shortsRoutes } from './storyboard-api/shorts.ts';
import { shotRoutes } from './storyboard-api/shots.ts';
import { stillsRoutes } from './storyboard-api/stills.ts';

// the project routes first: /api/storyboards/import-project would otherwise read as a board named so
const ROUTES: Routes[] = [pageJobRoutes, projectRoutes, lessonRoutes, stageRoutes, revisionRoutes, boardRoutes,newBoardRoutes, publishingRoutes, shortsRoutes, assetRoutes, objectRoutes, exploreRoutes, look2dRoutes, motionRoutes, stillsRoutes, reviewRoutes, animaticRoutes, shotRoutes, lookTestRoutes];

/**
 * Storyboards and everything made from them: the plan and its review, the sketch, 2D looks, stills, assets,
 * thumbnails, and the shots and look tests built in Blender. Each group of routes is a module of
 * tools/storyboard-api/, with the routes it answers written at its head.
 * Open pages hear `cs-motion:storyboard-changed` whenever a storyboard file changes (storyboardChanges in vite-api.ts).
 */
export function storyboardApi(): Plugin {
  return {
    name: 'cs-motion-storyboards',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const [url, query] = (req.url ?? '').split('?');
        if (!url.startsWith('/api/storyboards') && !url.startsWith('/api/page-jobs') && !url.startsWith('/api/shots/') && !url.startsWith('/api/looks/') && !url.startsWith('/api/animatics/')) return next();
        // A build runs a language model and writes files, and a storyboard is the brief it follows: only this
        // server's own pages may ask for either.
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          for (const routes of ROUTES) if (await routes(req, res, url, query)) return;
          reply(res, 404, { error: 'Not found' });
        } catch (e) {
          const err = e as NodeJS.ErrnoException & { status?: number };
          reply(res, err.status ?? (err.code === 'ENOENT' ? 404 : err instanceof SyntaxError ? 400 : 500), { error: err.code === 'ENOENT' ? 'No such storyboard.' : err.message });
        }
      });
    },
  };
}
