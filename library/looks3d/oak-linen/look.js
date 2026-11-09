/* RECIPE — Oak & Linen (3D)
   A warm Japandi interior rendered as architectural visualisation. Scale: 1 unit = 1 cm; y is up and things stand
   on y = 0, the floor. A room is about 900 wide, 660 deep and 280 high; a sofa 220 × 80 high × 95 deep, a dining
   table 200 × 75 × 90, a chair seat at 46, a worktop at 92, a door 240 high, a person-height eye at 150. The room
   itself (floor, walls, ceiling, windows, the garden outside) is a component (the "room" example): setup makes only
   the light, the environment the light bounces from, and a ground far below.
   - Light: late-morning sun through the windows at the room's back right (from −z and +x; TUNE.sunYaw, sunPitch),
     with soft shadows; the room's warm bounce and the window's daylight come from an environment the look makes;
     lamps glow (glowMat) and light what is round them (lampLight). Every solid part casts and takes shadows; sheer
     curtains, glass and plumes cast none (a mesh marked userData.flat = true takes shadows only).
   - Materials, made once and shared: oak(tone, along) and walnut(along) (fine straight grain, satin), floorMat
     (chevron oak parquet), plasterMat (limewash), ceilingMat, boucle(colour) (looped wool with a soft sheen),
     linen(colour) (sheer, glowing where light comes through), steel (black satin metal), stoneMat (dark stone with
     faint warm veins), ceramic(colour) (matte glaze), tileMat (tall narrow tiles, dark grout), rugMat (woven wool),
     leafMat, glassMat (window glass), glowMat(colour) (opal glass lit from inside: one per lamp, so each can turn on).
     Textures are laid in centimetres: geometry from the helpers carries its UVs in cm, so grain and weave keep their
     size on every part; cmUV(geometry, su, sv) fixes a geometry made another way.
   - Helpers: box (a plain block standing on y = 0), rbox (a block with rounded edges and smooth normals:
     upholstery, cushions, a hood, a soft-edged top), cyl, rod (a tube through points: frames, legs, lamp arms,
     cords), lathe (a turned profile: vases, bowls, cups), pillow (a soft cushion with pinched seams), drape (a pleated
     sheer curtain that sways with drapeSway), figLeaf and plume (a fiddle-leaf and a pampas plume), books (a stack),
     lampLight (a warm point light), canvasTex (a picture drawn once: art, a screen, a label).
   - Motion, gentle and physical: settle (sinks onto the floor from a little above, a soft squash as it lands), rise
     (grows up out of the floor: plants), unroll (a rug rolling out from one edge), lower (comes down on its cord:
     pendants), slideIn, glow (a lamp coming on, with its light), drapeSway and leafSway (curtains and leaves
     breathing on the ambient clock x.t). Nothing bounces twice, spins, flashes or pops out of nothing.
   - Colour: warm neutrals only. The rust pillow (P.rust) and the fig's green are the only strong colours. */
const P = {
  floor: '#bd9a74', floorLight: '#cbab86', floorDeep: '#a3825f', oak: '#d2b086', oakLight: '#dfc29b', oakDeep: '#b98f62',
  oakGrain: '#9c7448', oakSheen: '#ecd6b4', walnut: '#6e4a33', walnutDeep: '#4b3123', walnutGrain: '#3a2519',
  plaster: '#e7dfd3', plasterDeep: '#d6ccbd', ceiling: '#eee9e2', bounce: '#e3d3bd',
  boucle: '#d8cebf', cocoa: '#6a4d3c', rust: '#9a6444', taupe: '#a89a8b', oat: '#cbbda9',
  linen: '#e8decf', linenGlow: '#fff1dc',
  black: '#1f1d1b', stone: '#1d1b1a', stoneVein: '#b8a283',
  ceramic: '#e8e2d8', clay: '#cbbaa3', sand: '#b9a78f', ink: '#3b3530', paper: '#efe8dc',
  tile: '#ddd2c2', grout: '#3b3632', hood: '#e5dbcb',
  leaf: '#3b5a32', leafDeep: '#2a4224', stem: '#5c4a39', pampas: '#dbc6a3',
  rug: '#e3d9c9', rugFleck: '#8c7862',
  glow: '#ffd9a8', daylight: '#fff4e4', sky: '#f4eee6', sun: '#ffe2bd', ground: '#d9cfc2',
  garden: '#7d8f62', fence: '#9a8a76',
};
// TUNE: the look's settings, which a look patch turns (a still trying a variation, the board's chosen turn, a scene's
// own) without writing the look again. Light: the sun's strength, colour and where it comes from (yaw: 0 from +z, 90
// from +x, 180 from −z; pitch above the horizon), the window fill, the environment's bounce, the sky's fill, how
// bright lamps are. The frame: exposure, ambient occlusion (how dark corners and contacts get, and how far it
// reaches in cm), the glow round bright things (bloom, and how bright a thing must be to glow), warmth, contrast,
// how much the darks lift, saturation, the vignette. Curtains: how sheer they are and how much light they carry.
const TUNE = {
  sun: 3.6, sunColor: '#ffe0b8', sunYaw: 152, sunPitch: 30, fill: .5, env: 1.15, hemi: .25, lamps: 1, windowEnv: 3.2,
  exposure: .8, ao: .85, aoRadius: 26, bloom: .32, bloomThreshold: 1.25, warmth: .035, contrast: 1.12, lift: .01,
  saturation: 1.0, vignette: .22, sheer: .58, curtainGlow: .32,
};

/** Seeded noise: the same seed, the same numbers (no Math.random anywhere in the look). */
function rng(seed) {
  let a = (seed | 0) + 0x9e3779b9;
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const __tex = {};
// canvasTex(key, w, h, draw, data): a picture drawn once on a w × h canvas (draw(c, w, h)) and shared by key, repeating
// (data: true for a bump map, read as numbers rather than colour)
function canvasTex(key, w, h, draw, data) {
  let t = __tex[key];
  if (!t) {
    const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(w)); cv.height = Math.max(2, Math.round(h));
    draw(cv.getContext('2d'), cv.width, cv.height);
    t = __tex[key] = new THREE.CanvasTexture(cv);
    t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.userData.shared = true;
  }
  return t;
}
/** A texture repeating every `w` × `h` cm on geometry whose UVs are in cm (rotated a quarter turn when `turn`). */
function tiled(t, w, h, turn) {
  const k = `${t.uuid}|${w}|${h}|${turn ? 1 : 0}`;
  if (__tex[k]) return __tex[k];
  const c = t.clone(); c.repeat.set(1 / w, 1 / (h ?? w)); if (turn) c.rotation = Math.PI / 2; c.needsUpdate = true; c.userData.shared = true;
  return (__tex[k] = c);
}
/** Draws `fn(dx, dy)` at the tile's place and its wrapped copies, so marks across an edge carry on at the other side. */
function wrap(w, h, fn) { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) fn(dx, dy); }

// the oak's grain: long fine lines along v with soft broad bands, seamless both ways (40 × 120 cm a tile)
function grainTex(key, base, dark, light, seed) {
  return canvasTex(key, 512, 1536, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 30; i++) {
      const x = r() * w, bw = 8 + r() * 46, col = r() < .55 ? dark : light, a = .035 + r() * .05;
      c.globalAlpha = a; c.fillStyle = col; wrap(w, 0, dx => c.fillRect(x + dx, 0, bw, h));
    }
    for (let i = 0; i < 260; i++) {
      const x0 = r() * w, amp = 1.5 + r() * 7, k = 1 + Math.floor(r() * 3), ph = r() * 6.283, col = r() < .78 ? dark : light;
      c.globalAlpha = .05 + r() * .13; c.strokeStyle = col; c.lineWidth = .6 + r() * 1.6;
      wrap(w, 0, dx => { c.beginPath(); for (let y = 0; y <= h; y += 12) { const x = x0 + dx + Math.sin(y / h * 6.283 * k + ph) * amp; if (y) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); });
    }
    // a few pores
    for (let i = 0; i < 1800; i++) { c.globalAlpha = .08 + r() * .1; c.fillStyle = dark; c.fillRect(r() * w, r() * h, 1, 2 + r() * 5); }
    c.globalAlpha = 1;
  });
}
// the chevron parquet: planks 12 cm wide with 45° ends meeting down each column, each plank its own tone and grain,
// thin dark joints (170 × 170 cm a tile: two columns, ten planks down)
function chevronTex() {
  return canvasTex('chevron', 2048, 2048, (c, w, h) => {
    const r = rng(41), ppc = w / 170, hw = 42.5 * ppc, s = 17 * ppc, tones = [P.floor, P.floorLight, P.floorDeep, '#ae8b65', '#c19f79', '#9c7a57', '#b5916b'];
    c.fillStyle = P.floor; c.fillRect(0, 0, w, h);
    const plank = (pts, dir, tone, seed) => {
      wrap(0, h, (_, dy) => {
        c.save(); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy)); c.closePath(); c.clip();
        c.fillStyle = tone; c.fill();
        const g = rng(seed), [ux, uy] = dir, nx = -uy, ny = ux, cx = (pts[0][0] + pts[2][0]) / 2, cy = (pts[0][1] + pts[2][1]) / 2 + dy;
        // grain along the plank
        for (let i = 0; i < 46; i++) {
          const off = (g() - .5) * s * .95, amp = 1 + g() * 3, ph = g() * 6.283, len = hw * 1.6;
          c.globalAlpha = .07 + g() * .16; c.strokeStyle = g() < .8 ? P.oakGrain : P.oakSheen; c.lineWidth = .6 + g() * 1.4;
          c.beginPath();
          for (let k = -10; k <= 10; k++) { const t = k / 10 * len, x = cx + ux * t + nx * (off + Math.sin(k * .5 + ph) * amp), y = cy + uy * t + ny * (off + Math.sin(k * .5 + ph) * amp); if (k === -10) c.moveTo(x, y); else c.lineTo(x, y); }
          c.stroke();
        }
        // a soft light streak and an occasional knot
        c.globalAlpha = .06; c.fillStyle = P.oakSheen; c.beginPath(); c.ellipse(cx + (g() - .5) * hw * .4, cy, hw * .5, s * .18, Math.atan2(uy, ux), 0, 6.283); c.fill();
        if (g() < .18) { c.globalAlpha = .35; c.fillStyle = P.floorDeep; c.beginPath(); c.ellipse(cx + (g() - .5) * hw * .5, cy + (g() - .5) * s * .3, 3 + g() * 4, 2 + g() * 2, Math.atan2(uy, ux), 0, 6.283); c.fill(); }
        c.globalAlpha = 1; c.restore();
        // the joint
        c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy)); c.closePath();
        c.strokeStyle = 'rgba(70,45,25,.55)'; c.lineWidth = 2; c.stroke();
      });
    };
    for (let col = 0; col < 2; col++) {
      const x0 = col * 2 * hw, xc = x0 + hw, x1 = xc + hw;
      for (let k = 0; k < 10; k++) {
        const y0 = k * s;
        plank([[x0, y0], [xc, y0 - hw], [xc, y0 - hw + s], [x0, y0 + s]], [Math.SQRT1_2, -Math.SQRT1_2], tones[Math.floor(r() * tones.length)], 100 + col * 20 + k);
        plank([[xc, y0 - hw], [x1, y0], [x1, y0 + s], [xc, y0 - hw + s]], [Math.SQRT1_2, Math.SQRT1_2], tones[Math.floor(r() * tones.length)], 300 + col * 20 + k);
      }
    }
  });
}
// limewash: soft clouds of lighter and darker plaster with a fine speck (200 cm a tile)
function plasterTex(col, seed) {
  return canvasTex(`plaster${col}${seed || 0}`, 1024, 1024, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    const r = rng(seed || 5);
    for (let i = 0; i < 170; i++) {
      const x = r() * w, y = r() * h, rad = 30 + r() * 180, light = r() < .55;
      wrap(w, h, (dx, dy) => { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); g.addColorStop(0, light ? 'rgba(255,252,246,.07)' : 'rgba(150,130,105,.035)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); });
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(90,70,50,.05)' : 'rgba(255,255,255,.07)'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  });
}
// bouclé: tight little loops of wool, light and dark (12 cm a tile); its bump the same loops as heights
function boucleTex(bump) {
  return canvasTex(bump ? 'boucleBump' : 'boucle', 512, 512, (c, w, h) => {
    c.fillStyle = bump ? '#808080' : '#ffffff'; c.fillRect(0, 0, w, h);
    const r = rng(bump ? 77 : 78);
    for (let i = 0; i < 5200; i++) {
      const x = r() * w, y = r() * h, rad = 2 + r() * 5, v = r();
      const col = bump ? `rgba(${v < .5 ? '255,255,255' : '0,0,0'},${.25 + r() * .35})` : `rgba(${v < .5 ? '255,255,255' : '120,105,90'},${.08 + r() * .14})`;
      c.strokeStyle = col; c.lineWidth = 1 + r() * 1.6;
      wrap(w, h, (dx, dy) => { if (x + dx < -10 || x + dx > w + 10 || y + dy < -10 || y + dy > h + 10) return; c.beginPath(); c.arc(x + dx, y + dy, rad, 0, 6.283); c.stroke(); });
    }
  }, bump);
}
// linen: fine warp and weft with slubs (20 cm a tile)
function linenTex() {
  return canvasTex('linen', 512, 512, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    const r = rng(23);
    for (let i = 0; i < 520; i++) { const y = r() * h; c.fillStyle = `rgba(${r() < .5 ? '140,125,105' : '255,255,255'},${.05 + r() * .12})`; c.fillRect(0, y, w, .6 + r() * 1.6); }
    for (let i = 0; i < 420; i++) { const x = r() * w; c.fillStyle = `rgba(140,125,105,${.03 + r() * .08})`; c.fillRect(x, 0, .6 + r() * 1.2, h); }
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; c.fillStyle = 'rgba(120,105,90,.12)'; c.fillRect(x, y, 10 + r() * 40, 1.4); }
  });
}
// the ribbed tiles: tall narrow tiles (4 × 28 cm) with a soft round to each face and dark grout; 6 across a tile
function tileTex(bump) {
  return canvasTex(bump ? 'tileBump' : 'tile', 480, 560, (c, w, h) => {
    const tw = w / 6, g = 3;
    c.fillStyle = bump ? '#000000' : P.grout; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const x = i * tw + g / 2, y = g / 2, ww = tw - g, hh = h - g;
      const grd = c.createLinearGradient(x, 0, x + ww, 0);
      if (bump) { grd.addColorStop(0, '#9a9a9a'); grd.addColorStop(.5, '#ffffff'); grd.addColorStop(1, '#9a9a9a'); }
      else { grd.addColorStop(0, '#cbbfae'); grd.addColorStop(.35, P.tile); grd.addColorStop(.6, '#e6dccd'); grd.addColorStop(1, '#c6b9a7'); }
      c.fillStyle = grd; c.fillRect(x, y, ww, hh);
      if (!bump) { const r = rng(60 + i); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '120,100,80'},.05)`; c.fillRect(x + r() * ww, y + r() * hh, 2, 6 + r() * 20); } }
    }
  }, bump);
}
// dark stone: near black with faint warm veins and a fine speck (120 cm a tile)
function stoneTex() {
  return canvasTex('stone', 1024, 1024, (c, w, h) => {
    c.fillStyle = P.stone; c.fillRect(0, 0, w, h);
    const r = rng(91);
    for (let i = 0; i < 14; i++) {
      let x = r() * w, y = r() * h, a = r() * 6.283;
      c.strokeStyle = P.stoneVein; c.globalAlpha = .1 + r() * .25; c.lineWidth = .8 + r() * 2.2;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 40; k++) { a += (r() - .5) * .9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y); }
      c.stroke();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 6000; i++) { c.fillStyle = `rgba(${r() < .5 ? '255,240,220' : '0,0,0'},${.03 + r() * .05})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  });
}
// woven wool: cream with short flecks of brown and grey in rows (100 cm a tile)
function rugTex() {
  return canvasTex('rug', 1024, 1024, (c, w, h) => {
    c.fillStyle = P.rug; c.fillRect(0, 0, w, h);
    const r = rng(33);
    for (let row = 0; row < h; row += 4) for (let i = 0; i < 26; i++) {
      const x = r() * w, len = 4 + r() * 22, v = r();
      c.fillStyle = v < .4 ? `rgba(140,120,98,${.2 + r() * .35})` : v < .7 ? `rgba(90,80,72,${.15 + r() * .25})` : `rgba(255,252,244,${.3})`;
      c.fillRect(x, row, len, 2.5); if (x + len > w) c.fillRect(x - w, row, len, 2.5);
    }
  });
}
// a fiddle-leaf: deep green with a pale midrib and side veins, lighter at its tip
function leafTex() {
  return canvasTex('leaf', 256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, P.leafDeep); g.addColorStop(.6, P.leaf); g.addColorStop(1, '#4b6b3c');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(200,215,160,.55)'; c.lineWidth = 5; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 10); c.stroke();
    c.lineWidth = 2; c.strokeStyle = 'rgba(190,205,150,.35)';
    for (let k = 1; k < 9; k++) { const y = h - k * h / 9.5; c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w * .78, y - 26, w, y - 60); c.moveTo(w / 2, y); c.quadraticCurveTo(w * .22, y - 26, 0, y - 60); c.stroke(); }
  });
}
// a pampas plume: fine strands fanning up a stem, see-through between them
function plumeTex() {
  return canvasTex('plume', 256, 768, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const r = rng(17);
    c.strokeStyle = 'rgba(160,135,100,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2, h); c.lineTo(w / 2, 20); c.stroke();
    for (let i = 0; i < 1500; i++) {
      const t = r(), y = h - t * (h - 30), spread = Math.sin(Math.min(1, t * 1.25) * Math.PI) * w * .48, side = r() < .5 ? -1 : 1, len = spread * (.4 + r() * .6);
      c.strokeStyle = `rgba(${225 + r() * 25},${205 + r() * 25},${170 + r() * 25},${.25 + r() * .5})`; c.lineWidth = .7 + r();
      c.beginPath(); c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + side * len * .5, y - len * .25, w / 2 + side * len, y - len * .6); c.stroke();
    }
  });
}
// the garden through the windows, out of focus: a warm sky, trees and a timber fence in the sun
function gardenTex() {
  return canvasTex('garden', 2048, 1024, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#f6f2e8'); sky.addColorStop(1, '#efe6d4');
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const r = rng(12);
    c.filter = 'blur(14px)';
    for (let i = 0; i < 90; i++) { const x = r() * w, y = h * (.02 + r() * .45), rad = 60 + r() * 170; c.fillStyle = `rgba(${78 + r() * 40},${100 + r() * 40},${58 + r() * 25},${.45 + r() * .35})`; c.beginPath(); c.arc(x, y, rad, 0, 6.283); c.fill(); }
    c.filter = 'blur(6px)';
    for (let x = 0; x < w; x += 46) { const v = 150 + r() * 22; c.fillStyle = `rgba(${v},${v - 8},${v - 20},1)`; c.fillRect(x, h * .44, 43, h * .56); }
    c.fillStyle = 'rgba(255,244,225,.3)'; c.fillRect(0, h * .44, w, h * .08);
    for (let i = 0; i < 60; i++) { const x = r() * w; c.fillStyle = `rgba(${62 + r() * 30},${88 + r() * 30},${50 + r() * 20},${.55 + r() * .3})`; c.beginPath(); c.ellipse(x, h * (.9 + r() * .1), 60 + r() * 110, 50 + r() * 90, 0, 0, 6.283); c.fill(); }
    c.filter = 'none';
  });
}

const __mats = {};
function cached(key, make) { return __mats[key] || (__mats[key] = make()); }
// oak(tone, along): pale oak joinery, satin, its grain running up a face (along: true runs it along x, for tops and shelves)
function oak(tone, along) {
  const base = tone === 'light' ? P.oakLight : tone === 'deep' ? P.oakDeep : P.oak;
  return cached(`oak${base}${along ? 'x' : ''}`, () => { const t = tiled(grainTex(`grain${base}`, base, P.oakGrain, P.oakSheen, 3), 40, 120, along); return new THREE.MeshStandardMaterial({ map: t, roughness: .6, bumpMap: t, bumpScale: .35 }); });
}
// walnut(along): dark walnut for chair shells and frames, satin
function walnut(along) {
  return cached(`walnut${along ? 'x' : ''}`, () => { const t = tiled(grainTex('grainWalnut', P.walnut, P.walnutGrain, '#8a6248', 9), 40, 120, along); return new THREE.MeshStandardMaterial({ map: t, roughness: .5, bumpMap: t, bumpScale: .3 }); });
}
// floorMat: the chevron oak parquet, a soft satin sheen
function floorMat() { return cached('floor', () => { const t = tiled(chevronTex(), 170, 170); return new THREE.MeshStandardMaterial({ map: t, roughness: .5, bumpMap: t, bumpScale: .5 }); }); }
// plasterMat(colour): limewashed walls, dead matte with soft clouds
function plasterMat(col) { const c0 = col || P.plaster; return cached(`plaster${c0}`, () => { const t = tiled(plasterTex(c0), 200, 200); return new THREE.MeshStandardMaterial({ map: t, roughness: .95, bumpMap: t, bumpScale: .25 }); }); }
// ceilingMat: the smooth white ceiling
function ceilingMat() { return cached('ceiling', () => new THREE.MeshStandardMaterial({ color: P.ceiling, roughness: .92 })); }
// boucle(colour): looped wool upholstery with a soft sheen (P.boucle oat, P.cocoa brown)
function boucle(col) {
  const c0 = col || P.boucle;
  return cached(`boucle${c0}`, () => {
    const base = new THREE.Color(c0), sheen = base.clone().lerp(new THREE.Color('#ffffff'), .45);
    return new THREE.MeshPhysicalMaterial({ color: base, map: tiled(boucleTex(false), 12, 12), roughness: 1, sheen: 1, sheenRoughness: .55, sheenColor: sheen, bumpMap: tiled(boucleTex(true), 12, 12), bumpScale: 1.4 });
  });
}
// velvet(colour): a smooth woven cushion cover (the rust pillow), soft sheen
function velvet(col) { const c0 = col || P.rust; return cached(`velvet${c0}`, () => new THREE.MeshPhysicalMaterial({ color: c0, map: tiled(linenTex(), 20, 20), roughness: .85, sheen: .8, sheenRoughness: .4, sheenColor: new THREE.Color(c0).lerp(new THREE.Color('#ffd9b8'), .4) })); }
// linen(colour): sheer curtain linen, see-through, glowing where the window light comes through it
function linen(col) {
  const c0 = col || P.linen;
  return cached(`linen${c0}`, () => new THREE.MeshStandardMaterial({ color: c0, map: tiled(linenTex(), 20, 20), transparent: true, opacity: TUNE.sheer, side: THREE.DoubleSide, depthWrite: false, roughness: .9, emissive: P.linenGlow, emissiveIntensity: TUNE.curtainGlow }));
}
// steel: black satin metal for frames, legs, lamp arms, window frames and handles
const steel = new THREE.MeshStandardMaterial({ color: P.black, roughness: .4, metalness: .5 });
// stoneMat: the dark stone worktop, polished, faint warm veins
function stoneMat() { return cached('stone', () => new THREE.MeshStandardMaterial({ map: tiled(stoneTex(), 120, 120), roughness: .26 })); }
// ceramic(colour): matte glazed stoneware with a faint speck (P.ceramic, P.clay, P.sand, P.ink)
function ceramic(col) { const c0 = col || P.ceramic; return cached(`ceramic${c0}`, () => new THREE.MeshStandardMaterial({ color: c0, map: tiled(plasterTex('#ffffff', 3), 30, 30), roughness: .72 })); }
// tileMat: the ribbed wall of tall narrow tiles with dark grout, a soft glaze that catches the lamps
function tileMat() { return cached('tile', () => new THREE.MeshStandardMaterial({ map: tiled(tileTex(false), 24, 28), roughness: .3, bumpMap: tiled(tileTex(true), 24, 28), bumpScale: 1.2 })); }
// rugMat: the woven wool rug
function rugMat() { return cached('rug', () => { const t = tiled(rugTex(), 100, 100); return new THREE.MeshStandardMaterial({ map: t, roughness: 1, bumpMap: t, bumpScale: 1.2 }); }); }
// paperMat(colour): book covers, prints, card
function paperMat(col) { const c0 = col || P.paper; return cached(`paper${c0}`, () => new THREE.MeshStandardMaterial({ color: c0, roughness: .85 })); }
// leafMat: the fig's leaves, a little glossy
function leafMat() { return cached('leaf', () => new THREE.MeshStandardMaterial({ map: leafTex(), roughness: .45, side: THREE.DoubleSide })); }
// glassMat: window glass, almost invisible
function glassMat() { return cached('glass', () => new THREE.MeshStandardMaterial({ color: '#e2e8e6', transparent: true, opacity: .1, roughness: .05, depthWrite: false })); }
// glowMat(colour): opal glass lit from inside (a globe, a sconce); one per lamp: glow(m, k) turns it on
function glowMat(col) { const m = new THREE.MeshStandardMaterial({ color: '#fbf3e8', emissive: col || P.glow, emissiveIntensity: 0, roughness: .35 }); m.userData.glow = true; return m; }

const __geo = {};
const keep = (k, make) => __geo[k] || (__geo[k] = Object.assign(make(), {}), __geo[k].userData.shared = true, __geo[k]);
/** A geometry's UVs scaled (su, sv), so a texture laid in cm keeps its size on it. */
function cmUV(g, su, sv) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * (sv ?? su)); uv.needsUpdate = true; return g; }
// box(w, h, d, material): a plain block standing on y = 0, centred on x and z, its UVs in cm
function box(w, h, d, material) {
  const g = keep(`box${w}|${h}|${d}`, () => {
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]); }
    return g;
  });
  return new THREE.Mesh(g, material);
}
// rbox(w, h, d, r, material): a block standing on y = 0 with every edge rounded by r and smooth normals (upholstery,
// cushions, a hood, a soft-edged top); its UVs in cm
function rbox(w, h, d, r, material) {
  const R = Math.max(.05, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01));
  const g = keep(`rbox${w}|${h}|${d}|${R}`, () => {
    const seg = 4, n = seg * 2 + 1, base = new THREE.BoxGeometry(1, 1, 1, n, n, n), g = base.toNonIndexed(); base.dispose();
    const pos = g.attributes.position.array, nor = g.attributes.normal.array, uv = g.attributes.uv.array, half = .5 / n;
    const bx = w / 2 - R, by = h / 2 - R, bz = d / 2 - R, faceLen = pos.length / 6, v = new THREE.Vector3();
    for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2];
      v.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
      const px = bx * Math.sign(x) + v.x * R, py = by * Math.sign(y) + v.y * R + h / 2, pz = bz * Math.sign(z) + v.z * R;
      pos[i] = px; pos[i + 1] = py; pos[i + 2] = pz; nor[i] = v.x; nor[i + 1] = v.y; nor[i + 2] = v.z;
      const side = Math.floor(i / faceLen);
      if (side < 2) { uv[j] = pz; uv[j + 1] = py; } else if (side < 4) { uv[j] = px; uv[j + 1] = pz; } else { uv[j] = px; uv[j + 1] = py; }
    }
    g.attributes.position.needsUpdate = true;
    return g;
  });
  return new THREE.Mesh(g, material);
}
// cyl(r, h, material, segments, r2): an upright cylinder (or a taper to r2 at its top) standing on y = 0, UVs in cm
function cyl(r, h, material, seg, r2) {
  const g = keep(`cyl${r}|${h}|${seg || 32}|${r2 ?? r}`, () => { const g = new THREE.CylinderGeometry(r2 ?? r, r, h, seg || 32); g.translate(0, h / 2, 0); return cmUV(g, 2 * Math.PI * r, h); });
  return new THREE.Mesh(g, material);
}
// rod(points [[x, y, z], …], r, material, smooth): a tube through points (a frame, a leg, a lamp's arm, a cord); straight
// lengths with round joints, or one smooth curve when smooth
function rod(points, r, material, smooth) {
  const pts = points.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  if (smooth) {
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), len = curve.getLength();
    const g = new THREE.TubeGeometry(curve, Math.max(8, Math.round(len / 3)), r, 10, false);
    return new THREE.Mesh(cmUV(g, len, 2 * Math.PI * r), material);
  }
  const grp = new THREE.Group(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
    if (len < 1e-3) continue;
    const m = new THREE.Mesh(keep(`rod${r}|${len.toFixed(2)}`, () => cmUV(new THREE.CylinderGeometry(r, r, len, 12, 1, false).translate(0, len / 2, 0), 2 * Math.PI * r, len)), material);
    m.position.copy(a); m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); grp.add(m);
  }
  for (let i = 1; i < pts.length - 1; i++) { const j = new THREE.Mesh(keep(`joint${r}`, () => new THREE.SphereGeometry(r, 12, 8)), material); j.position.copy(pts[i]); grp.add(j); }
  return grp;
}
// lathe(profile [[r, y], …], material, segments): a turned shape round the vertical (a vase, a bowl, a cup), UVs in cm
function lathe(profile, material, seg) {
  const k = `lathe${JSON.stringify(profile)}|${seg || 48}`;
  const g = keep(k, () => { const rMax = Math.max(...profile.map(p => p[0])), h = Math.max(...profile.map(p => p[1])) - Math.min(...profile.map(p => p[1])); return cmUV(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg || 48), 2 * Math.PI * rMax, h || 1); });
  return new THREE.Mesh(g, material);
}
// pillow(w, h, t, material): a soft cushion standing upright (facing +z), its seams pinched thin and its middle full
function pillow(w, h, t, material) {
  const g = keep(`pillow${w}|${h}|${t}`, () => {
    const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position, uv = g.attributes.uv, e = .28;
    for (let i = 0; i < p.count; i++) {
      const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i), sp = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
      const x = sp(sx, e) * w / 2, y = sp(sy, e) * h / 2, f = Math.max(0, (1 - Math.pow(Math.abs(x) / (w / 2), 3)) * (1 - Math.pow(Math.abs(y) / (h / 2), 3)));
      p.setXYZ(i, x, y + h / 2, sz * t / 2 * (.18 + .82 * Math.sqrt(f)));
      uv.setXY(i, x, y);
    }
    g.computeVertexNormals();
    return g;
  });
  return new THREE.Mesh(g, material);
}
// drape(w, h, material, o): a sheer pleated curtain hanging from y = h down to y = 0, w wide along x, folds o.depth
// deep (default 7) every o.fold cm (default 16), facing +z; drapeSway(m, x.t, amount) lets it breathe
function drape(w, h, material, o) {
  const fold = o?.fold || 16, depth = o?.depth ?? 7, nx = Math.max(8, Math.round(w / 2.5)), ny = Math.max(6, Math.round(h / 20));
  const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + h / 2, k = x / fold * Math.PI * 2, flare = 1 + (1 - y / h) * .35;
    p.setXYZ(i, x, y, Math.sin(k) * depth / 2 * flare);
    uv.setXY(i, (x + w / 2) * 1.5, y);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.userData.flat = true; m.userData.drape = { w, h };
  return m;
}
/** A curtain breathing: its lower part sways a little on the ambient clock (amount 0 still, 1 a gentle draught). */
function drapeSway(m, t, amount) {
  const d = m.userData.drape; if (!d) return;
  const a = (amount ?? 1) * 2.2, p = m.geometry.attributes.position;
  if (!m.userData.rest) m.userData.rest = Float32Array.from(p.array);
  const rest = m.userData.rest;
  for (let i = 0; i < p.count; i++) {
    // (kept to 0 at the top row: a hair past the top would make the power NaN, and NaN spreads through the glow)
    const x = rest[i * 3], y = rest[i * 3 + 1], low = Math.pow(Math.max(0, 1 - y / d.h), 1.6);
    p.setZ(i, rest[i * 3 + 2] + Math.sin(t * 1.1 + x * .02) * a * low + Math.sin(t * .63 + x * .045 + 1.3) * a * .5 * low);
  }
  p.needsUpdate = true; m.geometry.computeVertexNormals();
}
// figLeaf(len): a fiddle-leaf, wide near its rounded tip and waisted below, cupped and bent back; its stalk at the origin, pointing +y
function figLeaf(len) {
  const g = keep(`figleaf${len}`, () => {
    const s = new THREE.Shape(), W = len * .62;
    s.moveTo(0, 0);
    s.bezierCurveTo(W * .18, len * .12, W * .32, len * .3, W * .3, len * .42);
    s.bezierCurveTo(W * .3, len * .55, W * .55, len * .68, W * .5, len * .84);
    s.bezierCurveTo(W * .45, len * .98, W * .1, len * 1.02, 0, len);
    s.bezierCurveTo(-W * .1, len * 1.02, -W * .45, len * .98, -W * .5, len * .84);
    s.bezierCurveTo(-W * .55, len * .68, -W * .3, len * .55, -W * .3, len * .42);
    s.bezierCurveTo(-W * .32, len * .3, -W * .18, len * .12, 0, 0);
    const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), u = y / len;
      p.setZ(i, -Math.pow(u, 2) * len * .22 + Math.pow(x / (W / 2), 2) * len * .06);
      uv.setXY(i, x / W + .5, u);
    }
    g.computeVertexNormals();
    return g;
  });
  const m = new THREE.Mesh(g, leafMat());
  return m;
}
// plume(len): a dried pampas plume on its stem, three crossed see-through cards; its foot at the origin, pointing +y
function plume(len) {
  const grp = new THREE.Group(), w = len * .34;
  const mat = cached('plume', () => new THREE.MeshStandardMaterial({ map: plumeTex(), alphaTest: .3, transparent: false, side: THREE.DoubleSide, roughness: .9, color: '#ffffff' }));
  const g = keep(`plume${len}`, () => new THREE.PlaneGeometry(w, len).translate(0, len / 2, 0));
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(g, mat); m.rotation.y = i * Math.PI / 3; m.userData.flat = true; grp.add(m); }
  return grp;
}
// books(n, seed): a stack of n books lying flat, covers in paper and warm greys, each a little turned
function books(n, seed) {
  const g = new THREE.Group(), r = rng(seed || 4), cols = [P.paper, '#d8cfc2', '#b9ad9e', '#8f857a', '#e9e2d6', '#c7b9a5'];
  let y = 0;
  for (let i = 0; i < n; i++) {
    const w = 22 + r() * 8, d = 16 + r() * 6, t = 1.8 + r() * 2.4, b = box(w, t, d, paperMat(cols[Math.floor(r() * cols.length)]));
    b.position.y = y; b.rotation.y = (r() - .5) * .25; g.add(b);
    const pages = box(w - 1, t - .6, d - .8, paperMat('#f4efe6')); pages.position.set(.6, y + .3, 0); pages.rotation.y = b.rotation.y; g.add(pages);
    y += t;
  }
  return g;
}
// lampLight(colour, reach): a warm point light, off until glow turns it on (reach in cm, 0 for no limit)
function lampLight(col, reach) { const l = new THREE.PointLight(col || P.glow, 0, reach ?? 700, 2); l.userData.lamp = true; return l; }
// garden(w, h): the sunlit garden outside a window, out of focus, as a bright backdrop facing +z
function garden(w, h) {
  const m = new THREE.Mesh(keep(`garden${w}|${h}`, () => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)),
    cached('garden', () => new THREE.MeshBasicMaterial({ map: gardenTex(), color: new THREE.Color(1.7, 1.62, 1.48) })));
  m.userData.flat = true; m.userData.backdrop = true;
  return m;
}

const clamp01 = k => Math.max(0, Math.min(1, k || 0));
/** k eased out and kept to 0..1. */
function ease(k) { const e = clamp01(k); return 1 - Math.pow(1 - e, 3); }
/** k eased in and out. */
function eio(k) { const e = clamp01(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
// settle(object, k, height, base): sinks onto the floor from `height` above (default 30) as k goes 0 → 1, with a soft
// squash as it lands; hidden at 0
function settle(o, k, h, base) {
  const e = clamp01(k); o.visible = e > .001;
  const fall = 1 - ease(Math.min(1, e / .78)), land = e > .78 ? Math.sin((e - .78) / .22 * Math.PI) * .03 : 0;
  o.position.y = (base || 0) + fall * (h ?? 30); o.scale.set(1 + land * .5, 1 - land, 1 + land * .5);
}
// rise(object, k): grows up out of the floor (a plant), narrow at first; hidden at 0
function rise(o, k) { const e = ease(k); o.visible = e > .001; o.scale.set(.55 + .45 * e, Math.max(.001, e), .55 + .45 * e); }
// unroll(object, k, depth): a rug rolling out along +z from its far edge (its depth in cm); hidden at 0
function unroll(o, k, d) { const e = eio(k); o.visible = e > .001; o.scale.z = Math.max(.001, e); o.position.z = -(1 - e) * (d || 200) / 2; }
// lower(object, k, height, base): comes down on its cord from `height` above (a pendant) as k goes 0 → 1
function lower(o, k, h, base) { o.position.y = (base || 0) + (1 - eio(k)) * (h ?? 60); }
// slideIn(object, k, [dx, dy, dz], from [x, y, z]): slides in by [dx, dy, dz] as k goes 0 → 1, eased; hidden at 0
function slideIn(o, k, d, from) { const e = eio(k), f = from || [0, 0, 0]; o.visible = clamp01(k) > .001; o.position.set(f[0] + d[0] * (e - 1), f[1] + d[1] * (e - 1), f[2] + d[2] * (e - 1)); }
// glow(material, k, light, strength): a lamp coming on as k goes 0 → 1: its opal glows and its light (if given) brightens
function glow(m, k, light, strength) {
  const e = eio(k) * TUNE.lamps * (strength ?? 1);
  if (m) m.emissiveIntensity = e * 5;
  if (light) light.intensity = e * 2.6e4;
}
// leafSway(object, t, amount, seed): a plant's leaves or a plume breathing on the ambient clock (a turn of a degree or two)
function leafSway(o, t, amount, seed) { const a = (amount ?? 1) * .025, s = seed || 0; o.rotation.z = Math.sin(t * .9 + s) * a; o.rotation.x = Math.sin(t * .7 + s * 1.7) * a * .6; }

// setup: the sun through the windows, the window's fill, the room's bounce as an environment, a sky fill and a ground
// far below for things shown on their own
const __light = { sun: null };
function __sunDir(yaw, pitch) { const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180; return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)); }
function setup(scene, renderer) {
  renderer.toneMapping = THREE.NoToneMapping;   // the look tones the picture itself (render)
  scene.background = new THREE.Color(P.sky);
  // the environment: a warm room, its floor oak, its windows bright on the back and right, as the light bounces
  const env = new THREE.Scene(), add = (geo, col, k, at, rot) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...at); if (rot) m.rotation.set(...rot); env.add(m); };
  // (the capture is taken from the origin, so the room is laid round it: its floor below, its ceiling above)
  add(new THREE.BoxGeometry(90, 28, 66), P.bounce, .78, [0, 2, 0]);
  add(new THREE.PlaneGeometry(90, 66), '#d2bfa6', .55, [0, -11.9, 0], [-Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(90, 66), P.ceiling, .95, [0, 15.9, 0], [Math.PI / 2, 0, 0]);
  add(new THREE.PlaneGeometry(34, 24), P.daylight, TUNE.windowEnv, [24, 2, -32.9], [0, 0, 0]);
  add(new THREE.PlaneGeometry(14, 24), P.daylight, TUNE.windowEnv, [44.9, 2, -22], [0, -Math.PI / 2, 0]);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(env, .03).texture; pm.dispose();
  scene.environmentIntensity = TUNE.env;
  // the sun, through the windows
  const sun = new THREE.DirectionalLight(TUNE.sunColor, TUNE.sun), dir = __sunDir(TUNE.sunYaw, TUNE.sunPitch);
  sun.position.copy(dir).multiplyScalar(1800); sun.target.position.set(0, 0, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -900; s.right = 900; s.top = 900; s.bottom = -900; s.near = 100; s.far = 4200;
  sun.shadow.bias = -.0002; sun.shadow.normalBias = 1.2; sun.shadow.radius = 5;
  scene.add(sun); scene.add(sun.target); __light.sun = sun;
  // the window's daylight, soft and shadowless, from the same side but lower
  const fill = new THREE.DirectionalLight(P.daylight, TUNE.fill); fill.position.copy(__sunDir(TUNE.sunYaw + 18, 12)).multiplyScalar(1500); scene.add(fill);
  scene.add(new THREE.HemisphereLight(P.sky, P.floor, TUNE.hemi));
  // a ground far below, for a thing shown on its own (the room's floor covers it)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), new THREE.MeshStandardMaterial({ color: P.ground, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -6; ground.receiveShadow = true; ground.userData.flat = true; ground.userData.ground = true;
  scene.add(ground);
}

// render: the picture in passes, all in the look's own code: (1) each surface's normal and its distance from the camera;
// (2) the picture itself in high range, its shadows drawn once; (3) ambient occlusion from (1), at half size, blurred
// without crossing edges; (4) the glow of what is brighter than white (lamps, the garden), blurred; (5) the frame:
// occlusion, glow, exposure, a filmic tone curve, warmth, contrast, a lift of the darks, the vignette.
let __pp = null;
const __vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function __quad(uniforms, fragmentShader) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: __vs, fragmentShader, depthTest: false, depthWrite: false }));
  m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return { m, s, u: m.material.uniforms };
}
function __post(renderer) {
  const v = renderer.getDrawingBufferSize(new THREE.Vector2()), w = v.x, h = v.y;
  if (__pp && __pp.w === w && __pp.h === h) return __pp;
  if (__pp) for (const t of __pp.targets) t.dispose();
  const half = { type: THREE.HalfFloatType }, hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1);
  const color = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType });
  const nd = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType }); nd.depthTexture = new THREE.DepthTexture(w, h); nd.depthTexture.type = THREE.FloatType;
  const ao = new THREE.WebGLRenderTarget(hw, hh, half), aoB = new THREE.WebGLRenderTarget(hw, hh, half);
  const bw = Math.max(1, Math.min(720, w >> 2)), bh = Math.max(1, Math.round(bw * h / w));
  const bright = new THREE.WebGLRenderTarget(bw, bh, half), blurA = new THREE.WebGLRenderTarget(bw, bh, half), blurB = new THREE.WebGLRenderTarget(bw, bh, half);
  const normals = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 vView;\n#include <common>\nvoid main() {\n#include <begin_vertex>\n#include <project_vertex>\nvView = mvPosition.xyz;\n}',
    fragmentShader: 'varying vec3 vView;\nvoid main() { vec3 n = normalize(cross(dFdx(vView), dFdy(vView))); gl_FragColor = vec4(n * .5 + .5, -vView.z); }',
  });
  const aoQ = __quad({ tND: { value: nd.texture }, tanHalf: { value: .4 }, aspect: { value: w / h }, radius: { value: 26 }, ortho: { value: 0 }, span: { value: 1 } }, `
    uniform sampler2D tND; uniform float tanHalf, aspect, radius, ortho, span; varying vec2 vUv;
    vec3 viewPos(vec2 uv, float z) { vec2 n = uv * 2.0 - 1.0; return ortho > .5 ? vec3(n.x * span * .5 * aspect, n.y * span * .5, -z) : vec3(n.x * z * tanHalf * aspect, n.y * z * tanHalf, -z); }
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      vec4 c = texture2D(tND, vUv);
      if (c.a <= 0.0) { gl_FragColor = vec4(1.0); return; }
      vec3 P = viewPos(vUv, c.a), N = normalize(c.rgb * 2.0 - 1.0);
      float rs = min(.2, ortho > .5 ? radius / span : radius / (c.a * tanHalf * 2.0)), rot = ign(gl_FragCoord.xy) * 6.2831, occ = 0.0;
      for (int i = 0; i < 16; i++) {
        float f = (float(i) + .5) / 16.0, a = float(i) * 2.39996 + rot;
        vec2 uv = vUv + vec2(cos(a) / aspect, sin(a)) * rs * sqrt(f);
        vec4 s = texture2D(tND, uv);
        if (s.a <= 0.0) continue;
        vec3 d = viewPos(uv, s.a) - P; float dd = dot(d, d);
        occ += max(0.0, 1.0 - dd / (radius * radius)) * max(0.0, dot(d, N) * inversesqrt(dd + 1e-4) - .08);
      }
      gl_FragColor = vec4(vec3(clamp(1.0 - occ / 16.0 * 2.2, 0.0, 1.0)), 1.0);
    }`);
  const aoBlur = __quad({ tAO: { value: null }, tND: { value: nd.texture }, dir: { value: new THREE.Vector2() } }, `
    uniform sampler2D tAO, tND; uniform vec2 dir; varying vec2 vUv;
    void main() {
      float d0 = texture2D(tND, vUv).a, sum = 0.0, ws = 0.0;
      for (int i = -4; i <= 4; i++) {
        vec2 uv = vUv + dir * float(i); float d = texture2D(tND, uv).a;
        float w = exp(-float(i * i) / 10.0) * exp(-abs(d - d0) / (d0 * .03 + .5));
        sum += texture2D(tAO, uv).r * w; ws += w;
      }
      gl_FragColor = vec4(vec3(sum / max(ws, 1e-4)), 1.0);
    }`);
  const brightQ = __quad({ tColor: { value: color.texture }, texel: { value: new THREE.Vector2(1 / w, 1 / h) }, threshold: { value: 1.2 } }, `
    uniform sampler2D tColor; uniform vec2 texel; uniform float threshold; varying vec2 vUv;
    void main() {
      vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i - (i / 2) * 2) - .5, float(i / 2) - .5) * texel * 2.0; c += texture2D(tColor, vUv + o).rgb; }
      c /= 4.0;
      // a pixel a component left NaN or infinite must not spread through the blur
      if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
      float l = dot(c, vec3(.2126, .7152, .0722));
      gl_FragColor = vec4(c * max(0.0, l - threshold) / max(l, 1e-4), 1.0);
    }`);
  const blur = __quad({ tMap: { value: null }, dir: { value: new THREE.Vector2() } }, `
    uniform sampler2D tMap; uniform vec2 dir; varying vec2 vUv;
    void main() {
      vec3 b = texture2D(tMap, vUv).rgb * .2270;
      b += (texture2D(tMap, vUv + dir * 1.3846).rgb + texture2D(tMap, vUv - dir * 1.3846).rgb) * .3162;
      b += (texture2D(tMap, vUv + dir * 3.2308).rgb + texture2D(tMap, vUv - dir * 3.2308).rgb) * .0703;
      gl_FragColor = vec4(b, 1.0);
    }`);
  const final = __quad({ tColor: { value: color.texture }, tAO: { value: aoB.texture }, tBloom: { value: blurB.texture }, aspect: { value: w / h },
    exposure: { value: 1 }, aoAmt: { value: .85 }, bloomAmt: { value: .3 }, warmth: { value: .03 }, contrast: { value: 1.05 }, lift: { value: .01 }, sat: { value: 1 }, vignette: { value: .2 } }, `
    uniform sampler2D tColor, tAO, tBloom; uniform float aspect, exposure, aoAmt, bloomAmt, warmth, contrast, lift, sat, vignette; varying vec2 vUv;
    vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
    void main() {
      vec3 c = texture2D(tColor, vUv).rgb;
      if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
      c *= mix(1.0, texture2D(tAO, vUv).r, aoAmt);
      c += texture2D(tBloom, vUv).rgb * bloomAmt;
      c *= exposure * .62 * vec3(1.0 + warmth, 1.0, 1.0 - warmth * 1.4);
      c = aces(c);
      float l = dot(c, vec3(.2126, .7152, .0722));
      c = mix(vec3(l), c, sat);
      c = clamp((c - .5) * contrast + .5, 0.0, 1.0);
      c = c * (1.0 - lift) + lift;
      vec2 q = (vUv - .5) * vec2(min(aspect, 1.0), min(1.0 / aspect, 1.0)) * 1.6;
      c *= 1.0 - vignette * dot(q, q);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);
  __pp = { w, h, hw, hh, bw, bh, color, nd, ao, aoB, bright, blurA, blurB, normals, aoQ, aoBlur, brightQ, blur, final, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), targets: [color, nd, ao, aoB, bright, blurA, blurB] };
  return __pp;
}
// what a surface pass leaves out: see-through and cut-out parts, glows, backdrops, lights' own meshes
function __solid(o) {
  const m = Array.isArray(o.material) ? o.material[0] : o.material;
  return !!m && !m.transparent && !(m.alphaTest > 0) && !m.userData.glow && !o.userData.flat && !o.userData.backdrop;
}
function render(renderer, scene, camera) {
  const pp = __post(renderer), hidden = [];
  // the sun keeps the look's settings (a turn of TUNE)
  if (__light.sun) { __light.sun.intensity = TUNE.sun; __light.sun.color.set(TUNE.sunColor); __light.sun.position.copy(__sunDir(TUNE.sunYaw, TUNE.sunPitch)).multiplyScalar(1800); }
  scene.environmentIntensity = TUNE.env;
  const bg = scene.background, auto = renderer.autoClear;
  // 1. normals and distance, solid surfaces only
  scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isLine) && !__solid(o)) hidden.push(o); });
  for (const o of hidden) o.visible = false;
  renderer.shadowMap.autoUpdate = false;
  scene.overrideMaterial = pp.normals; scene.background = null;
  renderer.setRenderTarget(pp.nd); renderer.setClearColor(0x8080ff, 0); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = null; scene.background = bg;
  for (const o of hidden) o.visible = true;
  // 2. the picture, its shadows drawn now
  renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(pp.color); renderer.setClearColor(P.sky, 1); renderer.clear(); renderer.render(scene, camera);
  // 3. ambient occlusion at half size, blurred along both axes without crossing edges
  const ortho = !!camera.isOrthographicCamera, A = pp.aoQ.u;
  A.tanHalf.value = ortho ? 0 : Math.tan(camera.fov * Math.PI / 360); A.aspect.value = pp.w / pp.h; A.radius.value = TUNE.aoRadius;
  A.ortho.value = ortho ? 1 : 0; A.span.value = ortho ? (camera.top - camera.bottom) / camera.zoom : 1;
  renderer.setRenderTarget(pp.ao); renderer.render(pp.aoQ.s, pp.cam);
  for (const [src, dst, dx, dy] of [[pp.ao, pp.aoB, 1, 0], [pp.aoB, pp.ao, 0, 1], [pp.ao, pp.aoB, 1, 0]]) {
    pp.aoBlur.u.tAO.value = src.texture; pp.aoBlur.u.dir.value.set(dx * 1.5 / pp.hw, dy * 1.5 / pp.hh);
    renderer.setRenderTarget(dst); renderer.render(pp.aoBlur.s, pp.cam);
  }
  // 4. the glow of what is brighter than white, blurred twice each way
  pp.brightQ.u.threshold.value = TUNE.bloomThreshold;
  renderer.setRenderTarget(pp.bright); renderer.render(pp.brightQ.s, pp.cam);
  let src = pp.bright;
  for (let i = 0; i < 2; i++) for (const [dst, dx, dy] of [[pp.blurA, 1, 0], [pp.blurB, 0, 1]]) {
    pp.blur.u.tMap.value = src.texture; pp.blur.u.dir.value.set(dx * (1 + i * 1.5) / pp.bw, dy * (1 + i * 1.5) / pp.bh);
    renderer.setRenderTarget(dst); renderer.render(pp.blur.s, pp.cam); src = dst;
  }
  // 5. the frame, to the canvas
  const F = pp.final.u;
  F.tAO.value = pp.aoB.texture; F.tBloom.value = pp.blurB.texture; F.aspect.value = pp.w / pp.h;
  F.exposure.value = TUNE.exposure; F.aoAmt.value = TUNE.ao; F.bloomAmt.value = TUNE.bloom; F.warmth.value = TUNE.warmth;
  F.contrast.value = TUNE.contrast; F.lift.value = TUNE.lift; F.sat.value = TUNE.saturation; F.vignette.value = TUNE.vignette;
  renderer.setRenderTarget(null); renderer.render(pp.final.s, pp.cam);
  renderer.autoClear = auto;
}
