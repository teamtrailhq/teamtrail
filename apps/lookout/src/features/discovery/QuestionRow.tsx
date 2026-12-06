import type { BriefQuestion } from '@teamtrail/core';
import { Button, MetaLine } from '../../components/ui';

const WHERE: Record<BriefQuestion['state'], string> = {
  open: 'open in',
  answered: 'answered in',
  'ruled-out': 'ruled out in',
  'not-taken-up': 'not taken up yet',
};

/** One open question of a brief: its text, its id, where it stands and the ticket that takes it up. */
export function QuestionRow(props: { q: BriefQuestion; onOpen?: (ticketId: string) => void }) {
  const { q, onOpen } = props;
  return (
    <li>
      <span className="item-text">{q.text}</span>
      <MetaLine
        parts={[
          { text: q.id, code: true },
          { text: WHERE[q.state], strong: q.state === 'not-taken-up' },
        ]}
      >
        {q.ticket && onOpen && (
          <Button size="sm" variant="ghost" onClick={() => onOpen(q.ticket!.id)}>
            {q.ticket.key}
          </Button>
        )}
        {q.ticket && !onOpen && <span className="t-code">{q.ticket.key}</span>}
      </MetaLine>
    </li>
  );
}
