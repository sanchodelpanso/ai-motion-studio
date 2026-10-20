// A file the creator attached to a chat message, as the chat's model reads it (the attachment tool): its words for
// anything written (text and code, PDF, Word, PowerPoint, Excel, RTF and the rest macOS's textutil reads), frames for
// a clip, the picture for an image the page could not send as one, and what it is (type, size, length) for the rest.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import JSZip from 'jszip';
import { sizeText } from '../../src/chat/types.ts';
import { parsePptx } from '../pptx.ts';

const run = promisify(execFile);
const exec = (bin: string, args: string[]) => run(bin, args, { maxBuffer: 64_000_000, timeout: 90_000, encoding: 'buffer' }).then(r => r.stdout);
const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg', FFPROBE = () => process.env.FFPROBE_PATH || 'ffprobe';

export interface FileReading {
  /** What the file is, in a line: "report.pdf, a PDF, 2.1 MB". */
  about: string;
  /** Its words, whole: the tool hands them out a window at a time. */
  text?: string;
  /** Pictures of it: a clip's frames, a scanned PDF's first page, an image. */
  pictures?: { data: string; mime: string; caption: string }[];
  /** Why its words or pictures could not be read, when they could not. */
  unread?: string;
}

const TEXT_EXT = /^(txt|md|markdown|csv|tsv|json|jsonl|json5|ya?ml|toml|xml|html?|css|svg|srt|vtt|ass|log|ini|cfg|conf|env|sh|zsh|bash|py|rb|go|rs|java|kt|swift|c|h|cc|cpp|hpp|cs|m|mm|js|mjs|cjs|jsx|ts|tsx|vue|svelte|php|pl|lua|r|sql|graphql|tex|bib|rst|org|glsl|wgsl|frag|vert|ipynb)$/;
const VIDEO_EXT = /^(mp4|m4v|mov|webm|mkv|avi|mpg|mpeg|wmv|flv|3gp)$/;
const AUDIO_EXT = /^(mp3|wav|m4a|aac|ogg|oga|opus|flac|aif|aiff|wma)$/;
const IMAGE_EXT = /^(png|jpe?g|webp|gif|heic|heif|tiff?|bmp|ico|avif)$/;
const TEXTUTIL_EXT = /^(rtf|rtfd|doc|odt|wordml|webarchive|pages)$/;

const decodeXml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');

/** Words when the bytes are UTF-8 text (no NULs, every sequence whole), else null. */
function asText(bytes: Buffer): string | null {
  if (bytes.subarray(0, 8000).includes(0)) return null;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, ''); } catch { return null; }
}

/** A PDF's words: Poppler's pdftotext when it is installed, else macOS's own PDFKit. */
async function pdfText(file: string): Promise<string> {
  try { return (await exec('pdftotext', ['-layout', '-enc', 'UTF-8', file, '-'])).toString('utf8'); } catch { /* not installed */ }
  const jxa = `ObjC.import('PDFKit'); const d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(${JSON.stringify(file)})); d.isNil() ? '' : ObjC.unwrap(d.string);`;
  return (await exec('osascript', ['-l', 'JavaScript', '-e', jxa])).toString('utf8');
}

async function docxText(bytes: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(bytes), xml = await zip.file('word/document.xml')?.async('text');
  if (!xml) throw new Error('It has no document in it.');
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map(p => decodeXml(p[0].replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<w:t(?: [^>]*)?>([\s\S]*?)<\/w:t>|<[^>]+>/g, (_, t) => t ?? ''))).join('\n');
}

/** A workbook's sheets, each as tab-separated rows. */
async function xlsxText(bytes: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  const shared = [...((await zip.file('xl/sharedStrings.xml')?.async('text')) ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map(m => decodeXml([...m[1].matchAll(/<t(?: [^>]*)?>([\s\S]*?)<\/t>/g)].map(t => t[1]).join('')));
  const book = (await zip.file('xl/workbook.xml')?.async('text')) ?? '', rels = (await zip.file('xl/_rels/workbook.xml.rels')?.async('text')) ?? '';
  const targets = new Map([...rels.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g)].map(m => [m[1], m[2].replace(/^\/?xl\//, '')]));
  const sheets = [...book.matchAll(/<sheet\b[^>]*\bname="([^"]*)"[^>]*\br:id="([^"]+)"/g)].map(m => ({ name: decodeXml(m[1]), file: `xl/${targets.get(m[2]) ?? ''}` }));
  const col = (ref: string) => [...ref.replace(/\d+$/, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const out: string[] = [];
  for (const s of sheets) {
    const xml = await zip.file(s.file)?.async('text');
    if (!xml) continue;
    const rows = [...xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)].map(r => {
      const cells: string[] = [];
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = /\br="([A-Z]+\d+)"/.exec(c[1])?.[1], type = /\bt="(\w+)"/.exec(c[1])?.[1], body = c[2] ?? '';
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1], inline = /<t(?: [^>]*)?>([\s\S]*?)<\/t>/.exec(body)?.[1];
        cells[ref ? col(ref) : cells.length] = type === 's' ? shared[Number(v)] ?? '' : decodeXml(inline ?? v ?? '');
      }
      return Array.from(cells, x => (x ?? '').replace(/[\t\n]/g, ' ')).join('\t');
    });
    out.push(`## Sheet "${s.name}" (${rows.length} rows)\n${rows.join('\n')}`);
  }
  return out.join('\n\n');
}

async function pptxText(bytes: Buffer, name: string): Promise<string> {
  const deck = await parsePptx(bytes, name);
  return deck.slides.map(s => [`## Slide ${s.number}${s.title ? `: ${s.title}` : ''}`, s.text, s.notes ? `Speaker notes: ${s.notes}` : ''].filter(Boolean).join('\n')).join('\n\n');
}

async function zipList(bytes: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(bytes), entries = Object.values(zip.files).filter(f => !f.dir);
  return `${entries.length} files in it:\n${entries.slice(0, 500).map(f => f.name).join('\n')}${entries.length > 500 ? `\n…and ${entries.length - 500} more` : ''}`;
}

/** "30000/1001" as 29.97. */
const fps = (rate?: string) => { const [n, d] = (rate ?? '').split('/').map(Number); return n && d ? Math.round(n / d * 100) / 100 : 0; };

/** A clip's or a sound's length and streams, from ffprobe. */
async function probe(file: string): Promise<{ seconds?: number; line: string }> {
  const raw = JSON.parse((await exec(FFPROBE(), ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels', '-of', 'json', file])).toString('utf8')) as
    { format?: { duration?: string }; streams?: { codec_type: string; codec_name?: string; width?: number; height?: number; r_frame_rate?: string; sample_rate?: string; channels?: number }[] };
  const seconds = Number(raw.format?.duration) || undefined;
  const streams = (raw.streams ?? []).map(s => s.codec_type === 'video'
    ? `video ${s.codec_name} ${s.width}×${s.height}${fps(s.r_frame_rate) ? ` at ${fps(s.r_frame_rate)} fps` : ''}`
    : s.codec_type === 'audio' ? `audio ${s.codec_name}${s.sample_rate ? ` ${s.sample_rate} Hz` : ''}${s.channels ? `, ${s.channels === 1 ? 'mono' : s.channels === 2 ? 'stereo' : `${s.channels} channels`}` : ''}` : s.codec_type);
  return { seconds, line: [seconds && `${Math.round(seconds * 10) / 10} s long`, ...streams].filter(Boolean).join(', ') };
}

/** Frames of a clip at moments through it, 768 px wide, as JPEGs. */
async function frames(file: string, seconds: number, count: number): Promise<{ data: string; mime: string; caption: string }[]> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'chat-frames-'));
  try {
    const at = Array.from({ length: count }, (_, i) => Math.round(seconds * (i + 0.5) / count * 10) / 10);
    return await Promise.all(at.map(async (t, i) => {
      const out = path.join(dir, `${i}.jpg`);
      await exec(FFMPEG(), ['-v', 'error', '-ss', String(t), '-i', file, '-frames:v', '1', '-vf', 'scale=768:-2', '-q:v', '4', '-y', out]);
      return { data: (await readFile(out)).toString('base64'), mime: 'image/jpeg', caption: `at ${t} s` };
    }));
  } finally { await rm(dir, { recursive: true, force: true }); }
}

/** A picture macOS's sips can open (HEIC, TIFF, a PDF's first page…), as a JPEG at most 1600 px across. */
async function viaSips(file: string, caption: string): Promise<{ data: string; mime: string; caption: string }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'chat-sips-'));
  try {
    const out = path.join(dir, 'out.jpg');
    await exec('sips', ['-s', 'format', 'jpeg', '-Z', '1600', file, '--out', out]);
    return { data: (await readFile(out)).toString('base64'), mime: 'image/jpeg', caption };
  } finally { await rm(dir, { recursive: true, force: true }); }
}

const kindOf = (ext: string, mime: string) =>
  ext === 'pdf' ? 'a PDF' : ext === 'docx' ? 'a Word document' : ext === 'pptx' ? 'a PowerPoint deck' : ext === 'xlsx' ? 'an Excel workbook'
  : VIDEO_EXT.test(ext) || mime.startsWith('video/') ? 'a video' : AUDIO_EXT.test(ext) || mime.startsWith('audio/') ? 'a sound'
  : IMAGE_EXT.test(ext) || mime.startsWith('image/') ? 'a picture' : ext === 'zip' ? 'a zip archive' : TEXTUTIL_EXT.test(ext) ? 'a document' : TEXT_EXT.test(ext) ? 'text' : mime;

/** Read an attached file for the model: what it is, and its words or pictures where they can be had. */
export async function readAttached(file: string, name: string, mime: string): Promise<FileReading> {
  const ext = path.extname(name).slice(1).toLowerCase(), bytes = await readFile(file), kind = kindOf(ext, mime);
  const about = `${name}, ${kind}, ${sizeText(bytes.length)}`;
  const unread = (why: unknown) => ({ about, unread: `${(why as Error)?.message ?? why}`.split('\n')[0].slice(0, 300) });
  try {
    if (ext === 'pdf' || mime === 'application/pdf') {
      const text = (await pdfText(file)).trim();
      // A scan has no words: its first page is shown instead.
      if (text) return { about, text };
      return { about: `${about} (no text in it: a scan, its first page shown)`, pictures: [await viaSips(file, 'page 1')] };
    }
    if (ext === 'docx') return { about, text: await docxText(bytes) };
    if (ext === 'pptx') return { about, text: await pptxText(bytes, name) };
    if (ext === 'xlsx') return { about, text: await xlsxText(bytes) };
    if (ext === 'zip') return { about, text: await zipList(bytes) };
    if (TEXTUTIL_EXT.test(ext)) return { about, text: (await exec('textutil', ['-convert', 'txt', '-stdout', file])).toString('utf8') };
    if (VIDEO_EXT.test(ext) || mime.startsWith('video/')) {
      const p = await probe(file);
      return { about: `${about}: ${p.line}`, pictures: p.seconds ? await frames(file, p.seconds, 4) : [] };
    }
    if (AUDIO_EXT.test(ext) || mime.startsWith('audio/')) return { about: `${about}: ${(await probe(file)).line}`, unread: 'A sound has no words to read here: what is said in it is not transcribed.' };
    if (ext !== 'svg' && (IMAGE_EXT.test(ext) || mime.startsWith('image/'))) {
      const native = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' } as Record<string, string>)[ext];
      return { about, pictures: [native && bytes.length < 5_000_000 ? { data: bytes.toString('base64'), mime: native, caption: name } : await viaSips(file, name)] };
    }
    const text = asText(bytes);
    if (text !== null) return { about, text };
    return { about, unread: 'It is not text, and not a kind of file the chat can read: only what it is shows.' };
  } catch (e) { return unread(e); }
}

/** The attached files of a chat's files folder, by id: "file-…" → its name on disk. */
export async function attachedFile(dir: string, id: string): Promise<string | undefined> {
  return (await readdir(dir).catch(() => [] as string[])).find(f => f === id || f.startsWith(`${id}.`));
}
