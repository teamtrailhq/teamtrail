import type { SourceKind } from './sourceKind';

/** Reads an upload's text (extractText.ts); the server may do it off its event loop (extractInWorker.ts). */
export type SourceExtract = (o: { bytes: Buffer; kind: SourceKind }) => Promise<{ text: string; note?: string }>;
