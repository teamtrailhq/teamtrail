import { drawingText } from './drawingText';
import { ooxmlRels } from './ooxmlRels';
import { readZip } from './zipEntries';

const SLIDE = /^ppt\/slides\/slide(\d+)\.xml$/;
const wanted = (name: string) =>
  SLIDE.test(name) ||
  /^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/.test(name) ||
  /^ppt\/notesSlides\/[^/]+\.xml$/.test(name);

/** The notes of one slide, through its relationships, or empty. */
function notesOf(parts: Map<string, Buffer>, n: number): string {
  const rels = parts.get(`ppt/slides/_rels/slide${n}.xml.rels`);
  if (!rels) return '';
  const target = ooxmlRels({ xml: rels.toString('utf8'), partDir: 'ppt/slides' }).find((r) =>
    r.type.endsWith('/notesSlide'),
  )?.target;
  const notes = target ? parts.get(target) : undefined;
  return notes ? drawingText(notes.toString('utf8')).trim() : '';
}

/**
 * The text of a PowerPoint file, slide by slide in their numbers' order: `## Slide N`, its text, and its speaker
 * notes after `Notes:`.
 */
export function pptxText(bytes: Buffer): string {
  const parts = readZip(bytes, wanted);
  const slides = [...parts.keys()]
    .map((name) => Number(SLIDE.exec(name)?.[1]))
    .filter((n) => Number.isInteger(n))
    .sort((a, b) => a - b);
  return slides
    .map((n) => {
      const text = drawingText(parts.get(`ppt/slides/slide${n}.xml`)?.toString('utf8') ?? '').trim();
      const notes = notesOf(parts, n);
      const notesPart = notes ? `\n\nNotes:\n${notes}` : '';
      return `## Slide ${n}\n\n${text}${notesPart}`;
    })
    .join('\n\n');
}
