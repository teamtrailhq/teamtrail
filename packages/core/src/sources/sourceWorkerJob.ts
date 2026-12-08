import type { SourceKind } from './sourceKind';

/** What a source worker is handed: the upload's bytes and the kind they were sniffed as. */
export type SourceWorkerJob = { bytes: Uint8Array; kind: SourceKind };
