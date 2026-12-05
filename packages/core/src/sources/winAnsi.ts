/** WinAnsiEncoding's characters for 0x80–0x9F, where it differs from Latin-1 (undefined codes stay empty). */
const HIGH = '€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ';

/** Bytes of a simple font without a ToUnicode map, read as WinAnsi (Latin-1 with Windows' extras). */
export function winAnsi(bytes: Buffer): string {
  let out = '';
  for (const b of bytes) {
    const ch = b >= 0x80 && b <= 0x9f ? HIGH[b - 0x80] : String.fromCharCode(b);
    if (ch !== '\u0000' && (b >= 0x20 || b === 9 || b === 10 || b === 13)) out += ch;
  }
  return out;
}
