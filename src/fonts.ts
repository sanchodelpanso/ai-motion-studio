// The faces the pages draw canvas text in, loaded before the first frame.

/** Canvas text must not be drawn with a fallback font, or frames differ between runs. */
export async function loadFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([
    document.fonts.load(`400 64px "DM Sans Variable"`),
    document.fonts.load(`700 64px "DM Sans Variable"`),
    document.fonts.load(`400 64px "DM Mono"`),
    document.fonts.load(`500 64px "DM Mono"`),
    document.fonts.load(`700 64px "Roboto Condensed"`),
  ]).catch(() => undefined);
}
