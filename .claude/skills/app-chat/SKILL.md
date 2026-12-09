---
name: app-chat
description: How the studio's in-app chat works and the creator's rules for it (AI Motion Studio). Load before changing the chat (tools/chat/, mcp/chat-server.ts, tools/vite-chat.ts, tools/cli-agent.ts), its guide/prompt, its tools, or anything it calls (motion/look/stills routes), and when reviewing a chat's history for cost or quality.
---

# AI Motion Studio: the in-app chat

The chat is the creator's main way of working. They want it as capable as Claude Code is on this repo, and
spending tokens only on work that stays. Full description: `docs/chat-plan.md`.

## Where things are

| What | File |
|---|---|
| A turn (system prompt, engine run, effects into the chat) | `tools/chat/turn.ts` |
| Several comments: a planning answer (`fix_plan`), then one answer per step, started as each ends | `tools/chat/plan.ts` |
| The guide the chat is given | `tools/chat/prompt.ts` (`GUIDE`, `motionGuide`, `AUTO_GUIDE`, `workspaceGuide`) |
| Its tools (MCP server, one per turn) | `mcp/chat-server.ts` |
| The storyboard as files, versions | `tools/chat/workspace.ts` |
| A board kept as files: the chat in its folder, `.studio/`, turn versions | `tools/chat/project.ts`; `bin/studio.mjs` (its shell command) |
| Its short prompt and the guide by topic (`.studio/guide/`), its tool set | `PROJECT_CORE`, `projectSystemFor`, `guideTopics` in `tools/chat/prompt.ts`; `projectTools` in `tools/chat/turn.ts` |
| Continuity: a take opening on another's last frame (`carry`), copies and what changed since, jumps at cuts | `tools/motion/project-files.ts` (carry), `tools/motion/lineage.ts`, `tools/motion/continuity.ts`; `studio deps`; the after-edit hook in `tools/cli-agent.ts` (and `.claude/settings.json` for Claude Code) |
| Generated props (paper, maps, blueprints, generic photos/objects; never real people, logos or products): chat tool `generate_image`, which picks its own candidate | `tools/imagegen.ts` (mflux Qwen-Image 2.1 Turbo), `tools/imagegen/cutout.py` (key + Vision mask), `POST …/assets/generate` in `tools/asset-job.ts`; pilot board `archive-dossier-lab` (`scripts/dossier-lab.mjs`) |
| The creator's comment with a picture: held up to it before it closes (frame area beside the picture, a check that can see; off stays open), Accept / Check against picture on its card, a repeated comment linked to the one it repeats | `tools/note-proof.ts` (`proveNote`, `closeNote`; `POST …/notes/<id>/proof\|close`), `answer_note` in `mcp/chat-server.ts`, `repeatsOf` / `awaitsCreator` in `src/storyboard/types.ts` |
| Chat routes, run-following and waking | `tools/vite-chat.ts` (`followRun`, `watch`) |
| Claude CLI flags (tools, permissions, cwd) | `tools/cli-agent.ts` (`runClaudeAgent`, `workspace` option) |
| A chat's history | `renders/chats/<board>/<chat>.json`, `<chat>/turns.log` (time, $ per turn), `<chat>/effects-*.jsonl` |
| Every model call with cost | `renders/claude-usage.jsonl`; background jobs in `renders/job-history.json` |

## The creator's rules (keep them when you change the chat)

1. **Files, then commit.** On a board kept as files the chat edits the board's own folder live (shell sandboxed to it)
   and every answer ends as a version by itself (`tools/chat/project.ts`); older boards: a chat on Claude works in `renders/workspaces/<board>/files/` with its own
   Read/Edit/Write/Grep/Glob (writes allowed there only), then calls `commit`. Code and plans are changed in files,
   not by sending whole code through tool calls. Every commit is a version (`versions` reverts).
2. **No drawing agents.** The chat never starts a run that draws with agents of its own (`motion/write`,
   `components`, `component`, `produce`, `look2d` runs, library look runs). `agentRun` in `mcp/chat-server.ts`
   refuses them. The chat builds the look, the parts and the graph itself, with the stills' code in hand. Runs stay
   startable by the creator from the app. Don't add a guide step or a tool that hands drawing to an agent.
3. **The video owns its look, as code.** `look/style.js` commits into the board's own look (`Look2D` id `video`,
   `POST …/motion/look/own`). A library look is a starting point only, never changed from a video. What the video
   draws more than once goes into the look or a board part once, so later scenes reuse it.
4. **Stills first, in code.** A scene starts as a still drawn in canvas code (`set_stills`). That code is the parts'
   code already: port it, never have it rewritten from words.
5. **Never write the same thing twice.** Edits over whole rewrites. A check that can fail on cheap input (a length,
   a missing look) must not make the model write its whole code first. Trim over-long text instead of refusing it.
6. **Ask only real choices.** In auto mode the chat takes the obvious next step itself. Choices go through the `ask`
   tool, and their premise is checked first.
7. **Effort is the creator's call.** Never lower a run's effort or model to save money: cut what is sent instead.

## Adding to the workspace

A new kind of file needs: a path in `storeFiles` (what the app has) and `kindOf` (what a path is) in
`tools/chat/workspace.ts`, a case in `applyFile` in `mcp/chat-server.ts` that goes through the route the old tool
used (so it is checked, and recorded with `change(...)` so Take back works), its place in `KIND_ORDER`, and a line in
the workspace README (`guide`) and in `workspaceGuide`. Read-only helper files go in `own()` so they are never
committed.

## Testing a change

- `npx tsc --noEmit -p .` and `node --import tsx --test tests/chat.test.ts src/mg/mg.test.ts src/mg/edit.test.ts`.
- The tool server alone: an MCP client on `mcp/chat-server.ts` with `CS_MOTION_CHAT=<board>//` (an empty chat
  writes no effects), against the running API (:5845).
- Never test on the creator's boards: copy one to a throwaway id (storyboard, motion JSON and code folder, stills),
  test, delete it. A real turn: `POST /api/chat/<board>/send` with a cheap engine, then delete the chat
  (`POST /api/chat/<board>/<chat>/delete`).
- Saving any `tools/` or `mcp/` file restarts the API and kills running jobs: check nothing is running first.
