const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function fromCode(code: number): string {
  const valid = Number.isInteger(code) && code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
  return valid ? String.fromCodePoint(code) : '';
}

/** XML text with its entities decoded: the five named ones and numeric ones; an unknown entity stays as written. */
export function decodeXml(s: string): string {
  if (!s.includes('&')) return s;
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z]{2,4});/g, (whole, ref: string) => {
    if (ref.startsWith('#x')) return fromCode(parseInt(ref.slice(2), 16));
    if (ref.startsWith('#')) return fromCode(parseInt(ref.slice(1), 10));
    return NAMED[ref] ?? whole;
  });
}
