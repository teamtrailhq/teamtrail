import { Worker } from 'node:worker_threads';
import { slotQueue } from './slotQueue';
import type { SourceExtract } from './sourceExtract';
import type { SourceWorkerJob } from './sourceWorkerJob';
import { SOURCE_WORKER_TAG } from './sourceWorkerTag';

/** How long one file may take to read before its worker is stopped. */
const READ_MS = 120_000;

/** How many files are read at once; the others wait their turn. */
const AT_ONCE = 2;

const NO_TEXT = 'No text could be read from this file.';

type Read = { text: string; note?: string };

/** Reads one file in a new worker; any failure, starting it included, keeps the file with no text and a note. */
function readOne(entry: string, readMs: number, job: SourceWorkerJob): Promise<Read> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(entry, { workerData: { [SOURCE_WORKER_TAG]: true }, stdout: true, stderr: true });
    } catch {
      resolve({ text: '', note: NO_TEXT });
      return;
    }
    let done = false;
    const finish = (r: Read) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      void worker.terminate();
      resolve(r);
    };
    const failed = (note: string) => () => finish({ text: '', note });
    const timer = setTimeout(failed('Reading this file took too long, so its text was not kept.'), readMs);
    worker.once('message', finish);
    worker.once('error', failed(NO_TEXT));
    worker.once('exit', failed(NO_TEXT));
    worker.postMessage(job);
  });
}

/**
 * Reads each upload's text in a worker thread started from `entry` (a module that calls `serveSourceWorker` first),
 * so a large PDF, deck or spreadsheet never stalls the server's other requests; at most two at once, the rest
 * waiting. A file that takes too long, or whose worker fails or can't start, is kept with no text and a note saying so.
 */
export function extractInWorker(entry: string, readMs = READ_MS, atOnce = AT_ONCE): SourceExtract {
  const queue = slotQueue(atOnce);
  return (o) => queue(() => readOne(entry, readMs, { bytes: o.bytes, kind: o.kind }));
}
