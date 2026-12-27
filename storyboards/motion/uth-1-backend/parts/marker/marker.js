// A rider's marker: a sign on a post (a Blender model), its number printed on the sign. Rider 7103 is always the
// square dark one, rider 4821 always the round teal one (p.kind). The sign faces +z; turn the node to face the camera.
function build(p) {
  const round = p.kind === 'round', g = model(String(p.src)); g.name = 'marker';
  const w = round ? 106 : 112, h = round ? 106 : 92, cy = round ? 157 : 150;
  g.add(decalFront(w, h, (c, W, H) => write(c, String(p.text ?? ''), W / 2, H / 2 + 1, 25, { align: 'center', col: '#F4F2EC', face: 'code' }), { y: cy - h / 2, z: 8.2 }));
  return g;
}
