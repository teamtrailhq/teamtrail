import { AGENT_INTEGRATIONS } from '@teamtrail/core';
import { managedSignIn } from '../../lib/managedSignIn';
import { useSlackStatus } from '../slack';
import { useWorkspaces } from '../workspaces';
import type { SettingsData } from './types';
import { useVerificationConfig } from './useVerificationConfig';

const slackWord = (on: boolean | undefined) => (on ? 'Connected' : 'Not connected');

const TRACKERS = { markdown: 'Files in this repo', github: 'GitHub Issues', linear: 'Linear' } as const;

/** What each of Basics' settings is now, in a few words; undefined while it loads. */
export function useBasicsNow(data: SettingsData) {
  const checks = useVerificationConfig().view;
  const workspaces = useWorkspaces().view;
  const [slack] = useSlackStatus();
  const n = checks?.config?.run.length ?? 0;
  const agent = AGENT_INTEGRATIONS.find((a) => a.id === data.prefs.agent)?.name ?? 'Claude Code';
  const checksNow = () => {
    if (checks === undefined) return undefined;
    if (!n) return 'None yet';
    const counted = `${n} check${n === 1 ? '' : 's'} after each ticket`;
    return checks?.approval?.waiting ? `${counted} · waiting for your approval` : counted;
  };
  const worktrees = workspaces?.settings.worktrees;
  const workspacesNow = workspaces && (worktrees ? 'Each ticket in its own worktree' : 'In this checkout');
  const slackNow = slack === undefined ? undefined : slack?.connected;
  return {
    checks: checksNow(),
    agent: `${agent} · ${data.agentConnected ? 'connected' : 'not connected'}`,
    workspaces: workspacesNow || undefined,
    slack: slackNow === undefined ? undefined : slackWord(slackNow),
    tracker: managedSignIn()?.tracker ? 'Kept by the server' : TRACKERS[data.activeTracker],
    managed: !!managedSignIn()?.tracker,
  };
}
