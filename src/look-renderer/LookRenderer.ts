// The experimental WebGL look renderer: a validated look and scene, rendered at any time from a deterministic sample.
// Order within a frame (each step depth-tested against the bodies; none of this is Canvas draw order):
//   1. background colour (screen)
//   2. bodies: opaque faces write depth; translucent faces sort back-to-front for the current camera without writing it
//   3. decorations, in authoring order: strokes at the depth of the surface each lies on, and each caster's shadow as
//      a decal on its base plane, at the caster's place in that order. Neither writes depth, so between themselves they
//      layer by that order (a drum's shadow falls over the drum below's strokes and under its own), as Canvas paints.
//   4. screen text
// Colour is display-referred throughout: palette bytes in, the same bytes out where nothing blends or dithers.
import * as THREE from 'three';
import { add, orbitBasis, pixelsPerUnit, project, scale, unprojectToPlane, type OrbitState, type Vec3 } from './camera.ts';
import { hexToRgb } from './color.ts';
import { transformGeometry, transformVector } from './geometry-transform.ts';
import { paintOf, placePaint, surfaceMaterial, type Paint } from './materials.ts';
import { sample, type FrameState } from './sample.ts';
import type { Look, Scene, SceneNode } from './schema.ts';
import { ShadowPass, convexHull, type ShadowDraw } from './shadows.ts';
import { CIRCLE_SEGMENTS, strokeGeometry, strokeMaterial } from './strokes.ts';
import { TextLayer, fontOf } from './text.ts';

/** Segments a cylinder's wall and caps are tessellated with. */
const CYLINDER_SEGMENTS = 256;
/** How far a shadow decal or a stroke sits toward the camera from the surface it lies on, in world units. */
const SURFACE_LIFT = 0.05;

export interface RenderOptions {
  /** Hold the scene's reference camera (no camera tracks), for comparisons at the original view. */
  referenceCamera?: boolean;
  /** A temporary inspection offset added to the camera; it never changes the scene. */
  inspect?: { yawDeg?: number; elevationDeg?: number };
}

interface Painted { material: THREE.ShaderMaterial; paint: Paint }
interface Body { node: Extract<SceneNode, { kind: 'box' | 'cylinder' }>; object: THREE.Object3D; parts: Painted[]; halfWorld: number; transform?: Look['geometryTransforms'][string]; order: number }
interface Stroke { node: Extract<SceneNode, { kind: 'circle-stroke' }>; mesh: THREE.Mesh; part: Painted; front: boolean; order: number }

const isOpaque = (p: Paint) => p.kind === 'solid' ? p.rgba[3] >= 1 : p.stops.every(s => s.rgba[3] >= 1);

export class LookRenderer {
  readonly renderer: THREE.WebGLRenderer;
  private look?: Look;
  private scene?: Scene;
  private camera = new THREE.OrthographicCamera();
  private backgroundScene = new THREE.Scene();
  private background = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'layout(location = 0) out highp vec4 fragColor; uniform vec3 uColor; void main() { fragColor = vec4(uColor, 1.0); }',
    uniforms: { uColor: { value: new THREE.Vector3() } }, depthTest: false, depthWrite: false,
  });
  private bodyScene = new THREE.Scene();
  private decorationScene = new THREE.Scene();
  private bodies: Body[] = [];
  private strokes: Stroke[] = [];
  private shadows = new ShadowPass();
  private text = new TextLayer();
  private width = 1;
  private height = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = THREE.NoToneMapping;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.background);
    bg.frustumCulled = false;
    this.backgroundScene.add(bg);
  }

  /** What renders: the GPU and three.js revision, for the comparison report's environment line. */
  environment() {
    const gl = this.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      webgl: String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)),
      three: THREE.REVISION,
      samples: gl.getParameter(gl.SAMPLES) as number,
    };
  }

  /** Builds the scene's geometry and materials; the look and scene must already be validated together. */
  load(look: Look, scene: Scene) {
    this.clear();
    this.look = look;
    this.scene = scene;
    (this.background.uniforms.uColor.value as THREE.Vector3).set(...hexToRgb(look.palette[scene.background.color]));
    scene.nodes.forEach((node, order) => {
      if (node.kind === 'box') {
        const transform = node.geometryTransform ? look.geometryTransforms[node.geometryTransform] : undefined;
        const geometry = transformGeometry(new THREE.BoxGeometry(...node.size), transform);
        // BoxGeometry's groups run +x, -x, +y, -y, +z, -z; a face-palette paints each its own colour.
        const faces = ['positiveX', 'negativeX', 'positiveY', 'negativeY', 'positiveZ', 'negativeZ'] as const;
        let paints: Paint[];
        if (typeof node.material !== 'string') {
          const faceMaterials = node.material;
          paints = faces.map(f => paintOf(look, faceMaterials[f]));
        }
        else {
          const m = look.materials[node.material];
          paints = m.model === 'face-palette'
            ? faces.map(f => paintOf(look, { model: 'solid', color: m.faces[f] ?? Object.values(m.faces)[0]! }))
            : [paintOf(look, m)];
        }
        const parts = paints.map(paint => ({ paint, material: surfaceMaterial(paint, !isOpaque(paint)) }));
        const mesh = new THREE.Mesh(geometry, parts.length === 6 ? parts.map(p => p.material) : parts[0].material);
        // Leave world bodies at the same renderOrder so Three sorts transparency by camera depth.
        this.bodyScene.add(mesh);
        this.bodies.push({ node, object: mesh, parts, halfWorld: node.size[0] / 2, transform, order });
      } else if (node.kind === 'cylinder') {
        const refs = typeof node.material === 'string' ? { side: node.material, top: node.material, bottom: node.material } : node.material;
        const segments = node.segments ?? CYLINDER_SEGMENTS;
        const group = new THREE.Group();
        const parts: Painted[] = [];
        const addPart = (geometry: THREE.BufferGeometry, ref: string) => {
          const paint = paintOf(look, ref), material = surfaceMaterial(paint, !isOpaque(paint));
          const mesh = new THREE.Mesh(geometry, material);
          group.add(mesh);
          parts.push({ paint, material });
        };
        addPart(new THREE.CylinderGeometry(node.radius, node.radius, node.height, segments, 1, true), refs.side);
        if (refs.top) addPart(new THREE.CircleGeometry(node.radius, segments).rotateX(-Math.PI / 2).translate(0, node.height / 2, 0), refs.top);
        if (refs.bottom) addPart(new THREE.CircleGeometry(node.radius, segments).rotateX(Math.PI / 2).translate(0, -node.height / 2, 0), refs.bottom);
        this.bodyScene.add(group);
        this.bodies.push({ node, object: group, parts, halfWorld: node.radius, order });
      } else if (node.kind === 'circle-stroke') {
        const front = node.arc === 'view-front';
        const paint = paintOf(look, node.material), material = strokeMaterial(paint, node.surface);
        const mesh = new THREE.Mesh(strokeGeometry(front ? CIRCLE_SEGMENTS / 2 : CIRCLE_SEGMENTS), material);
        mesh.frustumCulled = false;
        mesh.renderOrder = order;
        this.decorationScene.add(mesh);
        this.strokes.push({ node, mesh, part: { paint, material }, front, order });
      }
    });
  }

  /** Waits for the faces the scene's text uses, so the first frame is drawn in them. */
  async ready() {
    if (!this.look || !this.scene) return;
    const styles = new Set(this.scene.graphics.map(g => g.style));
    await Promise.all([...styles].map(s => document.fonts.load(fontOf(this.look!.textStyles[s], 1))));
  }

  /** Device pixels of the drawing buffer; the frame is scaled to fit it. */
  setSize(width: number, height: number) {
    this.width = width; this.height = height;
    this.renderer.setSize(width, height, false);
  }

  render(time: number, o: RenderOptions = {}): FrameState {
    const look = this.look, scene = this.scene;
    if (!look || !scene) throw new Error('load a look and a scene first');
    const state = sample(scene, time, { referenceCamera: o.referenceCamera });
    const cam: OrbitState = { ...state.camera, yawDeg: state.camera.yawDeg + (o.inspect?.yawDeg ?? 0), elevationDeg: Math.max(-89, Math.min(89, state.camera.elevationDeg + (o.inspect?.elevationDeg ?? 0))) };
    const frame = scene.frame, s = this.width / frame.width, k = pixelsPerUnit(cam, frame.height) * s;
    const basis = orbitBasis(cam), reference = orbitBasis(scene.camera);
    const toDevice = (p: Vec3): [number, number] => { const [x, y] = project(cam, p, frame); return [x * s, y * s]; };

    // The camera: orthographic, its height in world units, looking at its target from the orbit.
    const vh = cam.viewHeight, vw = vh * frame.width / frame.height;
    Object.assign(this.camera, { left: -vw / 2, right: vw / 2, top: vh / 2, bottom: -vh / 2, near: cam.near, far: cam.far });
    this.camera.position.set(...basis.position);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(...cam.target);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    const viewProj = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    const invViewProj = viewProj.clone().invert();
    const resolution: [number, number] = [this.width, this.height];

    for (const b of this.bodies) {
      const st = state.nodes.get(b.node.id)!;
      b.object.visible = st.opacity > 0;
      b.object.position.set(...st.world);
      const centerPx = toDevice(st.world);
      for (const p of b.parts) {
        placePaint(p.material.uniforms, { centerWorld: st.world, centerPx: [centerPx[0], this.height - centerPx[1]], halfWorld: b.halfWorld, halfPx: b.halfWorld * k, refRight: reference.right, resolution, opacity: st.opacity });
        const transparent = st.opacity < 1 || !isOpaque(p.paint);
        if (p.material.transparent !== transparent) {
          p.material.transparent = transparent;
          p.material.depthWrite = !transparent;
          p.material.blending = transparent ? THREE.NormalBlending : THREE.NoBlending;
        }
      }
    }

    for (const st of this.strokes) {
      const ns = state.nodes.get(st.node.id)!, u = st.part.material.uniforms;
      st.mesh.visible = ns.opacity > 0;
      const centerPx = toDevice(ns.world);
      placePaint(u, { centerWorld: ns.world, centerPx: [centerPx[0], this.height - centerPx[1]], halfWorld: st.node.radius, halfPx: st.node.radius * k, refRight: reference.right, resolution, opacity: ns.opacity });
      (u.uCircle.value as THREE.Vector3).set(...ns.world);
      u.uRadius.value = st.node.radius;
      // The half facing the camera runs from the circle's screen-left point, through its nearest point, to its right.
      const start = st.front ? Math.atan2(-basis.right[2], -basis.right[0]) : 0;
      const span = st.front ? -Math.PI : Math.PI * 2;
      u.uStart.value = start; u.uSpan.value = span; u.uClosed.value = !st.front;
      u.uStep.value = Math.abs(span) / (st.front ? CIRCLE_SEGMENTS / 2 : CIRCLE_SEGMENTS);
      u.uHalfWidthPx.value = st.node.width / 2 * k;
      (u.uViewport.value as THREE.Vector2).set(this.width, this.height);
      (u.uViewProj.value as THREE.Matrix4).copy(viewProj);
      (u.uInvViewProj.value as THREE.Matrix4).copy(invViewProj);
      u.uDepthEpsilon.value = SURFACE_LIFT / (cam.far - cam.near);
    }

    const shadows: ShadowDraw[] = [];
    for (const b of this.bodies) {
      const n = b.node, shadow = n.shadow, st = state.nodes.get(n.id)!;
      if (!shadow || st.opacity <= 0) continue;
      const style = look.shadows[shadow.style];
      const baseOffset = n.kind === 'cylinder' ? [0, -n.height / 2, 0] as Vec3 : transformVector(b.transform, [0, -n.size[1] / 2, 0]);
      const baseY = st.world[1] + baseOffset[1];
      const footprint: Vec3[] = n.kind === 'cylinder'
        ? Array.from({ length: shadow.segments ?? 12 }, (_, i) => { const a = i / (shadow.segments ?? 12) * Math.PI * 2; return [st.world[0] + Math.cos(a) * n.radius, baseY, st.world[2] + Math.sin(a) * n.radius] as Vec3; })
        : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => add(st.world, transformVector(b.transform, [sx * n.size[0] / 2, -n.size[1] / 2, sz * n.size[2] / 2])));
      const swept = footprint.map(p => add(p, [shadow.sweep[0], 0, shadow.sweep[1]]));
      const hull = convexHull([...footprint, ...swept].map(toDevice));
      const pad = Math.ceil(style.blur * 3) + 2;
      const xs = hull.map(p => p[0]), ys = hull.map(p => p[1]);
      const x0 = Math.max(0, Math.floor(Math.min(...xs)) - pad), y0 = Math.max(0, Math.floor(Math.min(...ys)) - pad);
      const x1 = Math.min(this.width, Math.ceil(Math.max(...xs)) + pad), y1 = Math.min(this.height, Math.ceil(Math.max(...ys)) + pad);
      const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => unprojectToPlane(cam, x / s, y / s, baseY, frame));
      shadows.push({
        hull, region: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
        decal: corners.every(Boolean) ? corners as Vec3[] : null,
        sigma: style.blur, color: hexToRgb(look.palette[style.color]),
        opacity: style.opacity * (shadow.opacity ?? 1) * st.opacity,
        order: b.order,
      });
    }

    const r = this.renderer;
    r.setRenderTarget(null);
    r.setClearColor(0x000000, 1);
    r.clear(true, true, true);
    r.render(this.backgroundScene, this.camera);
    r.render(this.bodyScene, this.camera);
    const decals = this.shadows.prepare(r, shadows, { width: this.width, height: this.height }, scale(basis.forward, -SURFACE_LIFT));
    if (decals.length) this.decorationScene.add(...decals);
    r.render(this.decorationScene, this.camera);
    if (decals.length) this.decorationScene.remove(...decals);
    this.text.update(look, scene.graphics, this.width, this.height, s);
    if (scene.graphics.length) r.render(this.text.scene, this.camera);
    return { ...state, camera: cam };
  }

  /** The last frame's pixels, RGBA, top row first. Call in the same task as render(). */
  read(): Uint8ClampedArray {
    const gl = this.renderer.getContext(), w = this.width, h = this.height;
    const raw = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) out.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    return out;
  }

  private clear() {
    for (const b of this.bodies) {
      b.object.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
      b.parts.forEach(p => p.material.dispose());
    }
    for (const s of this.strokes) { s.mesh.geometry.dispose(); s.part.material.dispose(); }
    this.bodies = []; this.strokes = [];
    this.bodyScene.clear(); this.decorationScene.clear();
  }

  dispose() {
    this.clear();
    this.shadows.dispose();
    this.text.dispose();
    this.background.dispose();
    this.renderer.dispose();
  }
}
