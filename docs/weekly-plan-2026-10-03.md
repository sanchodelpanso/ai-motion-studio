**Working plan — explanation authoring and production**

Updated 4 October 2026. This replaces the earlier weekly comparison proposal. The prototype established feasibility; the roadmap defines the new product. The renderer and art directions are reusable foundations. Keeping the old authoring workflow or comparing against its prompt is not a requirement.

The creator flow is **brief → one explanation plan → plain sketch → edit and review → accept → look → 2D or Blender production**. [Session 0](session-0-implementation-plan.md) defines the current authoring scope; [ROADMAP](../ROADMAP.md) defines its subsequent evolution. There are no engineering time estimates or automated test tasks during MVP.

**Session 0 — implemented authoring loop**

- Reusable audience profiles and per-video briefs, including known material, misconceptions, facts and omissions. Keep the check question out of generation.
- Eight active evidence cards and a planning procedure under `library/learning/`; no global Blender skill changes.
- One plan in the storyboard format, automatically sketched as validated objects and timed steps compiled to Canvas.
- Scene editing, previewed rewrites, findings, acceptance and correction history.
- Guidance snapshots identified by hash, including the actual guidance of each rewrite. Rewrites use current guidance and explicitly say so.
- Hand-fixed mock JSON retains before/after history; a changed sketch needs review again.

**Review-integrity work implemented**

Bind rewrite proposals to their board, scene and revision. Reject stale proposals and stale mock saves. Record imported changes to scene order, camera/focus and board-level explanation content; imported files cannot overwrite local acceptance or the original brief. New factual blockers or missing misconception findings clear acceptance. Preserve evidence of human corrections through subsequent sketch generation.

See [the verification record](session-0-verification-2026-10-04.md) for what has actually been exercised and remaining limits.

**Next production work — preserve the accepted explanation in a look**

Canvas prompts now treat the accepted words, counts, events and holds as constraints. The look supplies appearance and permitted staging; it must not add default choreography, uppercase labels, a payoff or an animated background over a hold. Keep optional renderer effects available without requiring them in every scene.

Manually review a complete accepted explanation in a selected look: exact labels and values, visibility of required objects, event timing and stationary holds. Use a separate verification board so the creator's original material stays intact. Blender's prompts need the same audit when that path is taken. Voice alignment and a finished export follow a faithful visual handoff.

**Later roadmap work**

Add explicit conceptual purposes, explanation patterns, stable semantic entities and narration links when a downstream consumer uses them. Keep explanation intent, visual staging and rendering distinct; the mock's Canvas coordinates are not the universal MotionPlan. Extend correction records into curated evaluation cases when repeated work shows what to measure. Future comparisons may compare variants within the new system; no prototype baseline is required.

No A/B page, compatibility project, exhaustive manual beat annotations, native Three.js migration or automated test suite is part of this work.

**Update after the full architecture video**

The 27-scene, 8:43 export and persisted revision/acceptance records close S0's functional workflow verification. The next priority is the creator's four quality findings, not another prototype comparison. Review [Session 1 — explanation continuity, visual direction and pacing](session-1-quality-direction-plan.md) before implementation. Loudness and an ending fade remain separate export follow-ups.
