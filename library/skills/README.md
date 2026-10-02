# Project skills

Know-how the Blender agents can use on every run (look showcases and storyboard sequences, with any engine).
Each skill is a folder here with a `SKILL.md`:

```
library/skills/<name>/SKILL.md      # frontmatter, then the skill
library/skills/<name>/reference/…   # optional files the skill names (.md, .txt, .py, .json)
```

```markdown
---
name: motion-design
description: Timing, easing and choreography for UI and explainer motion. Use when keying entrances, staggers or camera moves.
---
# Motion design
…
```

A run's system prompt lists every skill by its description; the agent reads one with the `skill_read` tool
when the description fits what it is doing (each read shows in the run log and in `npm run profile`). Keep
descriptions specific about *when* to use the skill: that is all the agent sees until it reads it.

The agent CLIs' own skills (yours, in `~/.claude/skills` or `~/.agents/skills`) are kept out of runs, so a
run only knows what is here. To use one of yours, copy its folder in: `cp -r ~/.agents/skills/motion-design library/skills/`.
