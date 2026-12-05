/** UTF-16BE bytes as a string (a ToUnicode target); an odd last byte is dropped. */
export function utf16be(bytes: Buffer): string {
  const even = bytes.subarray(0, bytes.length - (bytes.length % 2));
  const swapped = Buffer.from(even);
  swapped.swap16();
  return swapped.toString('utf16le');
}
