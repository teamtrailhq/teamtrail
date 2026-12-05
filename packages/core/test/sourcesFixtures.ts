import { deflateRawSync, deflateSync } from 'node:zlib';

/*
 * Builders for trail source tests: zips (and the Office files inside them) and small PDFs, made in memory.
 */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const byte of b) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ZipInput = Record<string, string | Buffer>;

/** A zip of the given files, deflated unless `store`. */
export function makeZip(files: ZipInput, o: { store?: boolean } = {}): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const packed = o.store ? data : deflateRawSync(data);
    const nameBytes = Buffer.from(name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x800, 6);
    local.writeUInt16LE(o.store ? 0 : 8, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x800, 8);
    central.writeUInt16LE(o.store ? 0 : 8, 10);
    central.writeUInt32LE(crc32(data), 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, packed);
    centrals.push(central, nameBytes);
    offset += 30 + nameBytes.length + packed.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';

/** A Word file whose body is the given `<w:body>` content. */
export function makeDocx(body: string): Buffer {
  return makeZip({
    '[Content_Types].xml': '<?xml version="1.0"?><Types/>',
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document ${W}><w:body>${body}</w:body></w:document>`,
  });
}

export const para = (text: string) => `<w:p><w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;

const A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';
const shape = (lines: string[]) =>
  `<p:sp><p:txBody>${lines.map((l) => `<a:p><a:r><a:t>${l}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`;
const NOTES_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide';

/** A presentation with the given slides by number, each with its lines and optional speaker notes. */
export function makePptx(slides: Record<number, { lines: string[]; notes?: string }>): Buffer {
  const files: ZipInput = { 'ppt/presentation.xml': '<p:presentation/>' };
  for (const [n, slide] of Object.entries(slides)) {
    files[`ppt/slides/slide${n}.xml`] =
      `<p:sld ${A}><p:cSld><p:spTree>${shape(slide.lines)}</p:spTree></p:cSld></p:sld>`;
    if (!slide.notes) continue;
    files[`ppt/slides/_rels/slide${n}.xml.rels`] =
      `<Relationships><Relationship Id="rId2" Type="${NOTES_TYPE}" Target="../notesSlides/notesSlide${n}.xml"/></Relationships>`;
    files[`ppt/notesSlides/notesSlide${n}.xml`] =
      `<p:notes ${A}>${shape([slide.notes])}<a:p><a:fld type="slidenum"><a:t>${n}</a:t></a:fld></a:p></p:notes>`;
  }
  return makeZip(files);
}

/** A workbook with one sheet: shared strings, an inline string, a number and a boolean. */
export function makeXlsx(): Buffer {
  return makeZip({
    'xl/workbook.xml':
      '<workbook><sheets><sheet name="Budget &amp; plan" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<Relationships><Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/sharedStrings.xml':
      '<sst><si><t>Item</t></si><si><r><t>Co</t></r><r><t>st</t></r></si><si><t>Rent</t></si></sst>',
    'xl/worksheets/sheet1.xml':
      '<worksheet><sheetData>' +
      '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>1200</v></c></row>' +
      '<row r="3"><c r="A3" t="inlineStr"><is><t>Paid</t></is></c><c r="B3" t="b"><v>1</v></c></row>' +
      '</sheetData></worksheet>',
  });
}

export type PdfObjectInput = { dict: string; stream?: Buffer | string; flate?: boolean };

/** A PDF of the given objects, numbered from 1, with a cross-reference table and a trailer naming object 1 as root. */
export function makePdf(objects: PdfObjectInput[], o: { trailerExtra?: string } = {}): Buffer {
  const parts: Buffer[] = [Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
  const offsets: number[] = [];
  let length = parts[0].length;
  objects.forEach((obj, i) => {
    offsets.push(length);
    const raw = obj.stream === undefined ? undefined : Buffer.from(obj.stream as string | Buffer);
    const data = raw && obj.flate ? deflateSync(raw) : raw;
    const filter = obj.flate ? ' /Filter /FlateDecode' : '';
    const dict = data ? obj.dict.replace(/>>\s*$/, ` /Length ${data.length}${filter} >>`) : obj.dict;
    const chunk = data
      ? Buffer.concat([
          Buffer.from(`${i + 1} 0 obj\n${dict}\nstream\n`, 'latin1'),
          data,
          Buffer.from('\nendstream\nendobj\n'),
        ])
      : Buffer.from(`${i + 1} 0 obj\n${dict}\nendobj\n`, 'latin1');
    parts.push(chunk);
    length += chunk.length;
  });
  const xref = [
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`,
    ...offsets.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`),
  ];
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R${o.trailerExtra ?? ''} >>\nstartxref\n${length}\n%%EOF\n`;
  parts.push(Buffer.from(xref.join('') + trailer, 'latin1'));
  return Buffer.concat(parts);
}

/** A one-font PDF whose pages have the given content streams (object 1 catalog, 2 pages, 3 font, then pages). */
export function makeSimplePdf(pages: string[], o: { flate?: boolean; font?: string } = {}): Buffer {
  const font = o.font ?? '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
  const pageObjects: PdfObjectInput[] = [];
  const kids: string[] = [];
  pages.forEach((content, i) => {
    const pageNum = 4 + i * 2;
    kids.push(`${pageNum} 0 R`);
    pageObjects.push({ dict: `<< /Type /Page /Parent 2 0 R /Contents ${pageNum + 1} 0 R >>` });
    pageObjects.push({ dict: '<< >>', stream: content, flate: o.flate });
  });
  return makePdf([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    {
      dict: `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${pages.length} /Resources << /Font << /F1 3 0 R >> >> >>`,
    },
    { dict: font },
    ...pageObjects,
  ]);
}

/** A seeded pseudo-random generator, so fuzzing is the same on every run. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
