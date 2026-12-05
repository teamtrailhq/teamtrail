const WHITE = /[\0\t\n\f\r ]/;

/** Where content goes on after an inline image's data that starts at `from`: just past its `EI`. */
export function skipInlineImage(s: string, from: number): number {
  for (let at = s.indexOf('EI', from); at >= 0; at = s.indexOf('EI', at + 2)) {
    const before = at === from || WHITE.test(s[at - 1]);
    const after = at + 2 >= s.length || WHITE.test(s[at + 2]);
    if (before && after) return at + 2;
  }
  return s.length;
}
