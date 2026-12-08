import { extractText } from './extractText';
import type { SourceExtract } from './sourceExtract';

/** Reads an upload's text here, on this thread. */
export const extractHere: SourceExtract = async (o) => extractText(o);
