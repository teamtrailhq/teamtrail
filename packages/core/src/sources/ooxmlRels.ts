import path from 'node:path';
import { xmlAttr } from './xmlAttr';
import { xmlTokens } from './xmlTokens';

/**
 * The relationships of an Office part (`_rels/<part>.rels`): each id, its type and its target as a name in the zip,
 * resolved from the folder of the part they belong to. External targets are left out.
 */
export function ooxmlRels(o: { xml: string; partDir: string }): Array<{ id: string; type: string; target: string }> {
  const rels: Array<{ id: string; type: string; target: string }> = [];
  for (const t of xmlTokens(o.xml)) {
    if (t.kind !== 'self' && t.kind !== 'open') continue;
    if (t.name !== 'Relationship' || xmlAttr(t.attrs, 'TargetMode') === 'External') continue;
    const id = xmlAttr(t.attrs, 'Id');
    const target = xmlAttr(t.attrs, 'Target');
    if (!id || !target) continue;
    const joined = target.startsWith('/') ? target.slice(1) : path.posix.join(o.partDir, target);
    rels.push({ id, type: xmlAttr(t.attrs, 'Type') ?? '', target: path.posix.normalize(joined) });
  }
  return rels;
}
