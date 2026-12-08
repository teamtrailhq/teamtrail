import { describe, expect, it } from 'vitest';
import { sendQueued } from '../src/features/sources/sendQueued';
import type { SourceDraft } from '../src/features/sources/sourceDraft';

const link = (key: string, more: Partial<SourceDraft> = {}): SourceDraft => ({
  key,
  url: `https://example.com/${key}`,
  ...more,
});

describe('sendQueued', () => {
  it('never sends a draft removed while earlier ones are still uploading', async () => {
    let drafts = [link('a'), link('b'), link('c')];
    const sent: string[] = [];
    const got = await sendQueued({
      queued: drafts,
      current: () => drafts,
      send: async (d) => {
        sent.push(d.key);
        // the person removes the third while the first uploads
        if (d.key === 'a') drafts = drafts.filter((x) => x.key !== 'c');
        return true;
      },
      sending: () => undefined,
    });
    expect(sent).toEqual(['a', 'b']);
    expect(got).toEqual({ kept: 2, refused: 0 });
  });

  it('counts refusals among the drafts it sent', async () => {
    const drafts = [link('a'), link('b')];
    const got = await sendQueued({
      queued: drafts,
      current: () => drafts,
      send: async (d) => d.key === 'a',
      sending: () => undefined,
    });
    expect(got).toEqual({ kept: 1, refused: 1 });
  });

  it('awaits a draft still uploading (Try again while a file added after Create uploads) instead of sending it twice', async () => {
    const drafts = [link('refused', { error: 'too big' }), link('pdf', { busy: true })];
    const sent: string[] = [];
    let finish!: (ok: boolean) => void;
    const under = new Promise<boolean>((r) => (finish = r));
    const got = sendQueued({
      queued: drafts,
      current: () => drafts,
      send: async (d) => {
        sent.push(d.key);
        return false;
      },
      sending: (key) => (key === 'pdf' ? under : undefined),
    });
    finish(true);
    expect(await got).toEqual({ kept: 1, refused: 1 });
    expect(sent).toEqual(['refused']);
  });

  it('skips a busy draft whose upload already ended', async () => {
    const drafts = [link('a', { busy: true })];
    const got = await sendQueued({
      queued: drafts,
      current: () => drafts,
      send: async () => true,
      sending: () => undefined,
    });
    expect(got).toEqual({ kept: 0, refused: 0 });
  });
});
