import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractText } from '../src/sources/extractText';
import { pdfText } from '../src/sources/pdfText';
import { makePdf, makeSimplePdf } from './sourcesFixtures';

const read = (bytes: Buffer) => extractText({ bytes, kind: 'pdf' });

test('plain Tj text, with escapes and nested parentheses, lines by position', () => {
  const content =
    'BT /F1 12 Tf 72 720 Td (Discovery call \\(notes\\)) Tj 0 -14 Td (Budget: 10\\05150 \\(approx\\) (sic)) Tj ET\n' +
    "BT 1 0 0 1 72 680 Tm (Next line) Tj (Quoted) ' ET";
  const { text, note } = read(makeSimplePdf([content]));
  assert.equal(note, undefined);
  assert.equal(text, '## Page 1\n\nDiscovery call (notes)\nBudget: 10)50 (approx) (sic)\nNext line\nQuoted');
});

test('TJ arrays: small kerning joins, a wide gap is a space', () => {
  const content = 'BT /F1 12 Tf [(Hel) -20 (lo) -400 (wor) 10 (ld) -250 (again)] TJ ET';
  assert.equal(read(makeSimplePdf([content])).text, '## Page 1\n\nHello world again');
});

test('a FlateDecode content stream, and WinAnsi bytes', () => {
  const content = 'BT /F1 12 Tf (Compressed text \\223quoted\\224 \\226 caf\\351 ok) Tj ET';
  assert.equal(read(makeSimplePdf([content], { flate: true })).text, '## Page 1\n\nCompressed text “quoted” – café ok');
});

test('a Type0 font through its ToUnicode CMap: bfchar, bfrange to a start and to an array, hex strings', () => {
  const cmap = [
    '/CIDInit /ProcSet findresource begin 12 dict begin begincmap',
    '1 begincodespacerange <0000> <FFFF> endcodespacerange',
    '2 beginbfchar <0001> <0048> <0002> <00E9> endbfchar',
    '2 beginbfrange <0010> <0012> <0061> <0020> <0021> [<0020> <D83DDE00>] endbfrange',
    'endcmap CMapName currentdict /CMap defineresource pop end end',
  ].join('\n');
  const pdf = makePdf([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' },
    { dict: '<< /Type /Page /Parent 2 0 R /Resources << /Font << /C0 5 0 R >> >> /Contents 4 0 R >>' },
    { dict: '<< >>', stream: 'BT /C0 11 Tf <0001000200100011001200200021> Tj ET', flate: true },
    { dict: '<< /Type /Font /Subtype /Type0 /BaseFont /ABC+Font /Encoding /Identity-H /ToUnicode 6 0 R >>' },
    { dict: '<< >>', stream: cmap, flate: true },
  ]);
  assert.equal(read(pdf).text, '## Page 1\n\nHéabc 😀');
});

test('pages follow the page tree, not the order of the objects', () => {
  const pdf = makePdf([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: '<< /Type /Pages /Kids [6 0 R 4 0 R] /Count 2 /Resources << /Font << /F1 3 0 R >> >> >>' },
    { dict: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>' },
    { dict: '<< /Type /Page /Parent 2 0 R /Contents 5 0 R >>' },
    { dict: '<< >>', stream: 'BT /F1 12 Tf (Second page here) Tj ET' },
    { dict: '<< /Type /Page /Parent 2 0 R /Contents [7 0 R 8 0 R] >>' },
    { dict: '<< >>', stream: 'BT /F1 12 Tf (First page, ) Tj' },
    { dict: '<< >>', stream: '(two streams) Tj ET' },
  ]);
  assert.equal(read(pdf).text, '## Page 1\n\nFirst page, two streams\n\n## Page 2\n\nSecond page here');
});

test('an inline image is skipped and form XObjects are read', () => {
  const pdf = makePdf([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' },
    {
      dict: '<< /Type /Page /Parent 2 0 R /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> /XObject << /X1 6 0 R >> >> >>',
    },
    { dict: '<< >>', stream: 'BI /W 2 /H 1 /BPC 8 /CS /G ID \x00(Tj)\xff EI\nBT /F1 9 Tf (Before form) Tj ET /X1 Do' },
    { dict: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>' },
    { dict: '<< /Type /XObject /Subtype /Form /BBox [0 0 1 1] >>', stream: 'BT /F1 9 Tf 0 -20 Td (Inside form) Tj ET' },
  ]);
  assert.equal(read(pdf).text, '## Page 1\n\nBefore form\nInside form');
});

test('an encrypted PDF gives no text and says so', () => {
  const pdf = makeSimplePdf(['BT /F1 12 Tf (secret) Tj ET']);
  const encrypted = Buffer.from(pdf.toString('latin1').replace('/Root 1 0 R', '/Root 1 0 R /Encrypt 9 0 R'), 'latin1');
  assert.deepEqual(read(encrypted), { text: '', note: 'This PDF is encrypted: no text could be read.' });
});

test('a PDF with no text, or garbage after the header, gives a note and never throws', () => {
  assert.match(read(makeSimplePdf(['0 0 m 10 10 l S'])).note ?? '', /No text could be read from this PDF/);
  const garbage = Buffer.concat([
    Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R'),
    Buffer.alloc(5000, 0xab),
  ]);
  const got = read(garbage);
  assert.equal(got.text, '');
  assert.match(got.note ?? '', /No text could be read/);
});

test('without a page tree, every untyped stream is read', () => {
  const pdf = makePdf([{ dict: '<< /Type /Font >>' }, { dict: '<< >>', stream: 'BT (Loose text in a stream) Tj ET' }]);
  assert.equal(pdfText(pdf).text.trim(), 'Loose text in a stream');
});

test('objects inside an object stream are found', () => {
  const header = '3 0 4 47 ';
  const objs = '<< /Type /Page /Parent 2 0 R /Contents 6 0 R >> << /Type /Font /Subtype /Type1 >>';
  const pdf = makePdf([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: '<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << /F1 4 0 R >> >> >>' },
    { dict: '<< /Type /Null >>' },
    { dict: '<< /Type /Null >>' },
    { dict: `<< /Type /ObjStm /N 2 /First ${header.length} >>`, stream: header + objs, flate: true },
    { dict: '<< >>', stream: 'BT /F1 9 Tf (From an object stream) Tj ET' },
  ]);
  const scanned = Buffer.from(
    pdf
      .toString('latin1')
      .replace(/3 0 obj\n<< \/Type \/Null >>\nendobj\n/, '')
      .replace(/4 0 obj\n<< \/Type \/Null >>\nendobj\n/, ''),
    'latin1',
  );
  assert.equal(read(scanned).text, '## Page 1\n\nFrom an object stream');
});
