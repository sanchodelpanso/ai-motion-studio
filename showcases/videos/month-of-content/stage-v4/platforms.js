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

// Facebook, Gmail, Google Sheets, ChatGPT and Buffer --------------------------------------------------------------
// Buffer's logo and Publish calendar were measured on buffer.com's signed-out demo on 2026-12-17: Inter, cells ruled
// #DEDCD9, a post card with its channel chip, the time and a line of text, tags as short colour bars, green #337047
// for what is on, the logo in #213130. ChatGPT's mark is the one chatgpt.com serves (its sidebar's "ds-blossom").
// Gmail is its Material 3 web look (#F6F8FC ground, #C2E7FF Compose, #D3E3FD on the open folder), from Google's own
// published design; we did not open anyone's mailbox. Sizes are the apps' own times about 1.3, so words stay 18 px+.

export const FB_BLUE = '#0866FF';
export const fbLogo = size => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="${FB_BLUE}"/><path fill="#fff" d="M16.67 15.47 17.2 12h-3.33V9.75c0-.95.47-1.87 1.96-1.87h1.51V4.92s-1.37-.23-2.69-.23c-2.74 0-4.53 1.66-4.53 4.67V12H7.08v3.47h3.04v8.44c1.23.15 2.5.15 3.75-.02v-8.42z"/></svg>`;
const LI_GLYPH = 'M5.6 9.4h2.9V18.5H5.6zM7.05 4.9a1.65 1.65 0 1 1 0 3.3 1.65 1.65 0 0 1 0-3.3zM10.3 9.4h2.75v1.25h.04c.38-.72 1.32-1.48 2.72-1.48 2.9 0 3.44 1.9 3.44 4.38v4.95h-2.86v-4.39c0-1.05-.02-2.4-1.46-2.4-1.46 0-1.69 1.14-1.69 2.32v4.47H10.3z';
const FB_GLYPH = 'M15.4 6.3h-1.6c-1.05 0-1.35.65-1.35 1.35v1.75h2.85l-.45 2.95h-2.4V20.5H9.45v-8.15H7.1V9.4h2.35V7.3c0-2.45 1.45-3.8 3.7-3.8 1.07 0 2.05.08 2.25.1z';
/** A network's chip as Buffer shows it on a post: a rounded square in the network's colour with its white glyph. */
export const chanChip = (kind, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><rect width="24" height="24" rx="6" fill="${kind === 'li' ? LI_BLUE : FB_BLUE}"/><path fill="#fff" d="${kind === 'li' ? LI_GLYPH : FB_GLYPH}"/></svg>`;

export const gmailLogo = w => `<svg width="${w}" height="${(w * 0.75).toFixed(1)}" viewBox="52 42 88 66"><path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6"/><path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15"/><path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2"/><path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92"/><path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2"/></svg>`;
export const sheetsLogo = (w, h = w * 4 / 3) => `<svg width="${w}" height="${h.toFixed(1)}" viewBox="0 0 30 40"><path fill="#0F9D58" d="M3 0h17l10 10v27a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z"/><path fill="#87CEAC" d="M20 0l10 10H23a3 3 0 0 1-3-3z"/><path fill="#fff" fill-rule="evenodd" d="M7 18h16v14H7zm2 2v3h5v-3zm7 0v3h5v-3zm-7 5v5h5v-5zm7 0v5h5v-5z"/></svg>`;
const GPT = 'M9.2 8.775v-2.275c0-0.175 0.075-0.325 0.25-0.425l4.525-2.625c0.625-0.35 1.375-0.5 2.125-0.5 2.85 0 4.675 2.2 4.675 4.55 0 0.175 0 0.35-0.025 0.55l-4.725-2.75c-0.275-0.175-0.575-0.175-0.85 0l-5.975 3.475zM19.825 17.575v-5.4c0-0.35-0.15-0.575-0.45-0.75l-5.95-3.475 1.95-1.1c0.15-0.1 0.3-0.1 0.475 0l4.525 2.6c1.325 0.775 2.2 2.375 2.2 3.950 0 1.8-1.075 3.475-2.75 4.175v0zM7.8 12.8l-1.95-1.125c-0.175-0.1-0.225-0.25-0.225-0.425v-5.25c0-2.55 1.95-4.475 4.575-4.475 1 0 1.925 0.35 2.725 0.925l-4.7 2.725c-0.275 0.175-0.425 0.4-0.425 0.725v6.9l0 0zM12 15.225l-2.8-1.55v-3.35l2.8-1.55 2.8 1.55v3.35l-2.8 1.55zM13.8 22.475c-1 0-1.925-0.35-2.725-0.925l4.7-2.725c0.275-0.175 0.425-0.4 0.425-0.725v-6.9l1.975 1.125c0.175 0.1 0.225 0.25 0.225 0.425v5.25c0 2.55-1.975 4.475-4.6 4.475v0zM8.15 17.15l-4.525-2.6c-1.325-0.775-2.2-2.375-2.2-3.95 0-1.825 1.1-3.475 2.775-4.175v5.425c0 0.35 0.15 0.575 0.45 0.75l5.925 3.45-1.95 1.1c-0.15 0.1-0.3 0.1-0.475 0zM7.9 21.075c-2.7 0-4.675-2.025-4.675-4.525 0-0.2 0.025-0.375 0.05-0.575l4.7 2.7c0.275 0.175 0.575 0.175 0.85 0l5.975-3.45v2.275c0 0.175-0.075 0.325-0.25 0.425l-4.525 2.625c-0.625 0.35-1.375 0.525-2.125 0.525h0zM13.8 23.9c2.875 0 5.275-2.05 5.825-4.775 2.65-0.675 4.375-3.175 4.375-5.725 0-1.65-0.725-3.275-2-4.45 0.125-0.5 0.2-1 0.2-1.5 0-3.4-2.775-5.95-5.95-5.95-0.65 0-1.275 0.1-1.875 0.325-1.075-1.05-2.55-1.725-4.175-1.725-2.875 0-5.275 2.05-5.825 4.775-2.65 0.675-4.375 3.175-4.375 5.725 0 1.65 0.725 3.275 2 4.45-0.125 0.5-0.2 1-0.2 1.5 0 3.4 2.775 5.95 5.95 5.95 0.65 0 1.275-0.1 1.875-0.325 1.075 1.05 2.55 1.725 4.175 1.725z';
export const gptLogo = (size, color = '#0D0D0D') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="${color}" d="${GPT}"/></svg>`;
const BUF_MARK = ['M1 9.34 15.17 2l14.322 7.34-14.322 7.366L1 9.34Z', 'm5.503 15.787 9.667 4.754 9.769-4.754 4.553 2.218-14.322 6.973L1 18.005l4.503-2.218Z', 'M15.17 29.301 5.503 24.06 1 26.493l14.17 7.676 14.322-7.676-4.553-2.434-9.77 5.242Z'];
const BUF_WORD = ['M86.068 12.909v-.175c0-2.421 1.425-3.195 3.823-3.02V5.294c-5.746-.35-8.47 2.521-8.47 7.439v.175h-2.598v4.418h3.598v13.38h4.647v-13.38h5.346v13.38h4.647v-13.38h3.823v-4.418h-3.823v-.175c0-2.421 1.4-3.195 3.823-3.02V5.294c-5.746-.35-8.47 2.521-8.47 7.439v.175h-5.346Z', 'M53.588 17.751c1.474-1.173 2.374-2.845 2.374-4.992 0-4.169-3.398-7.014-7.67-7.014h-9.92v24.912h10.72c4.371 0 7.87-2.946 7.87-7.214-.05-2.571-1.35-4.543-3.374-5.692Zm-5.271-7.388c1.599 0 2.698 1.173 2.698 2.745 0 1.573-1.15 2.746-2.698 2.746h-4.972v-5.491h4.972Zm.75 15.726h-5.722v-5.866h5.721c1.7 0 2.923 1.248 2.923 2.92 0 1.698-1.224 2.946-2.923 2.946Z', 'M71.451 12.883v9.61c0 3.096-1.698 4.419-3.972 4.419-2.099 0-3.573-1.248-3.573-3.67V12.883H59.26v10.933c0 4.743 2.973 7.364 6.82 7.364 2.424 0 4.298-.898 5.348-2.496v1.997h4.647V12.883H71.45Z', 'M119.147 23.667h-13.592c.675 2.346 2.623 3.345 5.047 3.345 1.824 0 3.273-.749 4.047-1.773l3.748 2.122c-1.674 2.422-4.372 3.82-7.845 3.82-6.046 0-9.869-4.094-9.869-9.411 0-5.317 3.848-9.41 9.519-9.41 5.322 0 9.119 4.168 9.119 9.41 0 .699-.075 1.298-.174 1.897Zm-8.945-7.14c-2.498 0-4.197 1.324-4.722 3.595h9.194c-.574-2.57-2.523-3.594-4.472-3.594Z', 'M126.044 15.954v-3.07h-4.648v17.798h4.648V22.17c0-3.745 3.048-4.818 5.471-4.519v-5.117c-2.273 0-4.547.999-5.471 3.42Z'];
export const BUF_INK = '#213130';
export const bufferMark = (h, color = BUF_INK) => `<svg width="${(h * 31 / 36).toFixed(1)}" height="${h}" viewBox="0 0 31 36" fill="${color}">${BUF_MARK.map(d => `<path d="${d}"/>`).join('')}</svg>`;
export const bufferLogo = (h, color = BUF_INK) => `<svg width="${(h * 132 / 36).toFixed(1)}" height="${h}" viewBox="0 0 132 36" fill="${color}">${[...BUF_MARK, ...BUF_WORD].map(d => `<path d="${d}"/>`).join('')}</svg>`;

// Lucide icons (ISC) for the apps' chrome: line icons at stroke 2
const LU = {
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  create: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  publish: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  community: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  insights: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
  left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  send: '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  pencil: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  square: '<rect width="18" height="18" x="3" y="3" rx="2"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  dots: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/><path d="M6 2v2"/>',
  download: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
  table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  sticky: '<path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v4a2 2 0 0 0 2 2h4"/>',
  calendarClock: '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>',
};
export const lucide = (name, size, color = 'currentColor', sw = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${LU[name]}</svg>`;

/** Buffer's Publish page in its month calendar, without posts: the caller drops post cards into `.bf-cell[data-d]`. */
export const BF = { w: 1600, h: 830, side: 230, gx: 20, gy: 150, cw: 191, ch: 152, head: 40 };
export function bufferFrame({ org, month, days, firstCol }) {
  const nav = [['home', 'Home'], ['create', 'Create'], ['publish', 'Publish'], ['community', 'Community'], ['insights', 'Insights']];
  let cells = '';
  for (let d = 1; d <= days; d++) {
    const i = d - 1 + firstCol, r = Math.floor(i / 7), c = i % 7;
    cells += `<div class="bf-cell${c >= 5 ? ' we' : ''}" data-d="${d}" style="left:${c * BF.cw}px;top:${BF.head + r * BF.ch}px;width:${BF.cw}px;height:${BF.ch}px"><span class="bf-dn">${d}</span></div>`;
  }
  return `<div class="bf-side">
      <div class="bf-logo">${bufferLogo(30)}</div>
      <div class="bf-new">${lucide('plus', 20, '#337047', 2.6)}New</div>
      ${nav.map(([k, l], i) => `<div class="bf-nav${k === 'publish' ? ' on' : ''}" style="top:${150 + i * 52}px">${lucide(k, 22, '#292928')}<span>${l}</span></div>`).join('')}
      <div class="bf-chh">Channels</div>
      ${['li', 'fb'].map((k, i) => `<div class="bf-org" style="top:${492 + i * 52}px">${chanChip(k, 30)}<span>${esc(org)}</span></div>`).join('')}
    </div>
    <div class="bf-main">
      <div class="bf-h1">${lucide('publish', 28, '#292928')}<b>Publish</b></div>
      <div class="bf-right"><span class="bf-tg">${lucide('list', 20, '#292928')}List</span><span class="bf-tg on">${lucide('publish', 20, '#337047')}Calendar</span><span class="bf-np">${lucide('plus', 20, '#292928')}New Post</span></div>
      <div class="bf-tools"><span class="bf-chev">${lucide('left', 22, '#292928')}</span><span class="bf-chev">${lucide('right', 22, '#292928')}</span><b>${esc(month)}</b><span class="bf-today">Today</span>
        <span class="bf-dd" style="margin-left:auto">Month${lucide('down', 18, '#292928')}</span><span class="bf-dd">${lucide('grid', 18, '#292928')}Channels${lucide('down', 18, '#292928')}</span><span class="bf-dd">${lucide('tag', 18, '#292928')}Tags${lucide('down', 18, '#292928')}</span><span class="bf-dd">${lucide('globe', 18, '#292928')}Chicago${lucide('down', 18, '#292928')}</span></div>
      <div class="bf-grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d, c) => `<div class="bf-wd" style="left:${c * BF.cw}px;width:${BF.cw}px">${d}</div>`).join('')}${cells}</div>
    </div>`;
}

/** Gmail's web page around its message list: the caller adds rows to `.gm-list` and moves `.gm-sel`. */
export const GMF = { w: 1500, h: 820, nav: 270, listX: 270, listY: 84, rowY: 58, rowH: 66, navY: 186, navH: 50 };
export const GM_NAV = [['inbox', 'Inbox'], ['star', 'Starred'], ['clock', 'Snoozed'], ['send', 'Sent'], ['file', 'Drafts']];
export function gmailFrame({ inboxCount, range }) {
  return `<div class="gm-top"><span class="gm-ic" style="left:26px;top:26px">${lucide('menu', 28, '#444746')}</span><span class="gm-brand">${gmailLogo(42)}<span>Gmail</span></span>
      <div class="gm-search">${lucide('search', 26, '#444746')}<span>Search mail</span></div></div>
    <div class="gm-compose">${lucide('pencil', 24, '#001D35')}Compose</div>
    <div class="gm-sel"></div>
    ${GM_NAV.map(([k, l], i) => `<div class="gm-nav" data-k="${k}" style="top:${GMF.navY + i * GMF.navH}px">${lucide(k, 24, '#444746')}<span>${l}</span>${k === 'inbox' ? `<b>${inboxCount}</b>` : ''}</div>`).join('')}
    <div class="gm-list"><div class="gm-tb">${lucide('square', 24, '#444746')}${lucide('refresh', 24, '#444746')}${lucide('dots', 24, '#444746')}<span class="gm-range">${esc(range)}</span></div></div>`;
}

/** A LinkedIn company page's top card: cover, logo, name, tagline, the facts line and Follow. */
export function liCompany({ logo, name, tagline, meta }) {
  return `<div class="lc-cover"></div><div class="lc-logo">${logo}</div>
    <div class="lc-name">${esc(name)}</div><div class="lc-tag">${esc(tagline)}</div><div class="lc-meta">${esc(meta)}</div>
    <div class="lc-btns"><span class="lc-follow">${li16('plus', 22, '#fff')}Follow</span><span class="lc-site">Visit website</span></div>`;
}
