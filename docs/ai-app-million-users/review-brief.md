# Review brief: a scene plan of "I Scaled an AI App From 1 to 1,000,000 Users"

You are one of four review specialists (Teacher, Art director, Staging, Motion) reviewing a STAGING PLAN for one scene
before any code is written. Your prompt names your role, the scene number NN and the plan's path.

1. Read the protocol, docs/plan-review.md, and follow it (picture first; every object named as the viewer takes it).
2. Read your role's guide: renders/ai-app/reviews/guides/<role>.txt (teacher, art, staging or motion). Judge only
   what it gives you, except an unnamed or idle object, which is everyone's comment.
3. Read the plan (its current version is the table at the top). Context worth reading:
   - the creator's style frames: docs/ai-app-million-users/style-queue.png and style-vector.png. The objects are
     abstract matte clay, never wood;
   - the board's scenes: scripts/ai-app-board.mjs (each scene is S('<id>', …); read the scenes before and after);
   - the desk map, with every piece's fixed place in desk terms (u to the frame's right, v toward the camera, mm):
     scripts/ai-app/desk.mjs. The camera orbit is [x, y, z, yaw, pitch, dist, lens], the lens a 20° vertical field
     of view, the frame 16:9;
   - frames of the scenes already built: renders/ai-app/open_desk/*.jpg (file name = seconds into the video);
   - progress and rules: docs/ai-app-million-users/progress.md.
4. Read docs/ai-app-million-users/style-rules.md (strict, 2026-11-19): every beat is held against it. A plan that
   breaks a rule there (text lying flat, sparse frames, pieces far apart, thick dashes, a word without its arrow, wood,
   the wrong font) gets a comment, whatever your role. The Art director lists each rule as pass or fail.
5. There are no frames of this scene yet: judge what they WOULD show.

Write your answer to renders/ai-app/reviews/NN/<role>.md:
- first the picture-first pass (short);
- then at most 3 comments, most important first. Each gives the beat and times, what the viewer gets wrong or what
  fails (with numbers where yours are numbers), and the concrete change to the plan;
- then one or two lines on what works.

If nothing is worth a comment, say so: don't invent one. Edit no other file. Reply with one line: how many comments,
and the title of the first.
