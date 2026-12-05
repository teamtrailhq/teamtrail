import type { IncomingMessage } from 'node:http';
import { BadRequest, TooLarge } from './http';

/**
 * The body as bytes, refused past `max` (as readText refuses past MAX_BODY_BYTES, and for the same reasons read
 * with listeners: past the limit the rest is let through unkept, so the client sees the 413).
 */
export function readBytes(req: IncomingMessage, max: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    if (Number(req.headers?.['content-length'] ?? 0) > max) {
      req.resume?.();
      return reject(new TooLarge('file too large'));
    }
    const chunks: Buffer[] = [];
    let size = 0;
    let over = false;
    req.on('data', (c: Buffer) => {
      if (over) return;
      size += c.length;
      if (size <= max) return void chunks.push(c);
      over = true;
      chunks.length = 0;
      reject(new TooLarge('file too large'));
    });
    req.on('end', () => over || resolve(Buffer.concat(chunks)));
    req.on('error', reject);
    req.on('aborted', () => reject(new BadRequest('request aborted')));
  });
}
