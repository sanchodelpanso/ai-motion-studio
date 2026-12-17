// The war table's own finish over the Cardboard look: smooth edges (drawn 1.6 times larger and scaled down: MSAA here drops a frame now and then), a soft room reflection for the painted models,
// warm lamp against cool fill, little grain. Runs after the look's code; render() replaces the look's.
Object.assign(TUNE, { grain: .005, vignette: .14, key: 2.0, keyColor: '#ffe2bd', keyYaw: -38, keyPitch: 46, hemi: .62, sky: '#b9c8e0', ground: '#4b3f38', rim: .7, rimColor: '#a9c4ff', exposure: 1.06, shadowSoft: 7, ao: 1, bloom: .42, bloomThreshold: 1.15, bloomRadius: .6 });
let __env = null, __dof = null, __comp2 = null, __size2 = [0, 0], __p2 = {};
function render(renderer, scene, camera) {
  TUNE.keyPitch = STAGE.keyPitch ?? 46; TUNE.keyYaw = STAGE.keyYaw ?? -38; const half = __aim(camera);
  if (!__env) { const g = new THREE.PMREMGenerator(renderer); __env = g.fromScene(new ADD.RoomEnvironment(), .04).texture; g.dispose(); }
  scene.environment = __env; scene.environmentIntensity = .3 * STAGE.hemi;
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
          c.rgb *= mix(vec3(1.0 - uV) * vec3(.9, .97, 1.12), vec3(1.06, 1.02, .97), v); c.rgb += (h(vUv * 1000.0) - .5) * uG; gl_FragColor = c; }`,
    }));
    c.addPass(new ADD.OutputPass()); __size2 = [size.x, size.y];
  }
  __p2.rp.scene = __p2.ao.scene = scene; __p2.rp.camera = __p2.ao.camera = camera;
  const r = Math.max(6, Math.min(60, 45 * half / 900)); __p2.ao.updateGtaoMaterial({ radius: r, distanceExponent: 1.3, thickness: r * 1.4, scale: 1.1, samples: 16 }); __p2.ao.blendIntensity = TUNE.ao * (STAGE.ao ?? 1);
  __p2.lens.uniforms.uPx.value.set(1 / size.x, 1 / size.y); __p2.lens.uniforms.uFar.value = 13 * (STAGE.lens ?? 1) * size.y / 1440; __p2.lens.uniforms.uNear.value = 9 * (STAGE.near ?? 1) * size.y / 1440;
  __p2.fin.uniforms.uV.value = TUNE.vignette; __p2.fin.uniforms.uG.value = TUNE.grain; __comp2.render();
}

// ---- lettering. City names: tracked capitals with a soft shadow and no box, leaning to face the camera. Numbers and dates:
// a condensed bold face, every character in a cell of one width (nothing jitters), on a thin strip of smoked glass.
const CAPS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif', NUMS = '"DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif';
function __sheet(w, h, lean, px, draw, o) {
  const cv = document.createElement('canvas'); cv.height = px; cv.width = Math.round(px * w / h); const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; let last = null;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: o.over === false, toneMapped: false })), q = new THREE.Group(); m.renderOrder = 30; m.isLine = true; m.position.set(0, h / 2 * Math.cos(lean), -h / 2 * Math.sin(lean)); m.rotation.x = -lean; q.add(m);
  q.userData.text = L => { const k = JSON.stringify(L); if (k === last) return; last = k; g.clearRect(0, 0, cv.width, cv.height); draw(g, cv.width, cv.height, L[0]); t.needsUpdate = true; }; q.userData.mat = m.material; q.userData.userFree = true; return q;
}
// label(text, cap height in units): a name, centred on its origin; o: lean, ink, track, weight, leader (a hair line from the words up to what they name, units)
function label(text, cap, o = {}) {
  const track = o.track ?? .2, lean = o.lean ?? .72, px = 96, pad = px * .8, c = document.createElement('canvas').getContext('2d'); c.font = `${o.weight ?? 600} ${px}px ${CAPS}`; let tw = 0; for (const x of text) tw += c.measureText(x).width + px * track; tw -= px * track; const u = cap / (px * .71), W = (tw + pad * 2) * u, H = px * 2 * u;
  const q = __sheet(W, H, lean, px * 2, (g, w, h) => { for (const pass of [0, 1]) { g.font = `${o.weight ?? 600} ${px}px ${CAPS}`; g.textBaseline = 'alphabetic'; g.fillStyle = pass ? o.ink ?? '#efe9da' : 'rgba(8,10,13,.9)'; g.shadowColor = 'rgba(6,8,11,.95)'; g.shadowBlur = pass ? 0 : 26; g.shadowOffsetY = pass ? 0 : 4; let x = pad; for (const s of text) { g.fillText(s, x, h * .5 + px * .355); if (!pass) g.fillText(s, x, h * .5 + px * .355); x += g.measureText(s).width + px * track; } } }, o);
  q.userData.text([text]); q.userData.w = W; q.children[0].position.set(0, 0, 0); return q;
}
// readout(w, h, text): data on smoked glass; digits and spaces take one cell, so a running number stands still
function readout(w, h, text, o = {}) {
  const q = __sheet(w, h, o.lean ?? .75, 192, (g, W, H, s) => {
    const r = H * .12; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, r); g.fillStyle = 'rgba(14,19,24,.5)'; g.fill(); g.strokeStyle = 'rgba(226,232,240,.34)'; g.lineWidth = 2; g.stroke();
    let f = H * (o.size ?? .78); g.font = `700 ${f}px ${NUMS}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = o.ink ?? '#f2eddf'; const cell = g.measureText('0').width * 1.1, wd = c => c === ' ' ? cell * .62 : c === ',' ? cell * .5 : c === '\u2007' ? cell : /[0-9]/.test(c) ? cell : g.measureText(c).width + f * .07; let tw = 0; for (const c of s) tw += wd(c); if (tw > W * .9) { g.save(); g.translate(W / 2, H / 2); g.scale(W * .9 / tw, W * .9 / tw); g.translate(-W / 2, -H / 2); } const shrunk = tw > W * .9; let x = (W - tw) / 2; for (const c of s) { const k = wd(c); if (c !== '\u2007') g.fillText(c, x + k / 2, H * .5 + f * .345); x += k; } if (shrunk) g.restore();
  }, o); q.userData.text([text]); return q;
}
