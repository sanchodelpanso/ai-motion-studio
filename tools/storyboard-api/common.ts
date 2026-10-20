// What the storyboard API's routes share: the engines a run may be asked for, and the pictures pages send.
import type { ShotEngine } from '../../src/storyboard/api.ts';

export const ENGINES: ShotEngine[] = ['ollama', 'claude', 'codex', 'gemini'];
export const PICTURE = /^data:image\/(png|jpeg);base64,/;
export const picture = (dataUrl: string) => Buffer.from(dataUrl.replace(PICTURE, ''), 'base64');
