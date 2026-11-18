// The grade a take can turn (2026-11-19, final touches): an invisible node whose channels the look reads each frame.
// Channel past: 0 the present day → 1 the 1968–1985 flashback (amber-sepia midtones, lower contrast, moving 16 mm grain).
function build() { return new THREE.Group(); }
function update(o, p, ch, x) {
  DS.grade = DS.grade || { past: 0, t: 0 };
  DS.grade.past = DS.clamp01(Number(ch.past) || 0);
  DS.grade.t = Number(x?.t ?? x?.time ?? 0) || 0;
}
