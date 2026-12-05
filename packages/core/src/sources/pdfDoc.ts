import type { PdfValue } from './pdfValue';

/** One indirect object: its value and, for a stream, where its raw data lies in the file. */
export type PdfObject = { value?: PdfValue; stream?: { start: number; end: number } };

/** A PDF as scanned: its bytes, its objects by number (the last definition wins) and its trailer dictionaries. */
export type PdfDoc = { bytes: Buffer; objects: Map<number, PdfObject>; trailers: PdfValue[] };

/** How many bytes stream decoding may still produce, for the whole document. */
export type PdfBudget = { left: number };
