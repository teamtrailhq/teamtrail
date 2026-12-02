import type { AttemptScreenshot } from '@teamtrail/core';
import { useState } from 'react';
import { verificationApi } from '../../lib/verification';

/** Only raster images become a `data:` URL, whatever the server says: never SVG or HTML. */
const RASTER = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/** One screenshot: kept (shown on a click) or not kept, with why. */
export function AttemptShot({ s }: { s: AttemptScreenshot }) {
  const [src, setSrc] = useState<string>();
  const [err, setErr] = useState<string>();
  if ('problem' in s)
    return (
      <li className="vf-shot dim">
        {s.criterion} · <span className="t-code">{s.from}</span>: not kept, {s.problem}
      </li>
    );
  const load = () =>
    verificationApi.screenshot(s.file).then(
      (r) => (RASTER.has(r.type) ? setSrc(`data:${r.type};base64,${r.data}`) : setErr('not an image')),
      (e: Error) => setErr(e.message),
    );
  return (
    <li className="vf-shot">
      <span>
        {s.criterion} · <span className="t-code">{s.from}</span>
      </span>
      {src ? (
        <img src={src} alt={`Screenshot the agent gave for ${s.criterion}`} />
      ) : (
        <button className="link" onClick={() => void load()}>
          Show screenshot ›
        </button>
      )}
      {err && <span className="vf-err">{err}</span>}
    </li>
  );
}
