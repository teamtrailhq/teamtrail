import type { BriefRisk } from '@teamtrail/core';
import { useState } from 'react';
import { Button, InputRow, MdText, MetaLine } from '../../components/ui';
import { openRulePrefilled, openSettingsAt } from '../settings';
import { riskRule } from './riskRule';
import type { BriefRisksApi } from './useBriefRisks';

/** What covers a risk, in words: `#7 AC-4`, a rule, or the trail lead's reason. */
function standing(r: BriefRisk) {
  if (r.state === 'accepted') return `accepted: ${r.accepted?.reason ?? ''}`;
  if (r.state === 'not-covered') return 'not covered yet';
  const parts = [...r.criteria.map((c) => `${c.key} ${c.criterion}`), ...r.rules.map((id) => `rule ${id}`)];
  return `covered by ${parts.join(', ')}`;
}

/**
 * One risk of a brief: its text, its id and where it stands. One nothing covers offers Accept the risk… (with a
 * reason, kept on this machine) and Make it a rule… (Settings → Diff rules, prefilled); an accepted one, Undo.
 */
export function RiskRow(props: { r: BriefRisk; api?: BriefRisksApi; onOpen?: (ticketId: string) => void }) {
  const { r, api } = props;
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  const done = (e?: string) => (setError(e), !e && setAsking(false));
  const first = r.criteria[0];
  return (
    <li>
      <MdText className="item-text" text={r.text} />
      <MetaLine
        parts={[
          { text: r.id, code: true },
          { text: standing(r), strong: r.state === 'not-covered' },
        ]}
      >
        {first && props.onOpen && (
          <>
            {' '}
            <button
              type="button"
              className="key-link t-code"
              title={first.title}
              onClick={() => props.onOpen?.(first.ticketId)}
            >
              Open {first.key}
            </button>
          </>
        )}
      </MetaLine>
      {api && r.state === 'not-covered' && !asking && (
        <div className="actions risk-actions">
          <Button onClick={() => setAsking(true)}>Accept the risk…</Button>
          <Button onClick={() => openRulePrefilled(openSettingsAt, riskRule(r.text))}>Make it a rule…</Button>
        </div>
      )}
      {api && asking && (
        <div className="risk-accept">
          <InputRow
            value={reason}
            onValueChange={setReason}
            onSubmit={(v) => void api.accept(r.text, v.trim()).then(done)}
            action="Accept"
            placeholder="Why it's acceptable without a check"
            aria-label={`Why ${r.id} is acceptable`}
            autoFocus
          />
          <Button variant="ghost" onClick={() => setAsking(false)}>
            Cancel
          </Button>
        </div>
      )}
      {api && r.state === 'accepted' && (
        <div className="actions risk-actions">
          <Button variant="ghost" onClick={() => void api.reopen(r.text).then(done)}>
            Undo
          </Button>
        </div>
      )}
      {error && <p className="urgent-text">{error}</p>}
    </li>
  );
}
