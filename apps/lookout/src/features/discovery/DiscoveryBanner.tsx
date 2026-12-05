import type { DiscoveryBrief } from '@teamtrail/core';
import { Button, InfoTip } from '../../components/ui';
import type { StartResult } from '../../lib/startInTerminal';
import { AgentCommand } from '../trail/AgentCommand';

const TEXT: Record<DiscoveryBrief['status'], [string, string]> = {
  draft: ['Discovery in progress', 'An agent maps the existing system before anything is built.'],
  submitted: ['Discovery brief ready for your review', 'Implementation starts once you accept it.'],
  'changes-requested': ['You asked for changes', 'Waiting for the revised discovery brief.'],
  accepted: ['Discovery brief accepted', ''],
};

/** While discovery waits with no agent on the trail: say so, with the command that starts one. */
const WAITING: [string, string] = ['Waiting for an agent', 'Start one in this repo’s folder:'];

/**
 * Slim banner over the map while a trail's discovery step is open. With no agent on the trail (`start`, the command
 * that starts one), a draft says it waits for one instead of saying discovery is under way.
 */
export function DiscoveryBanner(props: {
  brief: DiscoveryBrief;
  onReview: () => void;
  start?: string;
  /** Start the trail in Terminal from here (useStartInTerminal.ts), where this Lookout can. */
  terminal?: { busy: boolean; result?: StartResult; start: () => void };
}) {
  const { brief, onReview, start, terminal } = props;
  if (brief.status === 'accepted') return null;
  const waiting = brief.status === 'draft' && !!start;
  const [lead, rest] = waiting ? WAITING : TEXT[brief.status];
  const edge = brief.status === 'submitted' ? 'edge-attention' : 'edge-neutral';
  return (
    <div className={`discovery-banner map-banner ${edge} st-${brief.status}`} role="status">
      <span className="mb-text">
        <span className="mb-lead">{lead}</span>
        <span className="t-meta">{rest}</span>
        {waiting && <AgentCommand command={start} />}
        {waiting && terminal?.result && (
          <span className="t-meta">
            {terminal.result.ok ? 'Terminal opened: Claude Code is starting.' : terminal.result.text}
          </span>
        )}
      </span>
      {waiting && terminal && !terminal.result?.ok && (
        <Button size="sm" disabled={terminal.busy} onClick={terminal.start}>
          {terminal.busy ? 'Opening Terminal…' : 'Start the trail'}
        </Button>
      )}
      <InfoTip text="Before implementation, an agent maps the existing system: the files involved, conventions, data and API impact, risks and assumptions. You accept the brief or ask for changes; task, execute and prototype tickets can't be claimed until you accept it." />
      <Button size="sm" variant={brief.status === 'submitted' ? 'primary' : 'ghost'} onClick={onReview}>
        {brief.status === 'submitted' ? 'Review brief' : 'Open brief'}
      </Button>
    </div>
  );
}
