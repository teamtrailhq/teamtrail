import type { IncomingMessage, ServerResponse } from 'node:http';
import type { TrackerAdapter } from '../adapters/adapter';
import type { RepoFiles } from '../model/checkScreening';
import type { ReadinessHost } from '../model/readiness';
import type { DecisionRecord } from '../model/types';
import type { SourceExtract } from '../sources/sourceExtract';
import type { CheckRunner } from '../verification/checkRunner';
import type { PeerAddress } from './requestGuard';
import type { TrackerRoutesOptions } from './trackerContext';

export interface TrackerBridge {
  root: string;
  /**
   * Handles a request whose URL has already had the API prefix stripped:
   *   GET  /list, GET|PUT /file?path=        raw tracker files (the browser's MarkdownFs)
   *   GET  /events                           SSE: `{ path }` per changed file; named `decision` events (DecisionEvent);
   *                                          named `agent` events (AgentSessionDoc) when an agent session reports
   *   GET  /agents                           `{ sessions: AgentSessionDoc[] }` running and recent agent sessions
   *   POST /agents/answer                    body `{ sessionId, questionId, text, author? }` → AgentAnswer
   *   GET  /agents/leases                    `{ leases: TicketLease[] }` claim leases and recent tombstones; SSE `leases` on change
   *   POST /agents/leases/release            body `{ mapId, ticketId, by? }` → `{ returned }`: back to the queue with a handoff comment
   *   GET  /verification/sync[?mapId=]       `{ status: PrSyncStatus, tickets: TicketSync[] }` PR/CI evidence and flags;
   *                                          SSE `verification` (VerificationSyncEvent) after each reconciler tick
   *   GET  /verification/sync/candidates?mapId=&ticketId=  `{ repo, prs: PrChoice[] }` PRs the ticket can be linked to
   *   PUT  /verification/sync/link           body `{ mapId, ticketId, pr: number | null }` link a PR by hand (checked
   *                                          with the host) or unlink it; this machine only, journaled
   *   GET  /decisions[?trail=<id>]         `{ decisions: DecisionRecord[] }`
   *   POST /decisions                        body `{ trail, appendToTrail?, ...DecisionInput }` → DecisionRecord (idempotent per source.kind + source.ref)
   *   POST /decisions/<id>/supersede         body `{ trail, ...DecisionInput }` → the new DecisionRecord
   *   GET  /remote-agents                    `{ tokens: RemoteTokenView[], endpoints: McpEndpoint[] }` who may reach the MCP
   *                                          endpoint over HTTP; SSE `remote-agents` when that changes (remoteAgentRoutes.ts)
   *   POST /remote-agents/tokens             body `{ name }` → `{ token, created, … }`: the token's value, this once
   *   POST /remote-agents/tokens/revoke      body `{ id }`; the token's sessions end
   *   GET  /main-checks?mapId=               checks on main for a trail; POST /main-checks/run and /main-checks/choose
   *                                          (mainChecksRoutes.ts); SSE `main-checks` when they change
   *   GET  /trail-checks?mapId=              the trail verified together; POST /trail-checks/run and
   *                                          /trail-checks/fix-ticket, GET /trail-checks/proof (trailChecksRoutes.ts);
   *                                          SSE `trail-checks` when they change
   *   /trackers*, /tracker/<kind>/*          GitHub / Linear settings and API (trackerRoutes.ts)
   * Decision routes use the project's active tracker (local markdown, GitHub or Linear).
   */
  handle(req: IncomingMessage, res: ServerResponse): Promise<void>;
  /** The project's active tracker (local markdown, GitHub or Linear). */
  active(): Promise<TrackerAdapter>;
  close(): void;
}

/** Payload of the SSE `decision` event. */
export interface DecisionEvent {
  kind: 'decision.recorded' | 'decision.superseded' | 'decision.updated';
  mapId: string;
  decision: DecisionRecord;
}

/** What an optional server module (e.g. the Slack connector) gets from the bridge. */
export interface BridgeContext {
  root: string;
  /** The project's active tracker (local markdown, GitHub or Linear). */
  active(): Promise<TrackerAdapter>;
  /** The Lookout's URL, once it is serving. */
  url(): string | undefined;
}

export interface BridgePlugin {
  /** Return true when the request was handled. The URL has the API prefix stripped. */
  handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean>;
  close(): void;
}

export type BridgePluginFactory = (ctx: BridgeContext) => BridgePlugin;

export interface BridgeOptions extends Omit<TrackerRoutesOptions, 'root' | 'markdown'> {
  plugins?: BridgePluginFactory[];
  /** Who is on the other end of a connection; default the socket's remote address. Tests stand in another device. */
  peer?: PeerAddress;
  /** Host names besides IP addresses and localhost the bridge answers (hosted mode: the workspace's own). */
  allowedHosts?: string[];
  /** Whom `/events` streams are counted for (at most 16 each); default the socket's address. */
  streamKey?: (req: IncomingMessage) => string;
  url?: () => string | undefined;
  /** How often lease files are polled and expired leases returned to the queue. */
  leases?: { pollMs?: number; reapMs?: number };
  /**
   * PR/CI reconciler (watchVerification.ts): delay before the first tick; later ticks follow `github.pollSec`.
   * `phases`: how often tickets are read for a close, reopen or removal that runs a tick early (watchTicketPhases.ts).
   */
  reconciler?: { firstMs?: number; phases?: { pollMs?: number; debounceMs?: number } };
  /** How often active claim branches are compared for overlapping changes (watchIntegration.ts). */
  integration?: { pollMs?: number };
  /** How often the attention queue is recomputed for the `attention` event (watchAttention.ts). */
  attention?: { pollMs?: number };
  /** How often trails ready for work are checked for a run on main to start (watchMainChecks.ts). */
  mainChecks?: { pollMs?: number };
  /** How often done trails are checked for a combined run on main to start (watchTrailChecks.ts). */
  trailChecks?: { pollMs?: number };
  /**
   * The embedding server's check runner (Cloud). Runs of the approved checks on main go to its `runMain`, never to
   * this process; without one they run here, in a worktree Teamtrail prepares (mainChecks/).
   */
  checkRunner?: CheckRunner;
  /**
   * The repo's files, read-only, for screening check commands (verification/screenChecks.ts), given the folder that
   * holds the tracker folder. Default: this machine's checkout (localRepoFiles.ts). An embedding server whose repos
   * aren't on disk (a hosted workspace) passes its own reader, e.g. one backed by GitHub.
   */
  repoFiles?: (repoRoot: string) => RepoFiles | undefined;
  /**
   * Where repo readiness (readiness/) is read and how the machine that runs the checks is probed. Default: the
   * files above, probed on this machine unless `checkRunner` runs the checks (then nothing about a machine is said).
   * Cloud passes its own probe, read from its sandbox image and the toolchains it installs.
   */
  readiness?: ReadinessHost;
  /**
   * Reads an uploaded source's text (a PDF, a deck, a spreadsheet). Default: here, on the event loop. The CLI reads
   * it in a worker thread (sources/sourceWorker.ts) so a large file never stalls the server.
   */
  extractSource?: SourceExtract;
}
