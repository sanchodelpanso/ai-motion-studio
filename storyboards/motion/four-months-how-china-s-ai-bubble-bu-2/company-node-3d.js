// company-node-3d: a company as a white paper tag (64 × 38, a few mm of edge) standing on a map pin, held up by a
// kraft strut behind it. The real logo is printed in charcoal halftone (a dot screen worked out from the picture
// itself), with the name in typewriter caps under it. in: the pin pops in, then the tag stands up with a short overshoot.

const __TAG_W = 64, __TAG_H = 38, __TAG_T = 0.8, __TAG_BASE = 13.5, __TAG_PPU = 12;
const __LOGO_BX = 8, __LOGO_BY = 4.5, __LOGO_BW = 48, __LOGO_BH = 21, __LOGO_CELL = 0.6;

function __tagSeed(s) {
  let h = 7;
  for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) || 7;
}

// Anything the engine may hand over for an asset, as a texture (or null).
function __asTexture(a) {
  if (!a) return null;
  try {
    if (a.isTexture) return a;
    if (typeof a === 'object' && a.texture && a.texture.isTexture) return a.texture;
    if (typeof a === 'object' && a.image && (a.image.width || a.image.naturalWidth)) { const t = new THREE.Texture(a.image); t.needsUpdate = true; return t; }
    if (typeof a === 'object' && (a.width || a.naturalWidth || a.videoWidth)) { const t = new THREE.Texture(a); t.needsUpdate = true; return t; }
    const url = typeof a === 'string' ? a : (a.url || a.src || a.href);
    if (typeof url === 'string' && /^(data:|blob:|https?:|\/|\.\/)|\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(url)) {
      const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
      return loader.load(url);
    }
  } catch (e) { return null; }
  return null;
}

// The logo asset as a texture: from the engine's asset store, or the param itself.
function __logoTexture(p, x) {
  const id = p.logo;
  if (!id) return null;
  const tries = [];
  try {
    if (x && typeof x.asset === 'function') tries.push(x.asset(id));
    if (x && x.assets) tries.push(typeof x.assets.get === 'function' ? x.assets.get(id) : x.assets[id]);
    if (x && typeof x.texture === 'function') tries.push(x.texture(id));
    if (x && typeof x.image === 'function') tries.push(x.image(id));
  } catch (e) { /* keep going */ }
  tries.push(id);
  for (const a of tries) { const t = __asTexture(a); if (t) return t; }
  return null;
}

// A charcoal-ink halftone material: each cell of the screen takes a dot sized by how dark the picture is there.
function __halftoneMat(tex) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, alphaTest: .02, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const uniforms = { uLogo: { value: tex }, uCells: { value: new THREE.Vector2(80, 34) }, uInk: { value: new THREE.Color(P.charcoal) } };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'varying vec2 vLUv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLUv = uv;');
    sh.fragmentShader = 'varying vec2 vLUv;\nuniform sampler2D uLogo;\nuniform vec2 uCells;\nuniform vec3 uInk;\n' +
      sh.fragmentShader.replace('#include <map_fragment>', [
        'vec2 hg = vLUv * uCells;',
        'vec2 hc = (floor(hg) + 0.5) / uCells;',
        'vec4 lc = texture2D(uLogo, hc);',
        'float lum = dot(lc.rgb, vec3(0.299, 0.587, 0.114));',
        'float dark = clamp((1.0 - lum) * lc.a * 1.6, 0.0, 1.0);',
        'if (dark < 0.06) dark = 0.0;',
        'vec2 hf = fract(hg) - 0.5;',
        'float rad = 0.56 * sqrt(dark);',
        'float dotm = 1.0 - smoothstep(rad - 0.06, rad + 0.06, length(hf));',
        'diffuseColor = vec4(uInk, diffuseColor.a * dotm * step(0.001, dark));'
      ].join('\n'));
  };
  m.customProgramCacheKey = () => 'company-node-3d-halftone';
  return m;
}

// Clip the canvas to a dot screen over a box, so whatever is drawn next prints as halftone dots.
function __screenClip(c, bx, by, bw, bh, cell) {
  c.beginPath();
  for (let y = by + cell / 2; y < by + bh; y += cell) for (let x = bx + cell / 2; x < bx + bw; x += cell) {
    c.moveTo(x + cell * .46, y); c.arc(x, y, cell * .46, 0, Math.PI * 2);
  }
  c.clip();
}

// The marks as printed when the picture itself cannot be had: drawn after the real ones, through a dot screen.
function __standInMark(c, p) {
  const key = (String(p.logo || '') + ' ' + String(p.text || '')).toLowerCase();
  const bx = __LOGO_BX, by = __LOGO_BY, bw = __LOGO_BW, bh = __LOGO_BH, cx = bx + bw / 2, cy = by + bh / 2;
  c.save();
  __screenClip(c, bx, by, bw, bh, .55);
  c.fillStyle = P.charcoal; c.strokeStyle = P.charcoal;
  if (key.includes('eopto')) {
    // eoptolink: a lowercase rounded wordmark, its first "e" held in an open ring
    c.font = '500 9.5px "Roboto", "Roboto Condensed", sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'left';
    const w = c.measureText('eoptolink').width, x0 = cx - w / 2 + 2.5;
    c.fillText('eoptolink', x0, cy);
    c.lineWidth = 1.1;
    c.beginPath(); c.arc(x0 + 2.6, cy + .3, 5.4, Math.PI * .2, Math.PI * 1.8); c.stroke();
    c.font = '500 2.6px sans-serif'; c.fillText('®', x0 + w + .6, cy - 4.2);
  } else if (key.includes('inno')) {
    // InnoLight: the wordmark with its arcing swoosh over it
    c.font = 'italic 700 9px "Roboto Condensed", sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillText('InnoLight', cx, cy + 2);
    c.lineWidth = 1.3;
    c.beginPath(); c.moveTo(cx - 20, cy - 3.5); c.quadraticCurveTo(cx, cy - 10, cx + 20, cy - 5); c.stroke();
    c.lineWidth = .7;
    c.beginPath(); c.moveTo(cx - 15, cy - 2.2); c.quadraticCurveTo(cx + 2, cy - 7, cx + 17, cy - 3.6); c.stroke();
  } else {
    c.font = '700 9px "Roboto Condensed", sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillText((String(p.text || '').split(' ').pop() || '').toLowerCase(), cx, cy);
  }
  c.restore();
}

function __drawTag(c, p, standIn) {
  const W = __TAG_W, H = __TAG_H;
  c.fillStyle = P.card; c.fillRect(0, 0, W, H);
  const r = rng(__tagSeed(p.text));
  for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.03)' : 'rgba(255,255,255,.05)'; c.fillRect(r() * W, r() * H, .1 + r() * .25, .08); }
  // a printed rule framing the tag
  c.strokeStyle = 'rgba(24,24,27,.55)'; c.lineWidth = .28; c.strokeRect(2, 2, W - 4, H - 4);
  // the punched string hole of a tag, top left
  c.fillStyle = P.dim; c.beginPath(); c.arc(5, 5, 1.6, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.pencil; c.lineWidth = .3; c.beginPath(); c.arc(5, 5, 1.6, 0, Math.PI * 2); c.stroke();
  if (standIn) __standInMark(c, p);
  // a short rule, then the name in typewriter caps
  c.fillStyle = P.ink; c.fillRect(W / 2 - 8, 27.2, 16, .3);
  const name = String(p.text || '').toUpperCase();
  let size = 4.6;
  c.font = `700 ${size}px "DM Mono", monospace`;
  const tw = c.measureText(name).width;
  if (tw > W - 10) size *= (W - 10) / tw;
  type(c, name, W / 2, 32, size, P.ink, { mono: true });
}

function build(p, x) {
  const g = new THREE.Group(), seed = __tagSeed(p.text);
  const logoTex = __logoTexture(p, x);

  // a printed face with the stand-in mark, kept ready in case the picture never arrives
  const faceKey = `company-tag:${p.text || ''}:${p.logo || ''}`;
  const faceStand = printed(faceKey + ':stand', __TAG_W, __TAG_H, (c) => __drawTag(c, p, true), __TAG_PPU);
  const facePlain = logoTex ? printed(faceKey + ':plain', __TAG_W, __TAG_H, (c) => __drawTag(c, p, false), __TAG_PPU) : null;

  // the pin, in charcoal (the scene keeps crimson for its hero)
  const pn = pin(P.charcoal, 12);
  g.add(pn);

  // the tag, pivoting at its bottom edge, standing just above the pin's head
  const tag = new THREE.Group(); tag.position.y = __TAG_BASE;
  const paper = card(__TAG_W, __TAG_H, __TAG_T, P.card, { face: faceStand, edge: P.dim, torn: .12, seed });
  tag.add(paper);
  const faceMatStand = Array.isArray(paper.material) ? paper.material[0] : paper.material;
  const faceMatPlain = facePlain ? new THREE.MeshLambertMaterial({ map: facePlain }) : null;

  // the real logo printed over the face in charcoal halftone
  let logo = null, logoMat = null;
  if (logoTex) {
    logoMat = __halftoneMat(logoTex);
    logo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), logoMat);
    logo.position.set(0, __TAG_H - (__LOGO_BY + __LOGO_BH / 2), __TAG_T / 2 + .04);
    logo.scale.set(__LOGO_BW, __LOGO_BH, 1);
    logo.visible = false;
    logo.userData.flat = true;
    tag.add(logo);
  }

  // a kraft strut behind it, down to the board
  const top = [0, 18, -__TAG_T / 2 - .25], bot = [0, -__TAG_BASE, -2.8];
  const L = Math.hypot(top[1] - bot[1], top[2] - bot[2]);
  const strut = kraft(3, L, .5);
  strut.position.set(0, bot[1], bot[2]);
  strut.rotation.x = Math.atan2(top[2] - bot[2], top[1] - bot[1]);
  tag.add(strut);
  hand(tag, seed, .6);
  g.add(tag);

  g.userData = { pin: pn, tag, paper, faceMatStand, faceMatPlain, logo, logoTex, logoMat,
    rot0: { y: tag.rotation.y, z: tag.rotation.z }, phase: (seed % 628) / 100 };
  return g;
}

function update(obj, p, ch, x) {
  const u = obj.userData, k = ch.in ?? 1;
  const kPin = Math.max(0, Math.min(1, k / .35));
  const kTag = Math.max(0, Math.min(1, (k - .25) / .75));
  pop(u.pin, kPin);

  // the real logo once its picture is here (its own proportions), else the stand-in printed on the face
  let real = false;
  if (u.logo) {
    const im = u.logoTex && u.logoTex.image;
    const iw = im && (im.naturalWidth || im.videoWidth || im.width), ih = im && (im.naturalHeight || im.videoHeight || im.height);
    if (iw && ih) {
      const s = Math.min(__LOGO_BW / iw, __LOGO_BH / ih), w = iw * s, h = ih * s;
      u.logo.scale.set(w, h, 1);
      u.logoMat.userData.uniforms.uCells.value.set(Math.max(1, Math.round(w / __LOGO_CELL)), Math.max(1, Math.round(h / __LOGO_CELL)));
      real = true;
    }
    u.logo.visible = real;
  }
  if (Array.isArray(u.paper.material)) {
    const want = real && u.faceMatPlain ? u.faceMatPlain : u.faceMatStand;
    if (u.paper.material[0] !== want) u.paper.material[0] = want;
  }

  const e = kTag <= 0 ? 0 : popEase(kTag);
  u.tag.visible = e > .001;
  u.tag.scale.set(1, Math.max(.001, e), 1);
  // it leans back a little as it stands, then settles upright; once standing it barely stirs on its pin
  const t = (x && x.t) || 0;
  u.tag.rotation.x = -(1 - ease(kTag)) * .5;
  u.tag.rotation.y = u.rot0.y + Math.sin(t * .7 + u.phase) * .004 * kTag;
  u.tag.rotation.z = u.rot0.z + Math.sin(t * 1.1 + u.phase * 1.7) * .002 * kTag;
}
