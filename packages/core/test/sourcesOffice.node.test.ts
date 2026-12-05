import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractText } from '../src/sources/extractText';
import { makeDocx, makePptx, makeXlsx, makeZip, para } from './sourcesFixtures';

test('docx: paragraphs, entities, tabs, breaks and tables', () => {
  const table =
    '<w:tbl><w:tr><w:tc>' +
    para('Name') +
    '</w:tc><w:tc>' +
    para('Role') +
    '</w:tc></w:tr>' +
    '<w:tr><w:tc>' +
    para('Ada') +
    '</w:tc><w:tc>' +
    para('Lead') +
    '</w:tc></w:tr></w:tbl>';
  const body =
    para('Client call &amp; next steps') +
    '<w:p><w:r><w:t>Price &lt; &#36;10 &#x2014; </w:t><w:tab/><w:t>agreed</w:t><w:br/><w:t>by Friday</w:t></w:r></w:p>' +
    '<w:p><w:del><w:r><w:delText>removed words</w:delText></w:r></w:del></w:p>' +
    table;
  const { text, note } = extractText({ bytes: makeDocx(body), kind: 'docx' });
  assert.equal(note, undefined);
  assert.match(text, /^Client call & next steps\nPrice < \$10 — \tagreed\nby Friday\n/);
  assert.doesNotMatch(text, /removed words/);
  assert.match(text, /Name\s*\tRole/);
  assert.match(text, /Ada\s*\tLead/);
});

test('pptx: slides in number order (2 before 10), with speaker notes and no slide-number fields', () => {
  const bytes = makePptx({
    10: { lines: ['Tenth slide title', 'Q4 &quot;launch&quot;'] },
    2: { lines: ['Second slide title'], notes: 'Remember to mention pricing' },
    1: { lines: ['Welcome to the kickoff'] },
  });
  const { text } = extractText({ bytes, kind: 'pptx' });
  const order = ['## Slide 1', '## Slide 2', '## Slide 10'].map((h) => text.indexOf(h));
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
  );
  assert.ok(order.every((n) => n >= 0));
  assert.match(text, /## Slide 2\n\nSecond slide title\n\nNotes:\nRemember to mention pricing/);
  assert.match(text, /Q4 "launch"/);
  assert.doesNotMatch(text, /Notes:\n.*\n2/);
});

test('xlsx: a sheet as tab-separated rows, shared, inline and boolean cells in their columns', () => {
  const { text } = extractText({ bytes: makeXlsx(), kind: 'xlsx' });
  assert.equal(text, '## Sheet Budget & plan\n\nItem\tCost\nRent\t\t1200\nPaid\tTRUE');
});

test('an Office file with nothing readable says so', () => {
  const docx = makeZip({ 'word/document.xml': '<w:document><w:body/></w:document>' });
  assert.match(extractText({ bytes: docx, kind: 'docx' }).note ?? '', /No text could be read from this Word document/);
  assert.match(extractText({ bytes: Buffer.from('nope'), kind: 'pptx' }).note ?? '', /No text could be read/);
});

test('text and images', () => {
  const crlf = Buffer.from('\uFEFFLine one   \r\nLine two\r\n\r\n\r\n\r\nLine three\t\r\n');
  assert.deepEqual(extractText({ bytes: crlf, kind: 'text' }), { text: 'Line one\nLine two\n\nLine three' });
  assert.deepEqual(extractText({ bytes: Buffer.from([0x89, 0x50]), kind: 'image' }), {
    text: '',
    note: 'An image: no text to read.',
  });
});

test('text past two million characters is cut, with a note', () => {
  const long = Buffer.from('word '.repeat(500_000));
  const { text, note } = extractText({ bytes: long, kind: 'text' });
  assert.equal(text.length, 2_000_000);
  assert.match(note ?? '', /cut at two million/);
});
