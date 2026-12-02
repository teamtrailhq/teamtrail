import type { AuditDecision } from '@teamtrail/core';
import { Empty, Meta } from '../../components/ui';
import { actorLabel, hm } from '../../lib';

/** A decision's conversation, as it was recorded: who said what, and when. */
export function DecisionTranscript({ d, people }: { d: AuditDecision; people: Parameters<typeof actorLabel>[1] }) {
  return (
    <div className="dv-sec">
      <h4 className="mono-label">
        Transcript <span className="n">{d.transcript.length}</span>
      </h4>
      {d.transcript.length ? (
        <div className="dv-transcript comms-log">
          {d.transcript.map((m, i) => (
            <div key={i} className={`msg from-${m.from} voice-${m.from === 'human' ? 'human' : 'agent'}`}>
              <Meta parts={[actorLabel(m.author, people), hm(m.at)]} />
              <div className="msg-text">{m.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <Empty>None recorded</Empty>
      )}
    </div>
  );
}
