export * from './types.ts';
export * from './registry.ts';
export { clamp, mixHex, round, HEX as HEX_COLOR } from './math.ts';
export { CAMERA_ID, compile, outline, resolveAt, sample, sampleBase, stageOf, stepDuration, targetsOf, type Compiled, type ResolvedStep } from './timeline.ts';
export { ID_PATTERN, checkPropValue, formatIssues, validateScene, type Issue, type Validation } from './validate.ts';
export { sceneJsonSchema, sceneReference } from './docs.ts';
