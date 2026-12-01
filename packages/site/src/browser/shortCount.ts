/** 1234 → "1.2k", 12400 → "12k", like GitHub's own button. */
export function shortCount(n: number) {
  if (n < 1000) return String(n);
  return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`;
}
