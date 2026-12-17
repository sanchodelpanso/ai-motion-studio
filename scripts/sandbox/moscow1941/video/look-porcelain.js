// Porcelain and oak (docs/sandbox/moscow-1941/art-direction-2.md): the finish over the Cardboard look. Smooth edges (drawn 1.6 times larger and
// scaled down), a broad soft key from the upper left, a pale room, true colours (neutral tone mapping). Runs after the look's code; render() replaces the look's.
Object.assign(TUNE, { grain: .004, vignette: .055, key: 1.74, keyColor: '#fffaf2', keyYaw: -40, keyPitch: 52, hemi: .96, sky: '#f4f6f8', ground: '#d8d3c8', rim: .28, rimColor: '#e2ebf6', exposure: 1.01, shadowSoft: 9, ao: .85, bloom: .16, bloomThreshold: 1.02, bloomRadius: .55 });
const POR = { cream: '#e6dac1', sea: '#5f7b89', ger: '#8b8a79', hatch: '#5f5e52', west: '#a9ba92', pill: '#35362f', pillInk: '#f1ead8', cyan: '#169db2', gold: '#e9b437', amber: '#f0a42a', red: '#b8453a', oak: '#c19e73', walnut: '#4a3122', brass: '#bd9455', coal: '#3a3c40', taupe: '#8f8677', brick: '#a8665a', slate: '#71859a', ink: '#4a4947', pine: '#7c9a80', leaf: '#90ab8a' };
const clay = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .82, ...o });
const brassy = (o = {}) => new THREE.MeshStandardMaterial({ color: POR.brass, metalness: .78, roughness: .36, envMapIntensity: 2.4, ...o });
function oakTex() {                                                          // long straight grain, light
  if (__tex.oak) return __tex.oak; const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const g = cv.getContext('2d'), r = rng(12); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 900; i++) { const v = 170 + r() * 85 | 0, y = r() * 256; g.strokeStyle = `rgba(${v},${v - 6},${v - 14},.22)`; g.lineWidth = .6 + r() * 1.8; g.beginPath(); g.moveTo(-10, y); g.bezierCurveTo(300, y + r() * 8 - 4, 700, y + r() * 8 - 4, 1034, y + r() * 6 - 3); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return __tex.oak = t;
}
const oakMat = (color = POR.oak, rep = [1, 1]) => { const t = oakTex().clone(); t.repeat.set(...rep); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color, map: t, roughness: .6 }); };
let __env = null, __dof = null, __comp2 = null, __size2 = [0, 0], __p2 = {};
function render(renderer, scene, camera) {
  renderer.toneMapping = THREE.NeutralToneMapping; TUNE.keyPitch = STAGE.keyPitch ?? 52; TUNE.keyYaw = STAGE.keyYaw ?? -40; const half = __aim(camera);
  if (!__env) { const g = new THREE.PMREMGenerator(renderer); __env = g.fromScene(new ADD.RoomEnvironment(), .04).texture; g.dispose(); }
  scene.environment = __env; scene.environmentIntensity = .34 * STAGE.hemi;
  __S.hemi.intensity = TUNE.hemi * STAGE.hemi; renderer.localClippingEnabled = true; renderer.toneMappingExposure = TUNE.exposure * STAGE.exposure;
  if (STAGE.bg) { if (scene.background?.isColor) scene.background.set(STAGE.bg); else scene.background = new THREE.Color(STAGE.bg); }
  const size = renderer.getSize(new THREE.Vector2()).multiplyScalar(1.6).round();
  if (!__comp2 || __size2[0] !== size.x || __size2[1] !== size.y) {
    __comp2?.dispose?.();
    const c = __comp2 = new ADD.EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 0 })); c.setPixelRatio(1); c.setSize(size.x, size.y);
    c.addPass(__p2.rp = new ADD.RenderPass(scene, camera)); c.addPass(__p2.ao = new ADD.GTAOPass(scene, camera, size.x, size.y)); c.addPass(new ADD.UnrealBloomPass(new THREE.Vector2(size.x, size.y), TUNE.bloom, TUNE.bloomRadius, TUNE.bloomThreshold));
    // the lens: sharp across the middle of the table, soft towards its far edge and at the very front (a disc of 22 taps)
    c.addPass(__p2.lens = new ADD.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uFar: { value: 0 }, uNear: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uFar, uNear; varying vec2 vUv;
        void main(){ float f = smoothstep(.6, 1.02, vUv.y), n = smoothstep(.17, -.02, vUv.y), r = f * f * uFar + n * uNear; vec4 c = texture2D(tDiffuse, vUv); if (r > .4) { float w = 1.0; for (int i = 0; i < 22; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 22.0); c += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * q * r * uPx); w += 1.0; } c /= w; } gl_FragColor = c; }`,
    }));
    c.addPass(__p2.fin = new ADD.ShaderPass({
      uniforms: { tDiffuse: { value: null }, uV: { value: 0 }, uG: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uV, uG; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = (vUv - vec2(.5, .53)) * vec2(1.0, .85); float v = smoothstep(.72, .16, length(d));
          c.rgb *= mix(vec3(1.0 - uV), vec3(1.0), v); c.rgb += (h(vUv * 1000.0) - .5) * uG; gl_FragColor = c; }`,
    }));
    c.addPass(new ADD.OutputPass()); __size2 = [size.x, size.y];
  }
  __p2.rp.scene = __p2.ao.scene = scene; __p2.rp.camera = __p2.ao.camera = camera;
  const r = Math.max(6, Math.min(60, 45 * half / 900)); __p2.ao.updateGtaoMaterial({ radius: r, distanceExponent: 1.3, thickness: r * 1.4, scale: 1.1, samples: 16 }); __p2.ao.blendIntensity = TUNE.ao * (STAGE.ao ?? 1); if (__p2.ao.normalMaterial) __p2.ao.normalMaterial.clippingPlanes = STAGE.cut ?? null;
  __p2.lens.uniforms.uPx.value.set(1 / size.x, 1 / size.y); __p2.lens.uniforms.uFar.value = 13 * (STAGE.lens ?? 1) * size.y / 1440; __p2.lens.uniforms.uNear.value = 9 * (STAGE.near ?? 1) * size.y / 1440;
  __p2.fin.uniforms.uV.value = TUNE.vignette; __p2.fin.uniforms.uG.value = TUNE.grain; __comp2.render();
}

// ---- lettering. Names: tracked sans capitals in dark grey, straight on the map. Data: a porcelain plate with a thin brass line.
const CAPS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif', NUMS = CAPS;
function __sheet(w, h, lean, px, draw, o) {
  const cv = document.createElement('canvas'); cv.height = px; cv.width = Math.round(px * w / h); const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let last = null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: o.over === false, toneMapped: false })), q = new THREE.Group(); m.renderOrder = 30; m.isLine = true; m.position.set(0, h / 2 * Math.cos(lean), -h / 2 * Math.sin(lean)); m.rotation.x = -lean; q.add(m);
  q.userData.text = L => { const k = JSON.stringify(L); if (k === last) return; last = k; g.clearRect(0, 0, cv.width, cv.height); draw(g, cv.width, cv.height, L[0]); t.needsUpdate = true; }; q.userData.mat = m.material; q.userData.userFree = true; return q;
}
function __shade(g, x, y, w, h, r, blur, a) { g.save(); g.shadowColor = `rgba(58,50,40,${a})`; g.shadowBlur = blur; g.shadowOffsetX = blur * .35; g.shadowOffsetY = blur * .55; g.fillStyle = '#efeadf'; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); }
// label(text, cap height in units): a name, centred on its origin; o: lean, ink, track, weight, plate (on its own small plate)
function label(text, cap, o = {}) {
  const track = o.track ?? .1, lean = o.lean ?? .72, px = 96, pad = px * (o.plate ? 1.05 : .8), c = document.createElement('canvas').getContext('2d'); c.font = `${o.weight ?? 600} ${px}px ${CAPS}`; let tw = 0; for (const x of text) tw += c.measureText(x).width + px * track; tw -= px * track; const u = cap / (px * .71), W = (tw + pad * 2) * u, H = px * 2.2 * u;
  const q = __sheet(W, H, lean, Math.round(px * 2.2), (g, w, h) => { if (o.pill) { g.save(); g.shadowColor = 'rgba(20,16,10,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = o.pill === true ? POR.pill : o.pill; g.beginPath(); g.roundRect(px * .3, px * .3, w - px * .6, h - px * .62, px * .26); g.fill(); g.restore(); g.strokeStyle = 'rgba(241,234,216,.28)'; g.lineWidth = 3; g.beginPath(); g.roundRect(px * .3 + 6, px * .3 + 6, w - px * .6 - 12, h - px * .62 - 12, px * .2); g.stroke(); } else if (o.plate) { __shade(g, px * .3, px * .22, w - px * .6, h - px * .56, 9, 16, .38); g.strokeStyle = POR.brass; g.lineWidth = 3; g.strokeRect(px * .4, px * .32, w - px * .8, h - px * .76); } g.font = `${o.weight ?? 600} ${px}px ${CAPS}`; g.textBaseline = 'alphabetic'; let x = pad; for (const s of text) { if (!o.plate && !o.pill && o.halo !== false) { g.save(); g.shadowColor = o.halo ?? 'rgba(240,236,226,.95)'; g.shadowBlur = 18; g.fillStyle = o.halo ?? 'rgba(240,236,226,.9)'; g.fillText(s, x, h * .5 + px * .355); g.restore(); } x += g.measureText(s).width + px * track; } x = pad; for (const s of text) { g.fillStyle = o.ink ?? (o.pill ? POR.pillInk : POR.ink); g.fillText(s, x, h * (o.plate || o.pill ? .485 : .5) + px * .355); x += g.measureText(s).width + px * track; } }, o);
  q.userData.text([text]); q.userData.w = W; q.children[0].position.set(0, 0, 0); return q;
}
// readout(w, h, text): data on the plate; digits and spaces take one cell, so a running number stands still
function readout(w, h, text, o = {}) {
  const q = __sheet(w, h, o.lean ?? .75, 224, (g, W, H, s) => {
    const m = H * .1; if (o.dark) { g.save(); g.shadowColor = 'rgba(20,16,10,.5)'; g.shadowBlur = 20; g.shadowOffsetY = 8; g.fillStyle = POR.pill; g.beginPath(); g.roundRect(m, m * .7, W - 2 * m, H - 2.3 * m, H * .14); g.fill(); g.restore(); g.strokeStyle = 'rgba(241,234,216,.3)'; g.lineWidth = 3; g.beginPath(); g.roundRect(m + 9, m * .7 + 9, W - 2 * m - 18, H - 2.3 * m - 18, H * .11); g.stroke(); } else { __shade(g, m, m * .7, W - 2 * m, H - 2.3 * m, 8, 20, .42); g.strokeStyle = POR.brass; g.lineWidth = 3.4; g.strokeRect(m + 11, m * .7 + 11, W - 2 * m - 22, H - 2.3 * m - 22); }
    const f = H * (o.size ?? .42), cy = m * .7 + (H - 2.3 * m) / 2; g.font = `600 ${f}px ${NUMS}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = o.ink ?? (o.dark ? POR.pillInk : POR.ink); const cell = g.measureText('0').width * 1.04, wd = c => c === ' ' ? cell * .55 : c === ',' ? cell * .46 : c === '\u2007' ? cell : /[0-9]/.test(c) ? cell : g.measureText(c).width + f * .075; let tw = 0; for (const c of s) tw += wd(c); const room = W - 2 * m - 60, k0 = Math.min(1, room / tw); g.save(); g.translate(W / 2, cy + f * .355 * k0); g.scale(k0, k0); let x = -tw / 2; for (const c of s) { const k = wd(c); if (c !== '\u2007') g.fillText(c, x + k / 2, 0); x += k; } g.restore();
  }, o); q.userData.text([text]); return q;
}
// callout(lines, cap): a dark tag of one or more lines, the first larger; a line is text or [text, colour]. Text changes with q.userData.text([lines]).
function callout(lines, cap, o = {}) {
  const px = 96, F = i => i ? .74 : 1, c = document.createElement('canvas').getContext('2d'), tr = .07, wid = (t, f, wt) => { c.font = `${wt} ${px * f}px ${CAPS}`; let w = 0; for (const ch of t) w += c.measureText(ch).width + px * f * tr; return w - px * f * tr; };
  const T = l => Array.isArray(l) ? l[0] : l, max = o.width ?? Math.max(...lines.map((l, i) => wid(T(l), F(i), i ? 600 : 700))), pad = px * .62, lh = i => px * F(i) * 1.42, Hp = pad * 1.5 + lines.reduce((a, _, i) => a + lh(i), 0), Wp = max + pad * 2.2, u = cap / (px * .71);
  const q = __sheet(Wp * u, Hp * u, o.lean ?? .72, Math.round(Hp), (g, w, h, L) => {
    const s = h / Hp; g.save(); g.scale(s, s); g.save(); g.shadowColor = 'rgba(20,16,10,.5)'; g.shadowBlur = 18; g.shadowOffsetY = 7; g.fillStyle = o.bg ?? POR.pill; g.beginPath(); g.roundRect(8, 8, Wp - 16, Hp - 16, px * .22); g.fill(); g.restore();
    if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 7; g.beginPath(); g.roundRect(12, 12, Wp - 24, Hp - 24, px * .19); g.stroke(); }
    let y = pad * .82; L.forEach((l, i) => { const f = F(i), wt = i ? 600 : 700; y += lh(i); g.font = `${wt} ${px * f}px ${CAPS}`; g.fillStyle = Array.isArray(l) ? l[1] : (i ? 'rgba(241,234,216,.82)' : POR.pillInk); let x = o.left ? pad * 1.1 : (Wp - wid(T(l), f, wt)) / 2; for (const ch of T(l)) { g.fillText(ch, x, y - px * f * .36); x += g.measureText(ch).width + px * f * tr; } }); g.restore();
  }, o);
  q.userData.text([lines]); q.userData.w = Wp * u; q.userData.h = Hp * u; return q;
}
