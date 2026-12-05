import { apiBase } from './apiBase';

/** Which agents `teamtrail connect` set up for this repo (the CLI's agentsSetUp.ts). */
export interface AgentsSetUp {
  claude: boolean;
  codex: boolean;
}

/**
 * `GET /connect-agent`: what Connect, here or in a terminal, already set up. Undefined where the Lookout can't tell
 * (the dev server, a hosted Lookout, another device), so setup falls back to an agent connected now.
 */
export async function loadAgentsSetUp(): Promise<AgentsSetUp | undefined> {
  try {
    const res = await fetch(`${apiBase()}/connect-agent`);
    if (!res.ok) return undefined;
    const b = (await res.json()) as Partial<AgentsSetUp>;
    return { claude: b.claude === true, codex: b.codex === true };
  } catch {
    return undefined;
  }
}
