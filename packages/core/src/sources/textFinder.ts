/**
 * `indexOf` over one large string that remembers what it found, so searching forward again and again stays linear:
 * once a needle isn't found after a point, it isn't searched for again after that point.
 */
export class TextFinder {
  private readonly found = new Map<string, { from: number; at: number }>();

  constructor(private readonly s: string) {}

  find(needle: string, from: number): number {
    const seen = this.found.get(needle);
    if (seen && seen.from <= from && (seen.at === -1 || seen.at >= from)) return seen.at;
    const at = this.s.indexOf(needle, from);
    this.found.set(needle, { from, at });
    return at;
  }
}
