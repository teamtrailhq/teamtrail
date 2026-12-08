import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { extractText } from './extractText';
import type { SourceExtract } from './sourceExtract';
import type { SourceKind } from './sourceKind';

const TAG = 'teamtrailSourceWorker';

/** How long one file may take to read before its worker is stopped. */
const READ_MS = 120_000;

type Job = { bytes: Uint8Array; kind: SourceKind };

/**
 * In a worker `extractInWorker` started: reads the one upload it is handed, answers with its text and returns true.
 * The entry that starts the server calls this first and does nothing else when it returns true.
 */
export function serveSourceWorker(): boolean {
  if (isMainThread || (workerData as Record<string, unknown> | null)?.[TAG] !== true || !parentPort) return false;
  const port = parentPort;
  port.once('message', (job: Job) => {
    const bytes = Buffer.from(job.bytes.buffer, job.bytes.byteOffset, job.bytes.byteLength);
    port.postMessage(extractText({ bytes, kind: job.kind }));
  });
  return true;
}

/**
 * Reads each upload's text in a worker thread started from `entry` (a module that calls `serveSourceWorker` first),
 * so a large PDF, deck or spreadsheet never stalls the server's other requests. A file that takes too long, or
 * whose worker fails, is kept with no text and a note saying so.
 */
export function extractInWorker(entry: string, readMs = READ_MS): SourceExtract {
  return (o) =>
    new Promise((resolve) => {
      const worker = new Worker(entry, { workerData: { [TAG]: true }, stdout: true, stderr: true });
      let done = false;
      const finish = (r: { text: string; note?: string }) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        void worker.terminate();
        resolve(r);
      };
      const failed = (note: string) => () => finish({ text: '', note });
      const timer = setTimeout(failed('Reading this file took too long, so its text was not kept.'), readMs);
      worker.once('message', finish);
      worker.once('error', failed('No text could be read from this file.'));
      worker.once('exit', failed('No text could be read from this file.'));
      worker.postMessage({ bytes: o.bytes, kind: o.kind } satisfies Job);
    });
}
