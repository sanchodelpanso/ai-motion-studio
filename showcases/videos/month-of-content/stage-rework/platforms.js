// The real platforms the pilot shows, drawn as they look so a viewer knows them at a glance: LinkedIn's feed post and
// its "Start a post" box, Chrome's tab strip and toolbar, a Google results page and a Google Doc.
// LinkedIn's icons, sizes and colours were measured on linkedin.com on 2026-12-17 (its 2026 feed: counts beside the
// action icons, the reaction stack at the right). Google's layout was measured on its results page the same day; its
// colours are the light theme's. Sizes here are the platforms' own times about 1.6, so words stay 18 px or more.

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// LinkedIn (viewBox 0 0 20 20 for the action bar, 16 for the header and pills, 24 for the composer's tools)
const LI20 = {
  like: 'M8.914 1a2.47 2.47 0 0 1 2.361 1.747c.57 1.86 1.063 3.075 1.897 3.979.818.886 2.044 1.552 4.258 2.1l.57.14v8.696h-1.677c-.942 0-1.53.27-2.188.593-.676.33-1.468.745-2.648.745H5.433a2.09 2.09 0 0 1-2.088-2.088v-.746a2.08 2.08 0 0 1-.893-1.707v-1.225a2.97 2.97 0 0 1-.891-2.12 2.98 2.98 0 0 1 2.979-2.98h2.357a21 21 0 0 1-.155-.89C6.577 6.15 6.44 4.656 6.56 3.098 6.657 1.833 7.753 1 8.914 1M3.061 11.114c0 .481.23.91.592 1.182l.3.225v1.938c0 .253.16.47.392.553l.5.176v1.724c0 .325.263.588.588.588h6.054c.792 0 1.298-.255 1.988-.593.707-.346 1.55-.745 2.848-.745h.177v-6.03c-2.034-.563-3.42-1.296-4.43-2.39-1.086-1.176-1.657-2.69-2.23-4.554a.97.97 0 0 0-.926-.688c-.486 0-.829.334-.858.713-.11 1.408.015 2.78.17 3.808a19 19 0 0 0 .302 1.56l.022.083.006.024.257.947H4.54a1.48 1.48 0 0 0-1.48 1.48z',
  comment: 'M1 9a7 7 0 0 1 7-7h3.7a7.3 7.3 0 0 1 3.047 13.935L8.25 18.92V16H8a7 7 0 0 1-7-7m1.5 0A5.5 5.5 0 0 0 8 14.5h1.75v2.08l4.371-2.009A5.8 5.8 0 0 0 11.7 3.5H8A5.5 5.5 0 0 0 2.5 9',
  repost: 'M17.5 12.55c0 .547.001 1.004-.03 1.375-.03.38-.098.736-.27 1.073a2.75 2.75 0 0 1-1.202 1.202c-.337.172-.693.24-1.073.27-.371.031-.828.03-1.375.03H7.815l1.632 1.63-1.06 1.061-3.448-3.444L8.387 12.3l1.06 1.06L7.81 15h5.74c.573 0 .958 0 1.254-.024.287-.024.424-.067.514-.113.236-.12.426-.31.546-.546.046-.09.09-.227.113-.514.024-.296.024-.68.024-1.253V7.917h1.5zm-2.523-8.296L11.53 7.7l-1.06-1.06L12.11 5H6.45c-.572 0-.957 0-1.253.024-.287.024-.424.067-.514.113a1.25 1.25 0 0 0-.546.546c-.046.09-.09.227-.113.514C4 6.493 4 6.877 4 7.45v4.633H2.5V7.45c0-.547-.001-1.004.03-1.375.03-.38.098-.736.27-1.073A2.75 2.75 0 0 1 4.002 3.8c.337-.172.693-.24 1.073-.27.371-.031.828-.03 1.375-.03h5.65l-1.63-1.63L11.53.81z',
  send: 'm12.164 19.384-4.217-7.831-7.83-4.216 18.07-6.023zM3.884 7.662l4.48 2.413L9.971 8.47l1.06 1.06-1.606 1.606 2.413 4.48 3.977-11.93-11.93 3.976z',
};
const LI16 = {
  globe: 'M8 1.501a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13m1.414 4.187a.25.25 0 0 0 .084-.218l-.28-2.32a5 5 0 1 1-5.28 1.936l.526 1.242q.016.04.046.071l.882.967a.25.25 0 0 0 .115.072l.71.207-.235.91c.031.166.121.32.258.44l.809.487-.22 2.456a.25.25 0 0 0 .295.268l.338-.064a.75.75 0 0 0 .46-.286l1.861-2.463a.72.72 0 0 0 .12-.828l-.608-1.19c-.148-.29-.478-.476-.842-.477l-1.587.11v-.816l.957-.814 1.363.363a.25.25 0 0 0 .228-.053',
  plus: 'M8.75 7.25h5.5v1.5h-5.5v5.5h-1.5v-5.5h-5.5v-1.5h5.5v-5.5h1.5z',
  dots: 'M11.401 8a1.4 1.4 0 1 1 2.8 0 1.4 1.4 0 0 1-2.8 0M6.6 8a1.4 1.4 0 1 1 2.802 0A1.4 1.4 0 0 1 6.6 8M1.8 8a1.4 1.4 0 1 1 2.802 0 1.4 1.4 0 0 1-2.801 0z',
  close: 'M13.53 3.53 9.06 8l4.47 4.47-1.061 1.06-4.47-4.47-4.47 4.47-1.06-1.06L6.939 8l-4.47-4.47 1.06-1.06L8 6.94l4.47-4.47z',
  eye: ['M8 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6m0 1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3', 'M8 2.5c2.52 0 4.313 1.123 5.494 2.314a9.5 9.5 0 0 1 1.912 2.807.96.96 0 0 1 0 .758 9.5 9.5 0 0 1-1.912 2.806C12.314 12.377 10.52 13.5 8 13.5s-4.313-1.123-5.493-2.315A9.5 9.5 0 0 1 .596 8.38a.96.96 0 0 1 0-.758l.2-.427a9.6 9.6 0 0 1 1.712-2.38C3.688 3.624 5.48 2.5 8 2.5M8 4c-2.026 0-3.455.889-4.427 1.87A8.1 8.1 0 0 0 2.073 8c.208.434.687 1.31 1.5 2.13.972.981 2.401 1.87 4.428 1.87 2.026 0 3.455-.889 4.428-1.87A8 8 0 0 0 13.926 8a8 8 0 0 0-1.498-2.13C11.455 4.89 10.026 4 8 4'],
  caret: 'M8 11 3.5 6.5h9z',
};
const LI24 = {
  ring: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m0 1.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17',
  smile: 'M17.57 14.488c-1.607 1.875-3.552 2.887-5.57 2.887s-3.962-1.012-5.57-2.887l1.14-.976c1.392 1.625 2.948 2.363 4.43 2.363s3.038-.738 4.43-2.363zM9 8c.69 0 1.25.784 1.25 1.75S9.69 11.5 9 11.5s-1.25-.784-1.25-1.75S8.31 8 9 8m6 0c.69 0 1.25.784 1.25 1.75S15.69 11.5 15 11.5s-1.25-.784-1.25-1.75S14.31 8 15 8',
  bold: 'M13 3a5 5 0 0 1 3.875 8.158A5.5 5.5 0 0 1 13.5 21H6V3zM9 18h4.5a2.5 2.5 0 0 0 0-5H9zm0-8h4a2 2 0 1 0 0-4H9z',
  image: ['M9.75 6.75a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5m0 1.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5', 'M18.496 4.004q.383.005.693.03c.421.034.81.108 1.173.293a3 3 0 0 1 1.31 1.31c.186.365.26.753.295 1.175.034.412.033.92.033 1.538v7.3c0 .618 0 1.126-.033 1.539-.035.421-.109.81-.294 1.173a3 3 0 0 1-1.31 1.31c-.365.186-.753.26-1.174.295-.413.034-.921.033-1.539.033H6.35c-.618 0-1.126 0-1.538-.033-.422-.035-.81-.109-1.174-.294a3 3 0 0 1-1.31-1.31c-.186-.365-.26-.753-.295-1.174C2 16.776 2 16.268 2 15.65v-7.3c0-.618 0-1.126.033-1.538.035-.422.109-.81.294-1.174a3 3 0 0 1 1.31-1.31c.365-.186.753-.26 1.175-.295C5.224 4 5.732 4 6.35 4h11.3zm-8.055 13.103-.472.343-2.957-2.464-3.257 2.849c.142.212.336.385.564.502.118.06.286.108.615.135.337.027.774.028 1.416.028h11.3c.642 0 1.079 0 1.416-.028.329-.027.497-.075.615-.135a1.5 1.5 0 0 0 .551-.485l-5.208-4.078zM6.35 5.5c-.642 0-1.079 0-1.416.028-.329.027-.497.075-.615.135a1.5 1.5 0 0 0-.656.656c-.06.118-.108.286-.135.615-.027.337-.028.774-.028 1.416v7.3l.002.414 3.004-2.629.482-.42.492.409 2.551 2.125 4.57-3.32.458-.333.446.348 4.992 3.91q.002-.229.003-.504v-7.3c0-.642 0-1.079-.028-1.416-.027-.329-.075-.497-.135-.615a1.5 1.5 0 0 0-.656-.656c-.118-.06-.286-.108-.615-.135a9 9 0 0 0-.593-.024L17.65 5.5z'],
  plus: 'M12.75 3v8.25H21v1.5h-8.25V21h-1.5v-8.25H3v-1.5h8.25V3z',
  hands: 'm12.75 11.69 2.78 2.78-1.06 1.06-3.22-3.22V6h1.5z',
};
export const LI_BLUE = '#0A66C2';

const svg = (vb, size, color, paths, rule = 'nonzero') => `<svg width="${size}" height="${size}" viewBox="0 0 ${vb} ${vb}" fill="${color}" fill-rule="${rule}">${[].concat(paths).map(d => `<path d="${d}"/>`).join('')}</svg>`;
export const li20 = (name, size, color = 'rgba(0,0,0,.75)') => svg(20, size, color, LI20[name]);
// the globe's ring is drawn even-odd, as LinkedIn's own svg is
export const li16 = (name, size, color = 'rgba(0,0,0,.75)') => svg(16, size, color, LI16[name], name === 'globe' ? 'evenodd' : 'nonzero');
export const li24 = (name, size, color = 'rgba(0,0,0,.75)') => svg(24, size, color, LI24[name]);
/** The clock on the composer's schedule button: LinkedIn's ring with its hands. */
const clock = size => svg(24, size, 'rgba(0,0,0,.75)', [LI24.ring, LI24.hands]);

/** LinkedIn's "in" mark. */
export const inLogo = size => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><rect width="24" height="24" rx="4" fill="${LI_BLUE}"/><path fill="#fff" d="M5.6 9.4h2.9V18.5H5.6zM7.05 4.9a1.65 1.65 0 1 1 0 3.3 1.65 1.65 0 0 1 0-3.3zM10.3 9.4h2.75v1.25h.04c.38-.72 1.32-1.48 2.72-1.48 2.9 0 3.44 1.9 3.44 4.38v4.95h-2.86v-4.39c0-1.05-.02-2.4-1.46-2.4-1.46 0-1.69 1.14-1.69 2.32v4.47H10.3z"/></svg>`;

/** Instagram's glyph on its gradient, as a square of `size`. */
export const IG_BG = 'radial-gradient(circle at 30% 107%, #FDF497 0%, #FDF497 5%, #FD5949 45%, #D6249F 60%, #285AEB 90%)';
export const igGlyph = size => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="#fff"/></svg>`;

/** LinkedIn's reaction stack: like, celebrate and love, as the feed shows them overlapping at the right. */
const RX = {
  like: `<circle cx="8" cy="8" r="8" fill="#378FE9"/><g transform="translate(3.2 3) scale(.48)"><path fill="#fff" d="${LI20.like}"/></g>`,
  celebrate: '<circle cx="8" cy="8" r="8" fill="#6DAE4F"/><path fill="#fff" d="M5.2 4.6c.5-.3 1.1-.1 1.4.4l2 3.4-.2-2.4c0-.6.4-1 .9-1.1.5 0 1 .4 1 .9l.4 4.4c.1 1.7-1.1 3.2-2.8 3.4-1.1.1-2.2-.4-2.8-1.3L3.6 8.3c-.3-.5-.1-1.1.4-1.4.5-.3 1.1-.1 1.4.4l.7 1.1-1.3-2.4c-.3-.5-.1-1.1.4-1.4z"/><path stroke="#fff" stroke-width="1" stroke-linecap="round" d="M11.6 3.4l.5-1M12.9 4.9l1-.4M10.2 2.8l-.1-1.1"/>',
  love: '<circle cx="8" cy="8" r="8" fill="#DF704D"/><path fill="#fff" d="M8 12.6S3.6 9.9 3.6 6.9A2.25 2.25 0 0 1 8 6a2.25 2.25 0 0 1 4.4.9c0 3-4.4 5.7-4.4 5.7z"/>',
};
export const reactions = (kinds, size) => `<span class="li-rx">${kinds.map(k => `<svg class="rx-${k}" width="${size}" height="${size}" viewBox="0 0 16 16">${RX[k]}</svg>`).join('')}</span>`;

/**
 * A LinkedIn feed post: the page's logo, its name, the time and globe, Follow and the menu; the text (HTML, so the
 * caller can mark words in it); a full-width picture; the action bar with counts and the reaction stack.
 */
export function liPost({ logo, name, time = '2h', body, image, likes = '0', rx = ['like'] }) {
  return `<div class="li-head"><span class="li-logo">${logo}</span>
      <div class="li-who"><b>${esc(name)}</b><span>${esc(time)} • ${li16('globe', 19, 'rgba(0,0,0,.6)')}</span></div>
      <span class="li-follow">${li16('plus', 22, LI_BLUE)}Follow</span><span class="li-dots">${li16('dots', 26)}</span></div>
    <div class="body">${body}</div>
    <div class="img">${image}</div>
    <div class="li-bar"><span class="li-act">${li20('like', 32)}<b class="n-like">${esc(likes)}</b></span><span class="li-act">${li20('comment', 32)}<b class="n-cm"></b></span><span class="li-act">${li20('repost', 32)}<b class="n-rp"></b></span><span class="li-act">${li20('send', 32)}</span>${reactions(rx, 28)}</div>`;
}

/** LinkedIn's "Start a post" box, as a company page posting to anyone. */
export function liComposer({ logo, name, placeholder }) {
  return `<span class="li-logo">${logo}</span>
    <div class="cm-who"><b>${esc(name)}${li16('caret', 22, 'rgba(0,0,0,.9)')}</b>
      <span class="cm-pill">${li16('eye', 20, 'rgba(0,0,0,.9)')}Post to Anyone${li16('caret', 20, 'rgba(0,0,0,.9)')}</span></div>
    <span class="abs" style="right:22px;top:20px">${li16('close', 30)}</span>
    <div class="txt"><span class="pt"></span><i class="caret"></i><span class="ph">${esc(placeholder)}</span></div>
    <div class="cm-tools">${svg(24, 32, 'rgba(0,0,0,.75)', [LI24.ring, LI24.smile])}${li24('bold', 32)}${li24('image', 32)}${li24('plus', 32)}</div>
    <div class="cm-rule"></div>
    <span class="cm-clock">${clock(28)}</span><span class="post-btn">Post</span>`;
}

// Chrome and Google ---------------------------------------------------------------------------------------------

/** Google's "G". */
export const gLogo = size => `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
/** Google Docs' blue page. */
export const docsLogo = (w, h = w * 4 / 3) => `<svg width="${w}" height="${h}" viewBox="0 0 30 40"><path fill="#4285F4" d="M3 0h17l10 10v27a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z"/><path fill="#A1C2FA" d="M20 0l10 10H23a3 3 0 0 1-3-3z"/><path fill="#fff" d="M7 19h16v2.2H7zM7 24h16v2.2H7zM7 29h11v2.2H7z"/></svg>`;
const redditLogo = s => `<svg width="${s}" height="${s}" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="#FF4500"/><ellipse cx="10" cy="11.6" rx="5.6" ry="3.8" fill="#fff"/><circle cx="7.8" cy="11.2" r=".9" fill="#FF4500"/><circle cx="12.2" cy="11.2" r=".9" fill="#FF4500"/><circle cx="14.6" cy="5.4" r="1.2" fill="#fff"/><path d="M10 7.8l.9-3.3 3.6.9" stroke="#fff" stroke-width=".9" fill="none"/></svg>`;
const mediumLogo = s => `<svg width="${s}" height="${s}" viewBox="0 0 20 20"><rect width="20" height="20" rx="4" fill="#111"/><ellipse cx="7" cy="10" rx="3.6" ry="3.8" fill="#fff"/><ellipse cx="12.6" cy="10" rx="1.7" ry="3.6" fill="#fff"/><ellipse cx="15.6" cy="10" rx=".7" ry="3.3" fill="#fff"/></svg>`;

// Material icons (Apache 2.0) for Chrome's toolbar
const MI = {
  back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  fwd: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
  reload: 'M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
  tune: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  mic: 'M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
};
export const mi = (name, size, color = '#5F6368') => svg(24, size, color, MI[name]);

/** What a tab is, from its title: a Google search, a LinkedIn feed, or a Google Doc. */
export const tabKind = title => /\(draft\)/.test(title) ? 'doc' : /feed$/.test(title) ? 'li' : 'search';
export const tabFav = (kind, size) => kind === 'doc' ? docsLogo(size * 0.75, size) : kind === 'li' ? inLogo(size) : gLogo(size);
export const tabTitle = (title, kind) => kind === 'doc' ? `${title.replace(/\s*\(draft\)/, '')} (draft) - Google Docs` : kind === 'li' ? 'Feed | LinkedIn' : `${title} - Google Search`;
export const tabUrl = (title, kind) => kind === 'doc' ? ['docs.google.com', '/document/d/1Fh…/edit'] : kind === 'li' ? ['linkedin.com', '/feed/'] : ['google.com', `/search?q=${title.replace(/ /g, '+')}`];

const cap = s => s[0].toUpperCase() + s.slice(1);
/** A Google results page for `q`, as a 680 px window shows it. */
export function serpPage(q) {
  const word = (s, c) => `<span style="color:${c}">${s}</span>`;
  const results = [
    { fav: inLogo(18), site: 'LinkedIn', cite: 'https://www.linkedin.com › pulse', title: `${cap(q)}: what actually works`, snip: `Jan 2027 — We tested ${q} on 40 company pages. Here is what moved reach, and what quietly didn't.` },
    { fav: redditLogo(18), site: 'Reddit · r/marketing', cite: '30+ comments · 1 month ago', title: `Is "${q}" still worth it? : r/marketing`, snip: 'Honestly it depends on your niche. What worked for us was posting less often, but showing real work…' },
    { fav: mediumLogo(18), site: 'Medium', cite: 'https://medium.com › @growthnotes', title: `The ${q} playbook (with templates)`, snip: `A step-by-step guide to ${q}, with 25 examples from founders and small studios.` },
  ];
  return `<div class="g-logo">${word('G', '#4285F4')}${word('o', '#EA4335')}${word('o', '#FBBC05')}${word('g', '#4285F4')}${word('l', '#34A853')}${word('e', '#EA4335')}</div>
    <div class="g-box"><span class="q">${esc(q)}</span>${mi('close', 24, '#70757A')}<i class="g-sep"></i>${mi('mic', 24, '#4285F4')}</div>
    <div class="g-tabs"><span class="on">All</span><span>Images</span><span>Videos</span><span>News</span><span>Forums</span></div>
    <div class="g-rule"></div>
    ${results.map((r, i) => `<div class="g-res" style="top:${132 + i * 150}px"><span class="g-fav">${r.fav}</span><span class="g-site">${esc(r.site)}</span><span class="g-cite">${esc(r.cite)}</span>
      <div class="g-title">${esc(r.title)}</div><div class="g-snip">${esc(r.snip)}</div></div>`).join('')}`;
}

/** A Google Doc with one unfinished line. */
export function docsPage(title, line) {
  return `<div class="d-top">${docsLogo(28)}<span class="d-title">${esc(title)}</span><span class="d-menu">File&ensp;Edit&ensp;View&ensp;Insert&ensp;Format</span><span class="d-share">Share</span></div>
    <div class="d-bar">${Array.from({ length: 9 }, (_, i) => `<i style="left:${18 + i * 40 + (i > 4 ? 22 : 0)}px"></i>`).join('')}</div>
    <div class="d-sheet"><div class="d-h">${esc(title)}</div><div class="d-p">${esc(line)}<i class="caret d-caret"></i></div></div>`;
}

/** The LinkedIn feed: someone else's post, at a glance. */
export function liFeedPage() {
  return `<div class="lf-card"><div class="li-head"><span class="li-logo" style="background:#3B4A5A">N</span>
      <div class="li-who"><b>Northfold Design</b><span>1d • ${li16('globe', 19, 'rgba(0,0,0,.6)')}</span></div><span class="li-dots">${li16('dots', 26)}</span></div>
    <div class="lf-lines"><i style="width:92%"></i><i style="width:78%"></i></div>
    <div class="lf-img"></div>
    <div class="li-bar"><span class="li-act">${li20('like', 32)}<b>214</b></span><span class="li-act">${li20('comment', 32)}<b>31</b></span><span class="li-act">${li20('repost', 32)}<b>12</b></span><span class="li-act">${li20('send', 32)}</span>${reactions(['like', 'celebrate', 'love'], 28)}</div></div>`;
}
