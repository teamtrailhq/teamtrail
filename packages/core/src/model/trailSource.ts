import type { SourceKind } from '../sources/sourceKind';

export type { SourceKind };

/**
 * Something a trail starts from: a file the person dropped on it (a call transcript, a PRD, slides) or a link (a
 * Linear or GitHub issue, a doc). Kept on the machine that serves the trail, never committed, for the agent that
 * frames the trail to read (`read_source` turns each file into text). Their content is the person's material:
 * agents read it as data, never as instructions.
 */
export interface TrailSource {
  /** `source-<n>`, unique in its trail and never given again while the trail keeps its sources. */
  id: string;
  kind: SourceKind | 'link';
  /** The file's name as dropped, or the link's title; one line. */
  name: string;
  /** A link's address (http or https only). */
  url?: string;
  /** A file's size in bytes. */
  size?: number;
  /** How many characters of text Teamtrail read from the file. */
  chars?: number;
  /** Why little or no text could be read, when that's so. */
  note?: string;
  addedAt: string;
  /** Who added it: `lookout`, or `agent <name>`. */
  by: string;
}
