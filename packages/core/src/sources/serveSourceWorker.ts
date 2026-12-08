import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import { extractText } from './extractText';
import type { SourceWorkerJob } from './sourceWorkerJob';
import { SOURCE_WORKER_TAG } from './sourceWorkerTag';

/**
 * In a worker `extractInWorker` started: reads the one upload it is handed, answers with its text and returns true.
 * The entry that starts the server calls this first and does nothing else when it returns true.
 */
export function serveSourceWorker(): boolean {
  const data = workerData as Record<string, unknown> | null;
  if (isMainThread || data?.[SOURCE_WORKER_TAG] !== true || !parentPort) return false;
  const port = parentPort;
  port.once('message', (job: SourceWorkerJob) => {
    const bytes = Buffer.from(job.bytes.buffer, job.bytes.byteOffset, job.bytes.byteLength);
    port.postMessage(extractText({ bytes, kind: job.kind }));
  });
  return true;
}
