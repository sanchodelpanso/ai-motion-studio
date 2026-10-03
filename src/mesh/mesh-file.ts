// The mesh library: GLBs in scenes/models/, built in Blender or imported.
import type { Vec3 } from '../engine/index.ts';
import type { GlbClip } from './glb.ts';

/** A GLB in the mesh library. */
export interface MeshFile {
  name: string;
  /** Path inside scenes/, as a model object's `src`: "models/<name>.glb". */
  src: string;
  label: string;
  /** The picture it was built from, inside scenes/. */
  image?: string;
  /** Bounding size in the file's own units. */
  size: Vec3;
  triangles: number;
  bytes: number;
  created: number;
  /** Baked animations inside the file. TRELLIS.2 never produces any; Blender can. */
  clips: GlbClip[];
  source: 'trellis' | 'import' | 'blender';
  seconds?: number;
  quality?: string;
}
