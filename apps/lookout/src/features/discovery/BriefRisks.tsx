import type { BriefRisk } from '@teamtrail/core';
import { Disclosure } from '../../components/ui';
import { RiskRow } from './RiskRow';
import type { BriefRisksApi } from './useBriefRisks';

/**
 * A brief's risks with what checks each (core briefRisks.ts): the ones nothing covers first, with Accept the risk… and
 * Make it a rule…; the covered and accepted ones folded, so the list empties as the plan takes them up.
 */
export function BriefRisks(props: { risks: BriefRisk[]; api?: BriefRisksApi; onOpen?: (ticketId: string) => void }) {
  const open = props.risks.filter((r) => r.state === 'not-covered');
  const settled = props.risks.filter((r) => r.state !== 'not-covered');
  return (
    <section>
      <h3 className="mono-label">Risks</h3>
      {!open.length && <p className="t-body">Each is covered by a criterion or a rule, or accepted.</p>}
      {open.length > 0 && (
        <ul className="item-list">
          {open.map((r) => (
            <RiskRow key={r.id} r={r} api={props.api} onOpen={props.onOpen} />
          ))}
        </ul>
      )}
      {settled.length > 0 && (
        <Disclosure label={`${settled.length} covered or accepted`} hideLabel="Hide covered">
          <ul className="item-list">
            {settled.map((r) => (
              <RiskRow key={r.id} r={r} api={props.api} onOpen={props.onOpen} />
            ))}
          </ul>
        </Disclosure>
      )}
    </section>
  );
}
