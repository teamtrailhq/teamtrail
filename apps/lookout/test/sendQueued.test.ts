import { describe, expect, it } from 'vitest';
import { sendQueued } from '../src/features/sources/sendQueued';
import type { SourceDraft } from '../src/features/sources/sourceDraft';

const link = (key: string): SourceDraft => ({ key, url: `https://example.com/${key}` });

describe('sendQueued', () => {
  it('never sends a draft removed while earlier ones are still uploading', async () => {
    let drafts = [link('a'), link('b'), link('c')];
    const sent: string[] = [];
    const got = await sendQueued(
      drafts,
      () => drafts,
      async (d) => {
        sent.push(d.key);
        // the person removes the third while the first uploads
        if (d.key === 'a') drafts = drafts.filter((x) => x.key !== 'c');
        return true;
      },
    );
    expect(sent).toEqual(['a', 'b']);
    expect(got).toEqual({ kept: 2, refused: 0 });
  });

  it('counts refusals among the drafts it sent', async () => {
    const drafts = [link('a'), link('b')];
    const got = await sendQueued(
      drafts,
      () => drafts,
      async (d) => d.key === 'a',
    );
    expect(got).toEqual({ kept: 1, refused: 1 });
  });
});
