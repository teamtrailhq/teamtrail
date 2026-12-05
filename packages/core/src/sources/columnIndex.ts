/** A cell reference's column as a zero-based index (`A1` → 0, `AB7` → 27), or undefined; capped at Excel's 16,384. */
export function columnIndex(ref: string | undefined): number | undefined {
  const letters = /^([A-Za-z]{1,3})\d*$/.exec(ref ?? '')?.[1];
  if (!letters) return undefined;
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n <= 16384 ? n - 1 : undefined;
}
