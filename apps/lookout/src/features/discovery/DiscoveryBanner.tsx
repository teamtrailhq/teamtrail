import type { DiscoveryBrief } from '@teamtrail/core';
import { Button, InfoTip } from '../../components/ui';
import { AgentCommand } from '../trail/AgentCommand';
import { bannerText } from './bannerText';
import { StartRun } from './StartRun';

/**
 * Slim banner over the map while a trail's discovery step is open. With no agent on the trail (`start`, the command
 * that starts one), a draft says it waits for one instead of saying discovery is under way. After a change request it
 * quotes the note and says who revises the brief (`agent`), or that nobody is there to (bannerText.ts).
 */
export function DiscoveryBanner(props: {
  brief: DiscoveryBrief;
  onReview: () => void;
  start?: string;
  /** The agent on the trail, when one is. */
  agent?: string;
  /** How many of the trail's decisions an agent asked about: a submitted brief says to answer them first. */
  decisions?: number;
  /** Start the trail in the background from here (useAgentRuns.ts), where this Lookout can; `blocked` says why not yet. */
  run?: {
    busy: boolean;
    blocked?: string;
    error?: string;
    models: string[];
    start: () => void;
  };
}) {
  const { brief, onReview, start, run } = props;
  if (brief.status === 'accepted') return null;
  const { lead, rest, waiting } = bannerText({ brief, start, agent: props.agent, decisions: props.decisions });
  const note = waiting ? (run?.error ?? run?.blocked) : undefined;
  const edge = brief.status === 'submitted' ? 'edge-attention' : 'edge-neutral';
  return (
    <div className={`discovery-banner map-banner ${edge} st-${brief.status}`} role="status">
      <span className="mb-text">
        <span className="mb-lead">{lead}</span>
        <span className="t-meta">{rest}</span>
        {waiting && start && <AgentCommand command={start} />}
        {note && <span className="t-meta">{note}</span>}
      </span>
      {waiting && run && <StartRun run={run} />}
      <InfoTip text="Before implementation, an agent maps the existing system: the files involved, conventions, data and API impact, risks and assumptions. You accept the brief or ask for changes; task, execute and prototype tickets can't be claimed until you accept it." />
      <Button size="sm" variant={brief.status === 'submitted' ? 'primary' : 'ghost'} onClick={onReview}>
        {brief.status === 'submitted' ? 'Review brief' : 'Open brief'}
      </Button>
    </div>
  );
}
