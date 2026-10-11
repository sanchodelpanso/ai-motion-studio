// PowerPoint (.pptx) parser for video planning. Extracts slides, titles, bullet points, speaker notes and the
// pictures on each slide from OpenXML presentation decks, for storyboard planning. A deck is often a picture per
// slide with its words inside the picture: the pictures are kept (by `keepPicture`: tools/board-sources.ts) so the planner and the visual
// director can see them, not only the notes.
import JSZip from 'jszip';
import path from 'node:path';
import type { PresentationAttachment, PresentationSlide } from '../src/storyboard/types.ts';

const decodeXml = (s: string): string =>
  s.replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

/** Extract text inside <a:t> elements from an XML snippet. */
function extractTextRuns(xml: string): string {
  const runs: string[] = [];
  const regex = /<a:t(?:\s+[^>]*)?>([\s\S]*?)<\/a:t>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    runs.push(decodeXml(match[1]));
  }
  return runs.join('').trim();
}

/** Extract paragraphs from a shape or text body XML. */
function extractParagraphs(shapeXml: string): string[] {
  const paragraphs: string[] = [];
  const pRegex = /<a:p(?:\s+[^>]*)?>([\s\S]*?)<\/a:p>/g;
  let match: RegExpExecArray | null;
  while ((match = pRegex.exec(shapeXml)) !== null) {
    const text = extractTextRuns(match[1]);
    if (text) paragraphs.push(text);
  }
  if (!paragraphs.length) {
    const fallbackText = extractTextRuns(shapeXml);
    if (fallbackText) paragraphs.push(fallbackText);
  }
  return paragraphs;
}

/** Raster pictures a model can read; vector ones (emf, wmf, svg) are left out. */
const PICTURE_EXT = /\.(png|jpe?g|gif|webp)$/i;
/** Smaller than this, a picture is an icon, a bullet or a logo, not slide content. */
const MIN_PICTURE_BYTES = 12_000;

/** Where each picture a slide shows is in the package, in the order the slide draws them, with its alt text. */
async function picturesOf(zip: JSZip, slidePath: string, xml: string): Promise<{ path: string; alt?: string }[]> {
  const relsFile = zip.file(slidePath.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels'));
  if (!relsFile) return [];
  const rels = new Map<string, string>();
  for (const m of (await relsFile.async('text')).matchAll(/<Relationship\s+([^>]*)\/?>/g)) {
    const id = /\bId="([^"]+)"/.exec(m[1])?.[1], target = /\bTarget="([^"]+)"/.exec(m[1])?.[1];
    if (id && target && /\/image"/.test(m[1]) && !/TargetMode="External"/.test(m[1])) rels.set(id, path.posix.normalize(path.posix.join(path.posix.dirname(slidePath), target)));
  }
  const out: { path: string; alt?: string }[] = [];
  for (const m of xml.matchAll(/<p:pic\b[\s\S]*?<\/p:pic>/g)) {
    const target = rels.get(/r:embed="([^"]+)"/.exec(m[0])?.[1] ?? '');
    if (!target || !PICTURE_EXT.test(target) || out.some(p => p.path === target)) continue;
    const alt = decodeXml(/<p:cNvPr\b[^>]*\bdescr="([^"]*)"/.exec(m[0])?.[1] ?? '').trim();
    out.push({ path: target, ...(alt && { alt }) });
  }
  return out;
}

/**
 * Parse an OpenXML PowerPoint (.pptx) file buffer into a structured presentation attachment. With `keepPicture`,
 * each slide's pictures are handed to it (bytes and extension) and the slide lists what it returns for each.
 */
export async function parsePptx(buffer: Buffer | Uint8Array, filename = 'presentation.pptx', keepPicture?: (bytes: Uint8Array, ext: string) => Promise<string>): Promise<PresentationAttachment> {
  const zip = await JSZip.loadAsync(buffer);

  // 1. Determine slide file paths in order from presentation.xml and presentation.xml.rels
  const slidePaths: string[] = [];
  const presXmlFile = zip.file('ppt/presentation.xml');
  const presRelsFile = zip.file('ppt/_rels/presentation.xml.rels');

  if (presXmlFile && presRelsFile) {
    try {
      const presXml = await presXmlFile.async('text');
      const presRels = await presRelsFile.async('text');

      // Map r:id to target filename from presentation.xml.rels
      const relsMap = new Map<string, string>();
      const relRegex = /<Relationship\s+[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g;
      let m: RegExpExecArray | null;
      while ((m = relRegex.exec(presRels)) !== null) {
        relsMap.set(m[1], m[2]);
      }

      // Read <p:sldId id="..." r:id="..."/> in order
      const sldRegex = /<p:sldId\s+[^>]*r:id="([^"]+)"/g;
      while ((m = sldRegex.exec(presXml)) !== null) {
        const target = relsMap.get(m[1]);
        if (target) {
          const fullPath = target.startsWith('ppt/') ? target : `ppt/${target.replace(/^\.\//, '')}`;
          if (zip.file(fullPath)) slidePaths.push(fullPath);
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback: discover slide files by regex pattern if rels resolution had 0 slides
  if (!slidePaths.length) {
    const pattern = /^ppt\/slides\/slide(\d+)\.xml$/;
    const found: { path: string; num: number }[] = [];
    zip.forEach((path, entry) => {
      if (!entry.dir) {
        const match = pattern.exec(path);
        if (match) found.push({ path, num: parseInt(match[1], 10) });
      }
    });
    found.sort((a, b) => a.num - b.num);
    for (const f of found) slidePaths.push(f.path);
  }

  if (!slidePaths.length) {
    throw new Error('No slides found in the PowerPoint presentation file.');
  }

  // 2. Parse each slide
  const slides: PresentationSlide[] = [];

  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const slideFile = zip.file(slidePath);
    if (!slideFile) continue;

    const xml = await slideFile.async('text');

    // Find shapes
    const shapeRegex = /<p:sp(?:\s+[^>]*)?>([\s\S]*?)<\/p:sp>/g;
    let shapeMatch: RegExpExecArray | null;

    let title = '';
    const bullets: string[] = [];
    const allParas: string[] = [];

    while ((shapeMatch = shapeRegex.exec(xml)) !== null) {
      const shapeContent = shapeMatch[1];
      const isTitlePlaceholder = /<p:ph\s+[^>]*type="(?:title|ctrTitle)"/i.test(shapeContent);
      const paras = extractParagraphs(shapeContent);

      if (!paras.length) continue;

      if (isTitlePlaceholder && !title) {
        title = paras.join(' ');
      } else {
        for (const p of paras) {
          bullets.push(p);
          allParas.push(p);
        }
      }
    }

    // Also look for table cells if any
    const tableRegex = /<a:tbl(?:\s+[^>]*)?>([\s\S]*?)<\/a:tbl>/g;
    let tableMatch: RegExpExecArray | null;
    while ((tableMatch = tableRegex.exec(xml)) !== null) {
      const tblParas = extractParagraphs(tableMatch[1]);
      for (const tp of tblParas) bullets.push(tp);
    }

    // If no title placeholder was found, use the first paragraph as title if available
    if (!title && bullets.length > 0) {
      title = bullets.shift()!;
    }
    if (!title) {
      title = `Slide ${i + 1}`;
    }

    // Extract speaker notes if any
    let notes: string | undefined;
    const slideNumMatch = /slide(\d+)\.xml$/.exec(slidePath);
    const slideNum = slideNumMatch ? slideNumMatch[1] : String(i + 1);

    // Look for notesSlide file corresponding to this slide
    const notesPath = `ppt/notesSlides/notesSlide${slideNum}.xml`;
    const notesFile = zip.file(notesPath);
    if (notesFile) {
      try {
        const notesXml = await notesFile.async('text');
        // Notes shapes usually exclude type="slNum"
        const notesShapes = /<p:sp(?:\s+[^>]*)?>([\s\S]*?)<\/p:sp>/g;
        let nsMatch: RegExpExecArray | null;
        const notesLines: string[] = [];
        while ((nsMatch = notesShapes.exec(notesXml)) !== null) {
          const nsContent = nsMatch[1];
          if (/<p:ph\s+[^>]*type="(?:slNum|dt|hdr|ftr)"/i.test(nsContent)) continue;
          const paras = extractParagraphs(nsContent);
          for (const np of paras) {
            // Exclude slide title repetition in notes header if identical
            if (np !== title) notesLines.push(np);
          }
        }
        if (notesLines.length) notes = notesLines.join('\n');
      } catch {
        // notes optional
      }
    }

    // Its pictures, kept for the models that plan and direct from it
    const pictures: string[] = [], alts: string[] = [];
    if (keepPicture) {
      for (const pic of await picturesOf(zip, slidePath, xml)) {
        const bytes = await zip.file(pic.path)?.async('uint8array');
        if (!bytes || bytes.length < MIN_PICTURE_BYTES) continue;
        pictures.push(await keepPicture(bytes, path.posix.extname(pic.path).slice(1).toLowerCase()));
        if (pic.alt) alts.push(pic.alt);
      }
    }

    const slideTextParts: string[] = [title];
    if (bullets.length) slideTextParts.push(...bullets);
    if (alts.length) slideTextParts.push(...alts.map(a => `Picture: ${a}`));
    if (notes) slideTextParts.push(`Notes: ${notes}`);

    slides.push({
      number: i + 1,
      title,
      bullets,
      notes,
      text: slideTextParts.join('\n'),
      ...(pictures.length && { pictures }),
      ...(alts.length && { pictureAlts: alts }),
    });
  }

  // 3. Format overall summary
  const summaryLines: string[] = [
    `# Presentation: ${filename} (${slides.length} slide${slides.length === 1 ? '' : 's'})`,
    '',
  ];

  for (const s of slides) {
    summaryLines.push(`## Slide ${s.number}: ${s.title}`);
    for (const b of s.bullets) {
      summaryLines.push(`- ${b}`);
    }
    if (s.pictures?.length) {
      summaryLines.push(`Pictures on this slide: ${s.pictures.length}${s.bullets.length ? '' : ' (the slide\'s content is in its pictures)'}`);
      for (const a of s.pictureAlts ?? []) summaryLines.push(`- Picture: ${a}`);
    }
    if (s.notes) {
      summaryLines.push(`Speaker Notes: ${s.notes}`);
    }
    summaryLines.push('');
  }

  return {
    filename,
    slideCount: slides.length,
    slides,
    summaryText: summaryLines.join('\n').trim(),
  };
}
