{
  version: 1,
  // A fluoro-pink square with a teal offset: printed slightly out of register.
  measure() { return { layout: [-17, -17, 34, 34], ink: [-17, -17, 40, 40], anchors: { center: [0, 0] }, parts: {} }; },
  draw(c) { c.fillStyle = P.ink; rr(c, -13, -13, 30, 30, 3); c.fill(); c.fillStyle = P.accent; rr(c, -17, -17, 30, 30, 3); c.fill(); }
}
