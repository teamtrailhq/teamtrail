import { extractText } from './extractText';
import type { SourceKind } from './sourceKind';

/** Reads an upload's text (extractText.ts); the server may do it off its event loop (sourceWorker.ts). */
export type SourceExtract = (o: { bytes: Buffer; kind: SourceKind }) => Promise<{ text: string; note?: string }>;

/** Reads it here, on this thread. */
export const extractHere: SourceExtract = async (o) => extractText(o);
