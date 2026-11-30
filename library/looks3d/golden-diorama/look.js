/* RECIPE — Golden Hour Diorama (3D): the aperture lesson's v2 look (showcases/photography/v2/README.md).
   A toy diorama at golden hour, lit and baked in Blender (showcases/photography/v2/diorama.py) and drawn here with no
   live lights: its surfaces carry baked light maps (MeshLambertMaterial: their own texture × the light, plus a window's
   glow), the glossy toys add live reflections of the sunset sky (golden(), a specular-only environment), a warm haze
   thickens toward the mountains, and the sunset sky stands behind (setSky). The lens, built in code, is lit only by its
   environment: a dark studio with a soft top box, a cool fill and a warm sun streak from the sun's side.
   Units: 1 unit = 1 mm; y is up, the floor is y = 0.
   FX, set by a part from its channels (lensfx): blur 0 (sharp) … 1 (the most); focus, mm from the camera to what is
   sharp; exposure, a multiplier; coc, the largest circle of confusion (at blur 1, far behind the focus) as a fraction of
   the picture's width; blades, the iris's turn (radians) and round, how round it is (wide open, 0 … 1); lights, the
   point lights ([x, y, z] world mm, and their colour), drawn as real bokeh: nine-sided orbs as large as their circles
   of confusion, dimmer as they grow, hidden behind what stands in front of them. zebra 0 … 1: what is clipped striped,
   as a camera's highlight warning; plane 0 … 1: the slice in focus tinted amber, its near and far edges drawn; dusk
   0 … 1: the golden hour fallen to a blue hour, the lamps left warm.
   Three.js add-ons come as ADD; models, textures and HDR pictures as MODELS (load, texture, hdr). */
const P = {
  // the interface's tokens, for the rare world part that shows one (the lens's index mark and its glow are amber)
  canvas: '#0E1013', surface: '#14171B', subtle: '#1C2025', border: '#2A2F36', ink: '#EDEAE4', inkSoft: '#A3A9B0',
  teal: '#F8A933', mint: '#F8A933', amber: '#F8A933', coral: '#E5604F', blue: '#7E97BF',
  // optical hardware: satin black anodizing, gunmetal, warm engraving, a warm glint off the coating
  charcoal: '#1E2227', slate: '#353B43', glint: '#FFB45A', black: '#08090B', rubber: '#131619', chrome: '#C9CED4',
  engrave: '#E9E3D6', light: '#FFF3DC',
};
// TUNE: exposure; env (the studio's strength on the lens); sky (the sky's brightness); fog (its density per mm) and
// fogColor; sat and warm (the grade); vignette; bokeh (the orbs' brightness).
// clip: the scene light (after exposure) from which a highlight counts as clipped, for the zebra; lamp: the scene light
// above which a thing is a light itself (a bulb, a lit window: always clipped, never striped); duskTint and duskKeep:
// the blue hour's colour over the sunlit world, and the light (from, to) above which a lamp keeps its own.
const TUNE = { studioBg: '#17181B', studioFog: .008, lamp: 3.4, exposure: .9, env: 1.35, sky: .8, fog: .00015, fogColor: '#3E2818', sat: 1.24, warm: .045, con: 1.22, vignette: .4, bokeh: 1.6, clip: 3.5, duskTint: [.3, .4, .74], duskKeep: [1.6, 5] };
const FX = { on: false, blur: 0, focus: 0, band: .09, exposure: 1, coc: .024, blades: 0, round: .5, lights: [], lightColor: [1, .55, .2], zebra: 0, plane: 0, dusk: 0 };

// ---- materials, each made once ----
const __mats = new Map();
function mat(col, o) {
  o = o || {};
  const key = col + JSON.stringify(o);
  if (!__mats.has(key)) __mats.set(key, new THREE.MeshStandardMaterial({ color: col, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: o.env ?? .7, side: o.side ?? THREE.FrontSide, ...(o.transparent && { transparent: true, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true }) }));
  return __mats.get(key);
}
const metal = (col, rough) => mat(col, { metal: .85, rough: rough ?? .3, env: 1.1 });

// ---- shapes ----
// a solid turned round the z axis (a lens's axis): its profile [[r, z], …] in mm, both sides drawn
function turned(profile, material, seg) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), seg ?? 128);
  g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
// a ring of a turned part as a band: r0 inside, r1 outside, from z0 to z1, its outer edges bevelled b
function band(r0, r1, z0, z1, material, b) {
  b = b ?? .8;
  return turned([[r0, z0], [r1 - b, z0], [r1, z0 + b], [r1, z1 - b], [r1 - b, z1], [r0, z1], [r0, z0]], material);
}
function rbox(w, h, d, material, r) {
  const g = new ADD.RoundedBoxGeometry(w, h, d, 3, Math.max(.01, Math.min(r ?? Math.min(w, h, d) * .15, w / 2 - .01, h / 2 - .01, d / 2 - .01)));
  const m = new THREE.Mesh(g, material); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function named(o, name) { o.name = name; o.userData.part = name; return o; }
// a canvas texture, drawn in px
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// a picture by id (the lesson's assets, loaded before the stage draws): {img, w, h} or null
const asset = (id) => (globalThis.__ASSETS || {})[id] || null;
// a soft dark ellipse lying on what a thing stands on: its contact shadow (w across x, d along z)
function contact(w, d, strength) {
  const t = canvasTexture(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, `rgba(6, 5, 4, ${strength ?? .3})`); g.addColorStop(.55, `rgba(6, 5, 4, ${(strength ?? .3) * .45})`); g.addColorStop(1, 'rgba(6, 5, 4, 0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = .2; m.userData.flat = true; m.renderOrder = -1;
  return m;
}

// ---- the world's light: baked, the sky's reflections, the haze ----
const __S = { scene: null, renderer: null, pm: null, golden: null, goldenWait: [], skyUrl: null };
/** The sunset sky behind everything, and the environment the glossy toys reflect (an equirectangular HDR picture). */
function setSky(url) {
  if (__S.skyUrl === url) return;
  __S.skyUrl = url;
  MODELS.hdr(url).then(t => {
    const s = __S.scene;
    if (s) { if (s.background && s.background === __S.studioBg) __S.sky = t; else s.background = t; s.backgroundIntensity = TUNE.sky; }
    if (__S.pm) { __S.golden = __S.pm.fromEquirectangular(t).texture; __S.goldenWait.splice(0).forEach(f => f(__S.golden)); }
  }, e => console.warn('The sky did not load:', e));
}
/** The sunset sky as an environment for a material's reflections, when it has loaded. */
function golden(cb) { if (__S.golden) cb(__S.golden); else __S.goldenWait.push(cb); }
/**
 * A material for what was baked: its own texture times its light map (TEXCOORD_1), with an optional glow (a window's,
 * an emissive map) in HDR. `intensity` is the bake's (light map value × intensity = the irradiance it stands for).
 */
function baked(map, lightMap, intensity, o) {
  o = o || {};
  const m = new THREE.MeshLambertMaterial({ map: map || null, color: o.color ?? '#FFFFFF', lightMap, lightMapIntensity: intensity, vertexColors: !!o.vertexAlpha, transparent: !!o.vertexAlpha, alphaTest: o.alphaTest ?? 0, side: o.side ?? THREE.FrontSide, depthWrite: !o.vertexAlpha });
  if (lightMap) lightMap.channel = 1;
  if (o.glow || o.glowMap) { m.emissive = new THREE.Color(o.glow ?? '#FFB066'); m.emissiveMap = o.glowMap ?? null; m.emissiveIntensity = o.glowStrength ?? 6; }
  return m;
}
/**
 * A glossy toy's material: its colour lit by its light map (no sky light on top: the bake has it), and the sunset's
 * reflections, live, as the camera moves (golden()).
 */
function glossy(map, lightMap, intensity, o) {
  o = o || {};
  const m = new THREE.MeshStandardMaterial({ map: map || null, color: o.color ?? '#FFFFFF', roughness: o.rough ?? .3, metalness: o.metal ?? 0, roughnessMap: o.roughnessMap ?? null, metalnessMap: o.metalnessMap ?? null, normalMap: o.normalMap ?? null, lightMap, lightMapIntensity: intensity, envMapIntensity: o.env ?? 1 });
  if (lightMap) lightMap.channel = 1;
  if (o.glow || o.glowMap) { m.emissive = new THREE.Color(o.glow ?? '#FFB066'); m.emissiveMap = o.glowMap ?? null; m.emissiveIntensity = o.glowStrength ?? 6; }
  // a pane of clear glass (a toy's windscreen): see-through, its reflections kept
  if (o.glass != null) { m.transparent = true; m.opacity = o.glass; m.depthWrite = false; m.side = THREE.DoubleSide; m.roughness = .08; }
  // the environment's diffuse light left out: the light map is it already
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometry.normal );', '')); };
  m.customProgramCacheKey = () => 'glossy-baked';
  golden(env => { m.envMap = env; m.needsUpdate = true; });
  return m;
}

// ---- the studio the lens is lit by: dark, a soft top box, a cool fill, a warm streak from the sun's side ----
function __studio() {
  const s = new THREE.Scene(), box = (w, h, col, k, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ color: '#07080A', side: THREE.BackSide })));
  box(90, 70, '#FFF6EA', 3.2, [0, 80, -10], [0, 0, 0]);          // the soft top box
  box(70, 14, '#FFB060', 7.0, [60, 10, 50], [0, 0, 0]);           // the sun's warm streak, low on its side
  box(40, 60, '#9DB6E0', .8, [-80, 20, -10], [0, 0, 0]);          // a cool fill from the far side
  box(160, 60, '#5A3A22', .25, [0, -60, 0], [0, 0, 0]);           // the warm ground's bounce
  box(26, 26, '#FFE2BC', 1.6, [-34, 34, 66], [0, 0, 0]);          // a soft warm square for the glass's highlight
  box(60, 20, '#FFD9A8', 1.4, [0, 25, -90], [0, 0, 0]);           // a warm rim from behind
  return s;
}
function setup(scene, renderer) {
  __S.scene = scene; __S.renderer = renderer;
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = TUNE.exposure;
  // (a part may cut itself open with clipping planes of its own: the lens's cutaway)
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = false;
  scene.background = new THREE.Color('#0A0B0E');
  const pm = __S.pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(__studio(), .02).texture; scene.environmentIntensity = TUNE.env;
  scene.fog = new THREE.FogExp2(TUNE.fogColor, TUNE.fog);
}

// ---- the picture: rendered in HDR, its depth of field gathered, the bokeh scattered, then tone mapped and graded ----
// A circle grows with the opening (FX.blur) and with how far a pixel is from the focus (|1 - focus / distance|). A sample
// behind a pixel spreads over it no more than the pixel's own blur, so a sharp subject keeps its edge. The kernel is the
// iris's own nine-sided shape, turned as the blades are, rounder wide open.
const __D = { a: null, b: null, size: new THREE.Vector2(), at: [0, 0], gather: null, finish: null, sprites: null, quad: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), hidden: [] };
const __QUAD_VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const __POLY = `
  float polyK(float a, float rot, float round) {
    // the distance to a nine-sided edge as a fraction of the corner's, at angle a; 1 everywhere when round
    float sector = 6.2831853 / 9.0, x = mod(a - rot, sector) - sector * 0.5;
    return mix(cos(sector * 0.5) / cos(x), 1.0, round);
  }`;
function __gather() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 }, texel: { value: new THREE.Vector2() }, rot: { value: 0 }, round: { value: .5 } },
    vertexShader: __QUAD_VS,
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth;
      uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur; uniform vec2 texel; uniform float rot; uniform float round;
      varying vec2 vUv;
      ${__POLY}
      float dist(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
      // a thin band round the focus stays sharp (a toy keeps its ends crisp at f/1.4), the blur growing beyond it
      float coc(float z) { float c = cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0); return c < 1.5 ? 0.0 : min(cocMax, c); }
      void main() {
        float zc = dist(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) zc = min(zc, dist(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(zc);
        vec3 c0 = texture2D(tColor, vUv).rgb;
        if (cc <= 0.0 && cocMax * blur < 1.5) { gl_FragColor = vec4(c0, 1.0); return; }
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        float R = cocMax * blur, r0 = min(4.0, R);
        // interleaved gradient noise turns the pattern pixel to pixel: an even grain the eye reads as smooth
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 96; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 80.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 80.0, a = fi * 2.39996323 + spin;
          float k = polyK(a, rot, round);
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * k * texel;
          float zs = dist(uv), cs = coc(zs);
          float ce = zs > zc ? min(cs, cc) : cs;
          float w = area * smoothstep(r * k - 1.0, r * k + 0.5, ce) / max(ce * ce, 1.0);
          acc += min(texture2D(tColor, uv).rgb, vec3(6.0)) * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
}
function __finish() {
  return new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 },
      sat: { value: 1 }, warm: { value: 0 }, con: { value: 1 }, vignette: { value: 0 }, aspect: { value: 1.8 }, expo: { value: 1 }, clip: { value: 3 }, lamp: { value: 3.4 }, zebra: { value: 0 }, plane: { value: 0 }, dusk: { value: 0 }, stripe: { value: 14 },
      duskTint: { value: new THREE.Vector3(.3, .4, .74) }, duskKeep: { value: new THREE.Vector2(1.6, 5) } },
    vertexShader: __QUAD_VS,
    fragmentShader: `#include <packing>
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur;
      uniform float sat; uniform float warm; uniform float con; uniform float vignette; uniform float aspect; uniform float expo; uniform float clip; uniform float lamp; uniform float zebra; uniform float plane; uniform float dusk; uniform float stripe;
      uniform vec3 duskTint; uniform vec2 duskKeep; varying vec2 vUv;
      void main() {
        vec3 hdr = texture2D(tColor, vUv).rgb;
        float raw = max(hdr.r, max(hdr.g, hdr.b));
        // the blue hour: what the sun lit falls blue and dim; a lamp, a lit window and their bokeh keep their own light
        if (dusk > 0.0) { float mx = max(hdr.r, max(hdr.g, hdr.b)); hdr *= mix(vec3(1.0), mix(duskTint, vec3(1.0), smoothstep(duskKeep.x, duskKeep.y, mx)), dusk); }
        float peak = max(hdr.r, max(hdr.g, hdr.b)) * expo;
        gl_FragColor = vec4(hdr, 1.0);
        #include <tonemapping_fragment>
        float l = dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722));
        gl_FragColor.rgb = max(mix(vec3(l), gl_FragColor.rgb, sat), 0.0) * vec3(1.0 + warm, 1.0, 1.0 - warm);
        // contrast round the mid tone, as a print's S-curve: AgX alone is soft for a golden hour
        vec3 x = clamp(gl_FragColor.rgb, 0.0, 1.0);
        gl_FragColor.rgb = mix(x, x * x * (3.0 - 2.0 * x), clamp(con - 1.0, 0.0, 1.0) * 2.0);
        vec2 q = (vUv - .5) * vec2(aspect, 1.0);
        gl_FragColor.rgb *= 1.0 - vignette * smoothstep(.35, 1.05, length(q));
        // the slice in focus: tinted where a circle of confusion stays under a pixel and a half, a line where it leaves
        if (plane > 0.0) {
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, near, far);
          float s = cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0);
          float inF = 1.0 - smoothstep(1.2, 1.8, s), edge = smoothstep(.7, 1.5, s) * (1.0 - smoothstep(1.5, 2.6, s));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .62, .14), plane * min(1.0, .2 * inF + .8 * edge));
        }
        // the zebra: what is clipped, striped amber and black
        if (zebra > 0.0 && peak > clip && raw < lamp) {
          float st = step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) / stripe));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.05, .05, .06), vec3(.97, .64, .16), st), zebra * .94);
        }
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
}
// the bokeh: one quad a light, as large as its circle of confusion, its shape the iris's, its light spread over it
function __sprites() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.ShaderMaterial({
    uniforms: { tDepth: { value: null }, near: { value: 1 }, far: { value: 1000 }, focus: { value: 300 }, band: { value: .09 }, cocMax: { value: 20 }, blur: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, rot: { value: 0 }, round: { value: .5 }, gain: { value: 1 }, dotR: { value: 2.4 } },
    vertexShader: `#include <packing>
      attribute vec3 iPos; attribute vec3 iColor;
      uniform sampler2D tDepth; uniform float near; uniform float far; uniform float focus; uniform float band; uniform float cocMax; uniform float blur; uniform vec2 res; uniform float dotR;
      varying vec2 vP; varying float vR; varying vec3 vC;
      void main() {
        vec4 view = viewMatrix * vec4(iPos, 1.0), clip = projectionMatrix * view;
        float z = -view.z;
        vec2 ndc = clip.xy / clip.w;
        // hidden behind what stands in front of it (the light's own mesh is not drawn into the depth)
        float zs = -perspectiveDepthToViewZ(texture2D(tDepth, ndc * .5 + .5).x, near, far);
        float r = max(dotR, cocMax * blur * max(abs(1.0 - focus / max(z, 1.0)) - band, 0.0));
        if (clip.w <= 0.0 || zs < z - max(6.0, z * .01)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vR = r; vP = position.xy * (r * 1.6 + 2.0); vC = iColor * pow(dotR / r, 1.6);
        gl_Position = vec4(ndc + position.xy * (r * 1.6 + 2.0) * 2.0 / res, 0.0, 1.0);
      }`,
    fragmentShader: `uniform float rot; uniform float round; uniform float gain; varying vec2 vP; varying float vR; varying vec3 vC;
      ${__POLY}
      void main() {
        float d = length(vP), a = atan(vP.y, vP.x), e = vR * polyK(a, rot, round);
        float edge = 1.0 - smoothstep(e - 1.2, e + .3, d);
        // a real orb: a little brighter at its rim, softer at its heart, and a faint glow beyond it
        float rim = mix(.82, 1.12, smoothstep(.35, .95, d / max(e, 1.0)));
        float halo = exp(-pow(max(d - e, 0.0) / max(e * .35, 1.5), 2.0)) * .16;
        if (edge <= 0.0 && halo < .004) discard;
        gl_FragColor = vec4(vC * gain * (edge * rim + halo * (1.0 - edge)), 1.0);
      }`,
    blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
  });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false;
  const sc = new THREE.Scene(); sc.add(mesh);
  return { g, m, mesh, sc, n: -1 };
}
function __targets(renderer) {
  const size = renderer.getDrawingBufferSize(__D.size);
  if (!__D.a || __D.at[0] !== size.x || __D.at[1] !== size.y) {
    __D.a?.dispose(); __D.b?.dispose();
    __D.a = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
    __D.b = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
    __D.at = [size.x, size.y];
  }
  if (!__D.quad) { __D.gather = __gather(); __D.finish = __finish(); __D.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), __D.gather); __D.quad.frustumCulled = false; __D.qs = new THREE.Scene(); __D.qs.add(__D.quad); __D.sprites = __sprites(); }
  return size;
}
function __pass(renderer, material, target) { __D.quad.material = material; renderer.setRenderTarget(target); renderer.render(__D.qs, __D.cam); }
const __v = new THREE.Vector3();
function render(renderer, scene, camera) {
  const size = __targets(renderer), dof = FX.on && FX.blur > .002, lights = FX.lights;
  camera.getWorldDirection(__v);
  const studio = !FX.on && __v.z < -.25;
  // what belongs outdoors only (a part marks it: the meadow's grass) is put away in the studio, where it stood as black twigs
  if (!__S.outdoors?.length || !__S.outdoors[0].parent) { __S.outdoors = []; scene.traverse(o => { if (o.userData.outdoors) __S.outdoors.push(o); }); }
  for (const o of __S.outdoors) o.visible = !studio;
  if (scene.fog) { scene.fog.density = studio ? TUNE.studioFog : TUNE.fog; scene.fog.color.set(studio ? TUNE.studioBg : TUNE.fogColor); }
  if (studio) { if (!__S.studioBg) __S.studioBg = new THREE.Color(); __S.studioBg.set(TUNE.studioBg); if (scene.background !== __S.studioBg) { __S.sky = scene.background; scene.background = __S.studioBg; } }
  else if (__S.sky && scene.background === __S.studioBg) scene.background = __S.sky;
  scene.backgroundIntensity = TUNE.sky; scene.environmentIntensity = TUNE.env;
  renderer.toneMappingExposure = TUNE.exposure * FX.exposure;
  // the point lights' own meshes stay out of a photo with a depth of field: their bokeh stands for them
  if (dof) for (const l of lights) if (l.mesh) l.mesh.visible = false;
  renderer.setRenderTarget(__D.a); renderer.render(scene, camera);
  if (dof) for (const l of lights) if (l.mesh) l.mesh.visible = true;
  let src = __D.a;
  if (dof) {
    const u = __D.gather.uniforms, focus = FX.focus > 0 ? FX.focus : camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
    u.tColor.value = __D.a.texture; u.tDepth.value = __D.a.depthTexture; u.near.value = camera.near; u.far.value = camera.far;
    u.focus.value = focus; u.blur.value = FX.blur; u.cocMax.value = FX.coc * size.x; u.texel.value.set(1 / size.x, 1 / size.y);
    u.rot.value = FX.blades; u.round.value = FX.round; u.band.value = FX.band;
    __pass(renderer, __D.gather, __D.b);
    // the bokeh, added over the gathered picture in HDR
    const sp = __D.sprites;
    if (lights.length) {
      if (sp.n !== lights.length) {
        sp.g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(lights.length * 3), 3));
        sp.g.setAttribute('iColor', new THREE.InstancedBufferAttribute(new Float32Array(lights.length * 3), 3));
        sp.g.instanceCount = lights.length; sp.n = lights.length;
      }
      // where each light is now (a mesh's, or a point of the world's) and its colour
      const pos = sp.g.attributes.iPos, col = sp.g.attributes.iColor;
      lights.forEach((l, i) => {
        if (l.mesh) { l.mesh.getWorldPosition(__v); pos.setXYZ(i, __v.x, __v.y, __v.z); } else pos.setXYZ(i, ...l.at);
        const c = l.color ?? FX.lightColor; col.setXYZ(i, c[0], c[1], c[2]);
      });
      pos.needsUpdate = true; col.needsUpdate = true;
      const m = sp.m.uniforms;
      m.tDepth.value = __D.a.depthTexture; m.near.value = camera.near; m.far.value = camera.far; m.focus.value = focus; m.cocMax.value = FX.coc * size.x;
      m.blur.value = FX.blur; m.band.value = FX.band; m.res.value.set(size.x, size.y); m.rot.value = FX.blades; m.round.value = FX.round; m.gain.value = TUNE.bokeh; m.dotR.value = Math.max(1.6, size.x / 760);
      renderer.autoClear = false; renderer.setRenderTarget(__D.b); renderer.render(sp.sc, camera); renderer.autoClear = true;
    }
    src = __D.b;
  }
  const f = __D.finish.uniforms;
  f.tColor.value = src.texture; f.sat.value = TUNE.sat; f.warm.value = TUNE.warm; f.con.value = TUNE.con ?? 1; f.vignette.value = TUNE.vignette; f.aspect.value = size.x / size.y;
  // a camera's aids over a photo, and the hour
  f.zebra.value = FX.on ? FX.zebra : 0; f.plane.value = FX.on ? FX.plane : 0; f.dusk.value = FX.on ? FX.dusk : 0;
  f.expo.value = TUNE.exposure * FX.exposure; f.clip.value = TUNE.clip; f.lamp.value = TUNE.lamp; f.stripe.value = Math.max(14, size.x / 52);
  f.duskTint.value.set(...TUNE.duskTint); f.duskKeep.value.set(...TUNE.duskKeep);
  f.tDepth.value = __D.a.depthTexture; f.near.value = camera.near; f.far.value = camera.far; f.band.value = FX.band; f.blur.value = FX.blur; f.cocMax.value = FX.coc * size.x;
  f.focus.value = FX.focus > 0 ? FX.focus : camera.position.distanceTo(__v.set(...(camera.userData.target || [0, 0, 0])));
  __pass(renderer, __D.finish, null);
}
