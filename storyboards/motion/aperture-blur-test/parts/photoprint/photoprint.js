// A photo on a plane, blurred as a lens at an aperture would blur it, from the photo's depth map (the blur test,
// decision 5 of showcases/photography/lesson-plan.md). Each pixel is gathered from those round it whose circles of
// confusion reach it, as the look's live depth of field does, the circles sized by the opening and by how far each
// pixel's nearness is from the focus's (in disparity, where a lens's blur grows in a straight line). A pixel takes its
// nearest neighbour's nearness, so an edge belongs to its subject.
// Pictures by id (the lesson's assets): photo (sharp from front to back), depth (nearness: white near, black far).
// 912 × 492 mm, facing +z. aperture 0 → 1 is f/1.4 → f/22, as the lens's; focus: the nearness kept sharp (0 far … 1 near).
function build() {
  const g = new THREE.Group(), photo = asset('photo'), depth = asset('depth');
  const tex = (a, srgb) => { const t = new THREE.Texture(a ? a.img : undefined); t.needsUpdate = !!a; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
  const w = photo ? photo.w : 1536, h = photo ? photo.h : 832;
  const mat = new THREE.ShaderMaterial({
    uniforms: { tPhoto: { value: tex(photo, true) }, tDepth: { value: tex(depth, false) }, blur: { value: 0 }, focus: { value: .75 }, gain: { value: 1.6 }, cocMax: { value: .024 * w }, texel: { value: new THREE.Vector2(1 / w, 1 / h) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tPhoto; uniform sampler2D tDepth;
      uniform float blur; uniform float focus; uniform float gain; uniform float cocMax; uniform vec2 texel;
      varying vec2 vUv;
      float near(vec2 uv) { return texture2D(tDepth, uv).r; }
      float coc(float d) { float c = cocMax * blur * min(1.0, abs(d - focus) * gain); return c < 1.5 ? 0.0 : c; }
      void main() {
        float dc = near(vUv);
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) dc = max(dc, near(vUv + vec2(float(dx), float(dy)) * texel));
        float cc = coc(dc);
        vec3 c0 = texture2D(tPhoto, vUv).rgb;
        float w0 = 1.0 / max(cc * cc, 1.0);
        vec3 acc = c0 * w0; float wsum = w0;
        // 16 samples within 4 px and 48 over the rest of the circle, each weighing the area it stands for (as the look's)
        float R = cocMax * blur, r0 = min(4.0, R);
        float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
        for (int i = 0; i < 64; i++) {
          float fi = float(i);
          bool inner = i < 16;
          float r = inner ? sqrt((fi + 0.5) / 16.0) * r0 : sqrt(r0 * r0 + (R * R - r0 * r0) * (fi - 15.5) / 48.0);
          float area = inner ? r0 * r0 / 16.0 : (R * R - r0 * r0) / 48.0, a = fi * 2.39996323 + spin;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * texel;
          float ds = near(uv), cs = coc(ds);
          float ce = ds < dc ? min(cs, cc) : cs;
          float w = area * smoothstep(r - 1.0, r + 0.5, ce) / max(ce * ce, 1.0);
          acc += texture2D(tPhoto, uv).rgb * w; wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(912, 492), mat);
  g.add(named(plane, 'photo'));
  g.userData = { mat, noShadow: true };
  return g;
}
function update(g, p, ch) {
  const u = g.userData.mat.uniforms, s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), N = 1.4 * Math.pow(2, s / 2);
  u.blur.value = 1.4 / N;
  u.focus.value = ch.focus ?? .75;
}
