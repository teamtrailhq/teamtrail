/** The raster formats a screenshot may be in: never SVG, which can carry script. */
export type ScreenshotType = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

/**
 * A screenshot an agent named as a criterion's evidence (`screenshot:<path>`), copied out of its worktree at
 * completion into the attempt's evidence, so what the human sees is what was there when the work was submitted.
 * Always the agent's word: it shows what the agent says the result looks like, and proves nothing by itself.
 */
export type AttemptScreenshot =
  | {
      criterion: string;
      /** The path the agent named, repo-relative. */
      from: string;
      /** The copy, relative to the tracker root (`.evidence/<map>/<ticket>/A-3/shots/AC-2.png`). */
      file: string;
      type: ScreenshotType;
      bytes: number;
      sha256: string;
      /** Taken by Teamtrail at the end of a user flow it walked (flows/), not handed over by the agent. */
      by?: 'teamtrail';
    }
  | {
      criterion: string;
      from: string;
      /** Why it wasn't kept: not found, outside the repo, too large, not a PNG, JPEG, WebP or GIF. */
      problem: string;
    };
