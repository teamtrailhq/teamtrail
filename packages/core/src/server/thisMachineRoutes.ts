/*
 * What only the machine itself may do. Every API route needs a paired browser (server/signInGate.ts), and with
 * `--host` a phone or laptop paired as a device can open the Lookout: to read the trail, answer questions, approve
 * and steer. What that device may not do is change what runs on this machine or whom it trusts. Those routes
 * answer loopback connections of a browser paired on this machine only (requestGuard.ts `fromThisMachine`), and
 * this list is the one place that says which they are.
 */
export const ELSEWHERE = 'This can only be changed on the machine Teamtrail runs on. Open the Lookout there.';

const WRITES: RegExp[] = [
  // Tracker connection: tokens and keys, sign-in, which repo or team the trails live in.
  /^\/trackers(\/|$)/,
  // Slack tokens, who the owner is (the one-time code, confirming, resetting) and where questions are sent.
  /^\/slack(\/|$)/,
  // What agents may decide alone.
  /^\/policy$/,
  // Worktrees on this disk: the setting, and removing a folder.
  /^\/workspaces$/,
  /^\/workspaces\/remove$/,
  // Guides: installing, approving, the check commands they add to verification.json, and which guide a ticket or
  // a trail's team uses (a guide brings its checks with it: trustFields.ts).
  /^\/guides\//,
  // Approving what the repo's files ask this machine to trust (trustRoutes.ts): the check commands it runs, a
  // lowered risk policy, and adopting a teammate's accepted briefs, confirmed criteria and knowledge in one step.
  /^\/trust\/approve$/,
  // Setting the check commands themselves from the Lookout, approved in the same step (verification/setChecks.ts).
  /^\/verification\/config$/,
  // What a change outside the files an agent declared does, set and approved in the same step (verification/setScope.ts).
  /^\/verification\/scope$/,
  // Whether reviewers run their own code review first, set and approved in the same step (setCodeReview.ts).
  /^\/verification\/code-review$/,
  // Suggesting notes of the project's commands, read from this machine's checkout (commandNotes/).
  /^\/knowledge\/commands$/,
  // The diff rules: checks a change's files make run and questions they make agents answer (verification/setRules.ts).
  /^\/verification\/rules$/,
  // How each verification gate acts, off, observe or enforce, set and approved in the same step (setGateMode.ts).
  /^\/verification\/gates$/,
  // Reverting a trail file changed outside Teamtrail: Teamtrail writes the signed values back (signedState/).
  /^\/trust\/revert$/,
  // This person's own attention preferences, kept in their config dir.
  /^\/attention\/prefs$/,
  // The team's review limit in attention.json: how much finished work may wait before agents start no new work.
  /^\/attention\/review-limit$/,
  // Posting proofs to pull requests with this machine's GitHub token (proofRoutes.ts).
  /^\/proof\/settings$/,
  // Linking a pull request to a ticket by hand, or unlinking it: which PR this machine posts the ticket's proof to.
  /^\/verification\/sync\/link$/,
  // Adding a fix ticket to a trail whose checks fail on main together: another device never creates a ticket.
  /^\/trail-checks\/fix-ticket$/,
  // Numbering a new trail or ticket (fileRoute.ts): another device never creates one.
  /^\/file\/number$/,
  // Repo readiness: its fixes write verification.json and approve it; Start anyway lets held work start.
  /^\/repo\/readiness\/(fix|start-anyway)$/,
  // Connecting a coding agent from setup: it registers Teamtrail with the agent and writes its settings (the CLI's
  // connectAgentPlugin.ts).
  /^\/connect-agent$/,
  // Start the trail: runs Claude Code on a trail in the background, and stops it (the CLI's startAgentPlugin.ts).
  /^\/start-agent$/,
  // The projects this Lookout supervises.
  /^\/projects$/,
  /^\/projects\/settings$/,
  // Whether a project's decisions are offered as precedents in the others.
  /^\/projects\/[^/]+\/share$/,
];

/**
 * Every method, reads included: the tokens, and everything under the tracker settings that uses this machine's
 * stored credentials to look something up (the repos a GitHub token can see, a Linear key's teams and projects,
 * the members of the Slack workspace). The settings themselves (`GET /trackers`, `GET /slack`) stay readable,
 * without the account (redactForLan.ts).
 */
const ALWAYS: RegExp[] = [
  /^\/remote-agents(\/|$)/,
  // Who is signed in to the Lookout: listing paired browsers, pairing another device, revoking one.
  /^\/sign-in\/(sessions|codes|revoke)$/,
  /^\/trackers\/.+/,
  // The pull requests a ticket could be linked to, read with this machine's GitHub token.
  /^\/verification\/sync\/candidates$/,
  // The variables checks may read: this machine's list, and which of them its shell has set (names only).
  /^\/verification\/variables$/,
  /^\/slack\/.+/,
  // Catalog searches and previews fetch the URLs in guides.json (agents can write it) from this machine.
  /^\/guides\/catalog(\/|$)/,
];

const REMOVE_PROJECT = /^\/projects\/[^/]+$/;

/** Whether a request may only come from this machine. `pathname` has the API prefix (and any `/p/<id>`) stripped. */
export function thisMachineOnly(method: string | undefined, pathname: string): boolean {
  if (ALWAYS.some((r) => r.test(pathname))) return true;
  if (method === 'GET' || method === 'HEAD') return false;
  if (method === 'DELETE' && REMOVE_PROJECT.test(pathname)) return true;
  return WRITES.some((r) => r.test(pathname));
}
