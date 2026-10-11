// The faces the looks draw their words in, loaded before a canvas is drawn: canvas text set in a fallback face
// would differ from run to run. A face that fails leaves its fallback.
const FAMILIES = ['"Archivo Variable"', '"DM Sans Variable"', '"Source Serif 4 Variable"', '"JetBrains Mono"', '"DM Mono"', '"Roboto Condensed"'], WEIGHTS = [400, 500, 600, 700, 800];

export async function loadLookFaces(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(FAMILIES.flatMap(f => WEIGHTS.map(w => document.fonts.load(`${w} 24px ${f}`).catch(() => []))));
}
