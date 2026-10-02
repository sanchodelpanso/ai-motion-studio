// Pictures as objects: `image`, a picture on a plane, and `mosaic`, a picture made of tiles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Props } from '../engine';
import { cellCenter, inkFor, mosaicGrid, mosaicTiles, pixelatePhases, type MosaicGrid, type Tile } from './mosaic';
import { PictureSlot, pictureTexture, regionOf, regionRatio, samplePicture, showRegion, type Region } from './pictures';
import { Primitive } from './primitives';
import { displaySpaceEdges } from './text';

const n = (v: unknown, fallback = 0) => Number.isFinite(v) ? v as number : fallback;
const s = (v: unknown) => String(v ?? '');
const PLACEHOLDER = '#9aa3b0', BROKEN = '#e8603c';

/** A picture on a plane facing +z, sized from its own proportions unless both sides are given. */
export class ImagePlane extends Primitive {
  private lit = this.track(new THREE.MeshStandardMaterial({ color: PLACEHOLDER, roughness: 0.85 }));
  private flat = this.track(new THREE.MeshBasicMaterial({ color: PLACEHOLDER, toneMapped: false }));
  private plane: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = this.mesh(new THREE.PlaneGeometry(1, 1), this.lit);
  private map: THREE.Texture | null = null;
  private img: HTMLImageElement | null = null;
  /** The file could not be read: it shows as an orange card rather than as nothing. */
  private broken = false;
  private picture = new PictureSlot((img, src) => this.attach(img, src), `Image "${this.id}"`);
  private props: Props = {};

  private attach(img: HTMLImageElement | null, src: string) {
    this.map?.dispose();
    this.img = img;
    this.broken = !img && !!src;
    this.map = img ? pictureTexture(img) : null;
    for (const m of [this.lit, this.flat]) { m.map = this.map; m.needsUpdate = true; }
    this.layout();
  }

  update(p: Props) {
    this.props = p;
    this.picture.set(s(p.src));
    this.loading = this.picture.loading;
    this.layout();
  }

  private layout() {
    const p = this.props;
    const lit = p.lit !== false, material = lit ? this.lit : this.flat;
    if (this.plane.material !== material) this.plane.material = material;
    material.color.set(this.map ? s(p.color) || '#ffffff' : this.broken ? BROKEN : PLACEHOLDER);
    this.lit.roughness = n(p.roughness, 0.85);
    this.lit.emissive.set(s(p.color) || '#ffffff');
    this.lit.emissiveMap = this.map;
    this.lit.emissiveIntensity = n(p.glow) * 0.9;
    const width = Math.max(0.01, n(p.width, 2)), asked = n(p.height);
    let region: Region = regionOf(p.crop);
    const ratio = this.img ? regionRatio(this.img, region) : 0.75;
    let w = width, h = asked > 0 ? asked : width * ratio;
    if (this.map) {
      if (asked > 0 && p.fit === 'contain') {
        // All of the picture, as large as fits inside the plane.
        if (width * ratio > asked) { h = asked; w = asked / ratio; } else { w = width; h = width * ratio; }
      } else if (asked > 0 && p.fit !== 'stretch') {
        // Fill the plane and cut what overhangs, evenly from both sides.
        const planeRatio = asked / width, r = region;
        if (ratio > planeRatio) { const cut = (1 - planeRatio / ratio) * (r.y1 - r.y0) / 2; region = { ...r, y0: r.y0 + cut, y1: r.y1 - cut }; }
        else { const cut = (1 - ratio / planeRatio) * (r.x1 - r.x0) / 2; region = { ...r, x0: r.x0 + cut, x1: r.x1 - cut }; }
      }
      showRegion(this.map, region);
    }
    this.plane.scale.set(w, h, 1);
  }

  dispose() {
    this.map?.dispose();
    super.dispose();
  }
}

/**
 * A picture as a grid of tiles. The tiles are one instanced mesh colored per tile; the digits are one texture
 * laid over their faces; the smooth picture is a plane in front of them that fades as the tiles rise.
 */
export class Mosaic extends Primitive {
  private tileMaterial = this.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }));
  private tiles: THREE.InstancedMesh | null = null;
  private pictureMaterial = this.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, transparent: true, depthWrite: false }));
  private picturePlane = this.mesh(new THREE.PlaneGeometry(1, 1), this.pictureMaterial, this.root, false);
  private digitsMaterial = this.track(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  private digitsPlane = this.mesh(new THREE.PlaneGeometry(1, 1), this.digitsMaterial, this.root, false);
  private pictureMap: THREE.Texture | null = null;
  private digitsMap: THREE.Texture | null = null;
  private img: HTMLImageElement | null = null;
  private picture = new PictureSlot(img => { this.img = img; this.built = ''; this.pictureMap?.dispose(); this.pictureMap = img ? pictureTexture(img) : null; this.pictureMaterial.map = this.pictureMap; this.pictureMaterial.needsUpdate = true; }, `Mosaic "${this.id}"`);
  private grid: MosaicGrid = mosaicGrid(1, 1, 1, 1);
  private cells: Tile[] = [];
  private built = '';
  private posed = '';
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  /** How much of the smooth picture and of the digits shows at this `pixelate`, before the object's opacity. */
  private fade = { picture: 0, digits: 0 };

  constructor(id: string) {
    super(id);
    this.digitsMaterial.userData.alwaysTransparent = true;
    this.digitsMaterial.onBeforeCompile = displaySpaceEdges;
    this.pictureMaterial.userData.alwaysTransparent = true;
    this.picturePlane.renderOrder = 1;
    this.digitsPlane.renderOrder = 2;
  }

  update(p: Props) {
    this.picture.set(s(p.src));
    this.loading = this.picture.loading;
    const img = this.img, region = regionOf(p.crop);
    const aspect = img ? regionRatio(img, region) : 0.75;
    const grid = mosaicGrid(n(p.cols, 24), n(p.rows), Math.max(0.01, n(p.width, 6)), aspect);
    const hidden = new Set(((p.hidden ?? []) as [number, number][]).map(([r, c]) => `${r},${c}`));
    const buildKey = JSON.stringify([s(p.src), !!img, region, grid.cols, grid.rows, grid.pitch, p.depth, p.gap, p.radius, p.tone, p.values, [...hidden]]);
    if (buildKey !== this.built) { this.build(p, grid, hidden, img, region); this.built = buildKey; this.posed = ''; }
    this.pose(p, hidden);
  }

  /** Tiles, their colors and the digits: redone when the picture, the grid or the hidden cells change. */
  private build(p: Props, grid: MosaicGrid, hidden: Set<string>, img: HTMLImageElement | null, region: Region) {
    this.grid = grid;
    const count = grid.cols * grid.rows;
    const rgba = img ? samplePicture(img, grid.cols, grid.rows, region) : new Uint8ClampedArray(count * 4).fill(154);
    if (this.pictureMap) showRegion(this.pictureMap, region);
    this.cells = mosaicTiles(rgba, count, p.tone === 'grey' ? 'grey' : 'color');

    const w = grid.pitch * (1 - n(p.gap, 0.08)), d = grid.pitch * n(p.depth, 0.3);
    const geometry = new RoundedBoxGeometry(w, w, d, 2, Math.min(grid.pitch * n(p.radius, 0.12), w / 2, d / 2));
    if (!this.tiles || this.tiles.count !== count) {
      if (this.tiles) { this.tiles.geometry.dispose(); this.tiles.removeFromParent(); }
      this.tiles = new THREE.InstancedMesh(geometry, this.tileMaterial, count);
      this.tiles.castShadow = this.tiles.receiveShadow = true;
      this.tiles.userData.primId = this.id;
      // The instances move with `pixelate`; bounds from the rest pose would cull them wrongly.
      this.tiles.frustumCulled = false;
      this.root.add(this.tiles);
    } else {
      this.tiles.geometry.dispose();
      this.tiles.geometry = geometry;
    }
    this.cells.forEach((tile, i) => this.tiles!.setColorAt(i, this.c.setRGB(...tile.color, THREE.SRGBColorSpace)));
    this.tiles.instanceColor!.needsUpdate = true;

    this.digitsMap?.dispose();
    this.digitsMap = p.values && img ? this.drawDigits(grid, hidden) : null;
    this.digitsMaterial.map = this.digitsMap;
    this.digitsMaterial.needsUpdate = true;
    this.picturePlane.scale.set(grid.width, grid.height, 1);
    this.digitsPlane.scale.set(grid.width, grid.height, 1);
  }

  /** Every tile's value in one texture, one cell per tile, laid over the tile faces. */
  private drawDigits(grid: MosaicGrid, hidden: Set<string>) {
    const cell = Math.max(12, Math.min(64, Math.floor(4096 / Math.max(grid.cols, grid.rows))));
    const canvas = document.createElement('canvas');
    canvas.width = grid.cols * cell;
    canvas.height = grid.rows * cell;
    const ctx = canvas.getContext('2d')!;
    ctx.font = `600 ${Math.round(cell * 0.3)}px "DM Sans Variable", "DM Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    this.cells.forEach((tile, i) => {
      const row = Math.floor(i / grid.cols), col = i % grid.cols;
      if (hidden.has(`${row},${col}`)) return;
      ctx.fillStyle = inkFor(tile.value);
      ctx.fillText(String(tile.value), (col + 0.5) * cell, (row + 0.5) * cell + cell * 0.02);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  /** Where the tiles stand at this `pixelate` and `dim`: redone only when those change. */
  private pose(p: Props, hidden: Set<string>) {
    const key = JSON.stringify([this.built, p.pixelate, p.dim, p.roughness]);
    if (key === this.posed || !this.tiles) return;
    this.posed = key;
    const { picture, rise, digits } = pixelatePhases(n(p.pixelate, 1));
    const grid = this.grid, gap = n(p.gap, 0.08), depth = grid.pitch * n(p.depth, 0.3);
    // Flat, the tiles close their gaps into one surface; raised, they stand apart at full depth.
    const spread = (1 - gap * rise) / Math.max(1e-3, 1 - gap), thickness = 0.04 + 0.96 * rise;
    for (let row = 0; row < grid.rows; row++) for (let col = 0; col < grid.cols; col++) {
      const i = row * grid.cols + col, [x, y] = cellCenter(grid, row, col);
      const scale = hidden.has(`${row},${col}`) ? 0 : 1;
      this.m.makeScale(spread * scale || 1e-6, spread * scale || 1e-6, thickness * scale || 1e-6).setPosition(x, y, depth * thickness / 2);
      this.tiles.setMatrixAt(i, this.m);
    }
    this.tiles.instanceMatrix.needsUpdate = true;
    const front = depth * thickness;
    const dim = 1 - 0.85 * n(p.dim);
    this.tileMaterial.color.setScalar(dim);
    this.tileMaterial.roughness = n(p.roughness, 0.7);
    this.picturePlane.position.z = front + 0.002;
    this.picturePlane.visible = picture > 0.001 && !!this.pictureMap;
    this.pictureMaterial.color.setScalar(dim);
    this.digitsPlane.position.z = front + 0.001;
    this.digitsPlane.visible = digits > 0.001 && !!this.digitsMap;
    this.digitsMaterial.color.setScalar(dim);
    this.fade = { picture, digits };
  }

  /** The renderer sets opacity after every update; the fading planes keep their own share of it. */
  setOpacity(opacity: number) {
    super.setOpacity(opacity);
    this.pictureMaterial.opacity = this.fade.picture * opacity;
    this.digitsMaterial.opacity = this.fade.digits * opacity;
  }

  dispose() {
    this.pictureMap?.dispose();
    this.digitsMap?.dispose();
    this.tiles?.geometry.dispose();
    super.dispose();
  }
}
