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

/** Where a followed reference goes on the open storyboard: a scene, a moment of the video, a comment's moment, or an asset's card. */
export interface ChatGoto { board: string; scene?: string; time?: number; asset?: string; note?: number }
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

/** Open a chat of this page's in the drawer (a review loop just started): the drawer opens, and shows it once it is there. */
const CHAT_OPEN = 'cs-motion:chat-open';
let openWaiting: string | null = null;
export function openChat(id: string) {
  openWaiting = id;
  window.dispatchEvent(new Event(CHAT_OPEN));
}
/** Hear that a chat is to be opened (to open the drawer); the chat is taken by onOpenChat. */
export function onOpenChatAsked(heard: () => void): () => void {
  window.addEventListener(CHAT_OPEN, heard);
  return () => window.removeEventListener(CHAT_OPEN, heard);
}
/** Take the chat to open: the one waiting now, and those after. */
export function onOpenChat(take: (id: string) => void): () => void {
  const drain = () => { const id = openWaiting; openWaiting = null; if (id) take(id); };
  drain();
  window.addEventListener(CHAT_OPEN, drain);
  return () => window.removeEventListener(CHAT_OPEN, drain);
}

/** Open an asset's details on the Assets tab (a followed chat reference), once the tab has drawn its grid. */
const ASSET_OPEN = 'cs-motion:asset-open';
export const openAsset = (asset: string) => window.dispatchEvent(new CustomEvent<string>(ASSET_OPEN, { detail: asset }));
export function onOpenAsset(handle: (asset: string) => void): () => void {
  const l = (e: Event) => handle((e as CustomEvent<string>).detail);
  window.addEventListener(ASSET_OPEN, l);
  return () => window.removeEventListener(ASSET_OPEN, l);
}
