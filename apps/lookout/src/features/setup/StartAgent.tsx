import { shellLine } from '@teamtrail/core';
import { useState } from 'react';
import { AgentCommand } from '../trail/AgentCommand';

const PLACEHOLDER = 'e.g. Let people export their data as CSV';

/**
 * Claude Code: the command that opens it in this repo with `/scout new` and the idea already typed. Codex: the line
 * to paste once it is open, since its custom prompts are typed in its chat.
 */
function startCommand(target: 'claude' | 'codex', idea: string) {
  const scout = target === 'claude' ? '/scout' : '/prompts:scout';
  const prompt = idea.trim() ? `${scout} new ${idea.trim().replace(/\s+/g, ' ')}` : `${scout} new`;
  return target === 'claude' ? shellLine(['claude', prompt]) : prompt;
}

/**
 * Setup's second agent step: what the trail is for, typed here, goes into one command that opens Claude Code or
 * Codex in this repo and charts it. Teamtrail never starts the agent itself.
 */
export function StartAgent(props: { target: 'claude' | 'codex'; name: string }) {
  const [idea, setIdea] = useState('');
  return (
    <div className="setup-start">
      <label className="t-body" htmlFor="setup-idea">
        {props.target === 'claude'
          ? 'Then open Claude Code in this repo’s folder with your first idea:'
          : 'Then open Codex in this repo’s folder and paste your first idea:'}
      </label>
      <input
        id="setup-idea"
        value={idea}
        maxLength={300}
        placeholder={PLACEHOLDER}
        onChange={(e) => setIdea(e.target.value)}
      />
      <AgentCommand command={startCommand(props.target, idea)} />
    </div>
  );
}
