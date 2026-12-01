import { afterEach, expect, test, vi } from 'vitest';
import { initNpmDownloads } from '../src/browser/initNpmDownloads';
import { shortCount } from '../src/browser/shortCount';

/** A stand-in for one npm button: its count slot, its label and whether it shows. */
function fakeButton() {
  const count = { textContent: '' };
  const attrs: Record<string, string> = {};
  return {
    hidden: true,
    count,
    attrs,
    querySelector: () => count,
    setAttribute: (k: string, v: string) => void (attrs[k] = v),
  };
}

function setUp(o: { reply: () => Promise<Response> }) {
  const button = fakeButton();
  const store = new Map<string, string>();
  vi.stubGlobal('document', { querySelectorAll: () => [button] });
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
  const fetch = vi.fn(o.reply);
  vi.stubGlobal('fetch', fetch);
  return { button, fetch, store };
}

afterEach(() => vi.unstubAllGlobals());

test('counts shorten like GitHub stars', () => {
  expect([497, 1000, 1240, 12_400].map(shortCount)).toEqual(['497', '1k', '1.2k', '12k']);
});

test("last month's downloads fill the npm button and show it, then come from the tab's cache", async () => {
  const { button, fetch } = setUp({ reply: async () => Response.json({ downloads: 1240, package: 'teamtrail' }) });
  await initNpmDownloads();
  expect(fetch).toHaveBeenCalledWith('https://api.npmjs.org/downloads/point/last-month/teamtrail');
  expect(button.count.textContent).toBe('1.2k');
  expect(button.attrs['aria-label']).toBe('Teamtrail on npm: 1240 downloads last month');
  expect(button.hidden).toBe(false);
  await initNpmDownloads();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test('the npm button stays hidden when npm fails or answers with something that is not a count', async () => {
  for (const reply of [
    async () => new Response('', { status: 503 }),
    async () => Response.json({ downloads: '<b>9</b>' }),
    async () => Response.json({ downloads: -1 }),
    async () => Promise.reject(new Error('offline')),
  ]) {
    const { button } = setUp({ reply });
    await initNpmDownloads();
    expect(button.hidden).toBe(true);
    expect(button.count.textContent).toBe('');
    vi.unstubAllGlobals();
  }
});
