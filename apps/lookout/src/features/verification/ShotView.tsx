import { useState } from 'react';
import { verificationApi } from '../../lib/verification';

/** Only raster images become a `data:` URL, whatever the server says: never SVG or HTML. */
const RASTER = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/** A screenshot kept with an attempt, loaded on a click (they can be large) and shown as a `data:` image. */
export function ShotView({ file, alt }: { file: string; alt: string }) {
  const [src, setSrc] = useState<string>();
  const [err, setErr] = useState<string>();
  const load = () =>
    verificationApi.screenshot(file).then(
      (r) => (RASTER.has(r.type) ? setSrc(`data:${r.type};base64,${r.data}`) : setErr('not an image')),
      (e: Error) => setErr(e.message),
    );
  if (src) return <img src={src} alt={alt} />;
  return (
    <>
      <button className="link" onClick={() => void load()}>
        Show screenshot ›
      </button>
      {err && <span className="vf-err">{err}</span>}
    </>
  );
}
