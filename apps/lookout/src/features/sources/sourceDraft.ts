import type { TrailSource } from '@teamtrail/core';

/**
 * A source as the sources list shows it: a file chosen or a link pasted before the trail exists (`file`, `url`),
 * or one the trail already keeps (`saved`); while it is sent, `busy`, and why it wasn't kept, `error`.
 */
export interface SourceDraft {
  key: string;
  file?: File;
  url?: string;
  saved?: TrailSource;
  busy?: boolean;
  error?: string;
}

let n = 0;
/** A fresh key for a draft. */
export const draftKey = () => `d${++n}`;
