// A Shapes scene as a GLB, so Blender can open it: every part in its setup pose, groups as named nodes at
// their pivots (Blender imports them as empties), materials as glTF PBR. The timeline is not exported, and
// neither are the lights: they belong to the scene, not the model, and stay there when the model comes back.
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { compile, sampleBase, type SceneDoc } from '../engine/index.ts';
import { SceneRenderer } from '../render/SceneRenderer.ts';

export async function sceneToGlb(doc: SceneDoc): Promise<ArrayBuffer> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 4;
  const renderer = new SceneRenderer(canvas);
  try {
    const compiled = compile(doc);
    renderer.load(compiled);
    const pose = sampleBase(compiled);
    renderer.apply(pose, { sceneCamera: false });
    // Model parts load their files asynchronously; pose them again once they are in.
    await renderer.whenLoaded();
    renderer.apply(pose, { sceneCamera: false });
    // Arrows, billboards and skins settle on the late pass, which runs as part of a render.
    renderer.render(renderer.camera, { captions: false });
    for (const id of compiled.order) {
      const light = compiled.types[id] === 'light' && renderer.object3d(id);
      if (light) light.visible = false;
    }
    const roots = compiled.order
      .filter(id => { const parent = compiled.parents[id]; return !parent || !compiled.types[parent]; })
      .map(id => renderer.object3d(id))
      .filter((o): o is NonNullable<typeof o> => !!o && o.visible);
    if (!roots.length) throw new Error('The scene has nothing to send to Blender.');
    const out = await new GLTFExporter().parseAsync(roots, { binary: true, onlyVisible: true });
    if (!(out instanceof ArrayBuffer)) throw new Error('The GLB export produced no binary.');
    return out;
  } finally {
    renderer.dispose();
  }
}
