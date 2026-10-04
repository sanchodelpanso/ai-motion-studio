// Palette colours as the shaders take them: encoded sRGB in 0–1, exactly the bytes Canvas would write. The
// art-directed materials here are display-referred (no lighting), so they interpolate, dither, blend and output in
// encoded sRGB, as Canvas does; there is no linear-light stage to convert into or out of.
export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
