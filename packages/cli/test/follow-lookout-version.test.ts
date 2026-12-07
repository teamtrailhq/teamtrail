import { describe, expect, it, vi } from 'vitest';
import { followLookoutVersion, pinnedInClaude } from '../src/serve/connectAgent/followLookoutVersion';

vi.mock('../commands/scout.md', () => ({ default: '# /scout' }));

const got = (args: string, scope = 'Local config (private to you in this project)') => ({
  status: 0,
  out: `teamtrail:\n  Scope: ${scope}\n  Status: ✓ Connected\n  Type: stdio\n  Command: npx\n  Args: ${args}\n`,
});
const self = { command: 'npx', args: ['-y', 'teamtrail@0.94.0'], pinned: 'teamtrail@0.94.0' };

describe('the agent follows the Lookout version', () => {
  it('reads the published version a local registration is pinned to', () => {
    expect(pinnedInClaude(got('-y teamtrail@0.92.0 mcp').out)).toBe('teamtrail@0.92.0');
    expect(pinnedInClaude(got('-y teamtrail@0.92.0 mcp --dir trails').out)).toBe('teamtrail@0.92.0');
    expect(pinnedInClaude(got('/repo/packages/cli/dist/cli.js mcp').out)).toBeUndefined();
    expect(pinnedInClaude(got('-y teamtrail@0.92.0 mcp', 'Project config (shared via .mcp.json)').out)).toBeUndefined();
  });

  it('connects Claude Code again when it starts another version', async () => {
    const connect = vi.fn(() => 'registered' as const);
    const line = await followLookoutVersion({
      cwd: '/repo',
      dir: '.teamtrail',
      self,
      get: async () => got('-y teamtrail@0.92.0 mcp'),
      connect,
    });
    expect(connect).toHaveBeenCalledWith('claude', expect.objectContaining({ cwd: '/repo', dir: '.teamtrail', self }));
    expect(line).toBe(
      'Claude Code here now starts teamtrail@0.94.0 (was teamtrail@0.92.0). Restart Claude Code sessions open in this repo.',
    );
  });

  it('says how to fix it when connecting again fails', async () => {
    const line = await followLookoutVersion({
      cwd: '/repo',
      dir: '.teamtrail',
      self,
      get: async () => got('-y teamtrail@0.92.0 mcp'),
      connect: () => 'failed',
    });
    expect(line).toContain('Run: npx -y teamtrail@0.94.0 connect claude');
  });

  it('leaves alone the same version, a local build, a missing Claude Code and no registration', async () => {
    const connect = vi.fn(() => 'registered' as const);
    const cases = [
      { self, get: async () => got('-y teamtrail@0.94.0 mcp') },
      { self: { command: 'node', args: ['/x/cli.js'] }, get: async () => got('-y teamtrail@0.92.0 mcp') },
      { self, get: async () => ({ status: null, out: '', missing: true }) },
      { self, get: async () => ({ status: 1, out: 'No MCP server found with name: teamtrail' }) },
    ];
    for (const c of cases)
      expect(await followLookoutVersion({ cwd: '/repo', dir: '.teamtrail', connect, ...c })).toBeUndefined();
    expect(connect).not.toHaveBeenCalled();
  });
});
