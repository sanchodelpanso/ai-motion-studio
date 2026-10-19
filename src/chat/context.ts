// What the page tells the chat about where the creator is (the storyboard, the selected scene, the playhead, the
// tab), read as a message is sent; and where the chat asks the page to go when a reference in it is followed.
import type { PageContext } from './types.ts';

let source: (() => PageContext) | null = null;
const listeners = new Set<() => void>();

/** The page says how to read where the creator is; the returned function stops it (a page closing a board). */
export function providePageContext(read: () => PageContext): () => void {
  source = read;
  listeners.forEach(l => l());
  return () => { if (source === read) { source = null; listeners.forEach(l => l()); } };
}
export const pageContext = (): PageContext | undefined => { try { return source?.(); } catch { return undefined; } };
export const onPageContext = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Where a followed reference goes on the open storyboard: a scene, a moment of the video, or an asset's card. */
export interface ChatGoto { board: string; scene?: string; time?: number; asset?: string }
const GOTO = 'cs-motion:chat-goto';
export const chatGoto = (g: ChatGoto) => window.dispatchEvent(new CustomEvent<ChatGoto>(GOTO, { detail: g }));
export function onChatGoto(handle: (g: ChatGoto) => void): () => void {
  const l = (e: Event) => handle((e as CustomEvent<ChatGoto>).detail);
  window.addEventListener(GOTO, l);
  return () => window.removeEventListener(GOTO, l);
}

/**
 * Text for the chat's field from elsewhere on the page (an asset's "Ask in chat"): the drawer opens, and the field
 * takes it when it is there, even if it is mounted only after.
 */
const INSERT = 'cs-motion:chat-insert';
let pending: string[] = [];
export function chatInsert(text: string) {
  pending.push(text);
  window.dispatchEvent(new Event(INSERT));
}
/** Hear that something is to go into the chat (to open the drawer); it is taken by onChatInsert. */
export function onChatInsertAsked(heard: () => void): () => void {
  window.addEventListener(INSERT, heard);
  return () => window.removeEventListener(INSERT, heard);
}
/** Take what is to go into the field: what waits now, and what comes after. */
export function onChatInsert(take: (text: string) => void): () => void {
  const drain = () => { const waiting = pending; pending = []; waiting.forEach(take); };
  drain();
  window.addEventListener(INSERT, drain);
  return () => window.removeEventListener(INSERT, drain);
}

/** Open an asset's details on the Assets tab (a followed chat reference), once the tab has drawn its grid. */
const ASSET_OPEN = 'cs-motion:asset-open';
export const openAsset = (asset: string) => window.dispatchEvent(new CustomEvent<string>(ASSET_OPEN, { detail: asset }));
export function onOpenAsset(handle: (asset: string) => void): () => void {
  const l = (e: Event) => handle((e as CustomEvent<string>).detail);
  window.addEventListener(ASSET_OPEN, l);
  return () => window.removeEventListener(ASSET_OPEN, l);
}

/**
 * A picture for the chat's message from elsewhere on the page (a stretch of the player selected), with text to put
 * in the field: the drawer opens as for text, and the composer takes it when it is there.
 */
export interface ChatPicture { data: string; name?: string; text?: string }
let pictures: ChatPicture[] = [];
export function chatInsertPicture(p: ChatPicture) {
  pictures.push(p);
  window.dispatchEvent(new Event(INSERT));
}
/** Take the pictures to go into the message: what waits now, and what comes after. */
export function onChatPicture(take: (p: ChatPicture) => void): () => void {
  const drain = () => { const waiting = pictures; pictures = []; waiting.forEach(take); };
  drain();
  window.addEventListener(INSERT, drain);
  return () => window.removeEventListener(INSERT, drain);
}
