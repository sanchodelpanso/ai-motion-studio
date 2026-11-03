# Approaches

How a video is shown (docs/motion-graph-plan.md, MG-20): the medium, what a scene stages and how densely, how it
is composed and paced, what it never does, and the fidelity its components are drawn to. One per storyboard, picked
on New storyboard beside the look and changeable until the first take is written.

```
library/approaches/<id>/SKILL.md   # frontmatter: name, description, medium (2d | mixed | 3d); then the approach
```

Three read the whole text, each for its own part: the planner (what to stage in each scene's draft, and the arc),
the sequence agent (beside the look's recipe: composition, camera, pacing) and the component agent (fidelity). An
approach says how a kind of video is shown, never what a particular video says.

Three ship with the app: **paper-2d**, **mixed** and **full-3d**. The creator makes their own from a description and
reference videos (New storyboard → New approach, or `POST /api/approaches/draft`): a model writes the draft, the
creator edits it and saves it here. A channel's style is learned as moves, never as its words: an approach never
quotes a channel's lines or names it in what the agents read.
