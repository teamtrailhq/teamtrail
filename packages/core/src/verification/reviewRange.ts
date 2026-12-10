import type { VerificationAttempt } from '../model/verification';

/** The commits an attempt's work is in, `<base>..<head>`; undefined without git, or when nothing was committed. */
export function reviewRange(a?: Pick<VerificationAttempt, 'git'>): string | undefined {
  const base = a?.git?.base?.head;
  const head = a?.git?.tree?.head;
  return base && head && base !== head ? `${base.slice(0, 12)}..${head.slice(0, 12)}` : undefined;
}
