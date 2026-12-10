import { untrusted } from '../evidence/github/prText';
import { canonicalJson } from '../lib/canonicalJson';
import type { Proof, ProofSignature } from '../model/proof';
import { codeReviewLine } from '../verification/codeReviewLine';
import { guardLines } from './guardLines';
import { proofBadge } from './proofBadge';
import { proofMarker } from './proofMarker';
import { proofRuleLines } from './proofRuleLines';

/** Agent-written text as inert Markdown: flattened and capped, then every character Markdown acts on escaped. */
const md = (text: string, max = 200) => untrusted(text, max).replace(/[\\*_[\]()#|!~+-]/g, (c) => `\\${c}`);

const date = (ms: number) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
const short = (sha: string | null) => (sha ? sha.slice(0, 8) : 'none');

/** Each check the trail lead accepted the work without: who skipped it, and why. */
const waivedLines = (p: Proof) =>
  (p.waived ?? []).map((w) => `- ⏭️ \`${md(w.argv.join(' '), 120)}\` skipped by ${md(w.by, 60)}: ${md(w.reason)}`);

/** Each check the change was outside of: the trail lead scoped it to part of the repo (its `paths`). */
const outOfScopeLines = (p: Proof) =>
  (p.outOfScope ?? []).map((c) => `- ⏭️ ${md(c.name, 60)} (\`${md(c.argv.join(' '), 120)}\`) skipped: ${md(c.reason)}`);

function checkLines(p: Proof): string[] {
  return [...ranLines(p), ...outOfScopeLines(p), ...waivedLines(p), ...retriedLines(p)];
}

/** Each check that passed only on retry, on code it had failed on, and what the trail lead made of it. */
const retriedLines = (p: Proof) =>
  (p.retried ?? []).map(
    (r) =>
      `- 🔁 ${md(r.name, 60)}${r.test ? ` (${md(r.test, 120)})` : ''} passed on retry: it failed in ${md(r.failedIn, 20)} on ${short(r.head)} with no change · ${retriedStatus(r)}`,
  );

function retriedStatus(r: NonNullable<Proof['retried']>[number]) {
  if (r.accepted) return 'the trail lead accepted the pass';
  return r.mode === 'enforce' ? 'waiting for the trail lead' : 'flagged, not held';
}

function ranLines(p: Proof): string[] {
  if (p.attempt.remote && !p.attempt.runner)
    return ['- No check ran here: the work was submitted from another machine.'];
  if (!p.checks.length) return p.waived?.length || p.outOfScope?.length ? [] : ['- No checks ran.'];
  const by = p.attempt.runner ? [`Ran by ${md(p.attempt.runner, 60)}, on the pushed commit:`] : [];
  return [
    ...by,
    ...p.checks.map(
      (c) =>
        `- ${c.passed ? '✅' : '❌'} \`${md(c.argv.join(' '), 120)}\` (exit ${c.exitCode ?? 'none'}, ${Math.round(c.durationMs / 100) / 10}s)${c.knownFailure ? ' · known failure, already failing on main' : ''}`,
    ),
  ];
}

function criteriaLines(p: Proof): string[] {
  const c = p.criteria;
  if (!c.lines.length) return ['- No acceptance criteria.'];
  const head = `${c.verified} verified by Teamtrail, ${c.claimed} claimed by the agent${c.confirmed ? '' : ', not confirmed by the trail lead'}`;
  return [`${head}:`, ...c.lines.map((l) => `- ${md(l)}`)];
}

/** Which model a review ran on against the author's, when it reported one; same-model reviews say so. */
function reviewModel(r: Proof['reviews'][number], author?: string): string {
  if (!r.model) return '';
  if (r.sameModel) return `, reviewed by the same model (${md(r.model, 60)})`;
  return author ? `, on ${md(r.model, 60)}, author on ${md(author, 60)}` : `, on ${md(r.model, 60)}`;
}

/** The reviewer's code review pass, told apart from what Teamtrail saw: it is the reviewer's word. */
const codeReview = (r: Proof['reviews'][number]) =>
  r.codeReview ? ` (by the reviewer's word, ${md(codeReviewLine(r.codeReview))})` : '';

function reviewLines(p: Proof): string[] {
  if (!p.reviews.length) return ['- No review.'];
  return p.reviews.map(
    (r) =>
      `- ${r.verdict} by ${md(r.by, 60)} (${r.byKind}${r.independent ? ', not the author' : ', NOT independent'}${reviewModel(r, p.attempt.model)}): ${md(r.summary)}${codeReview(r)}`,
  );
}

function decisionLines(p: Proof): string[] {
  if (!p.decisions.length) return ['- None recorded.'];
  return p.decisions.map(
    (d) =>
      `- ${md(d.id, 20)}${d.superseded ? ' (superseded)' : ''}: ${md(d.summary)}, decided by ${d.decidedByName ? `${md(d.decidedByName, 60)} (${md(d.decidedBy, 60)})` : md(d.decidedBy, 60)}, ${date(d.decidedAt)} UTC`,
  );
}

/** Each guide the work was done under: version, whether the trail or the ticket gave it, its checklist. */
function guideLines(p: Proof): string[] {
  if (!p.guides) return [];
  if (!p.guides.length) return ['', '**Guides:** none.'];
  const line = (g: NonNullable<Proof['guides']>[number]) => {
    const parts = [
      `${md(g.id, 60)}${g.version ? ` ${md(g.version, 20)}` : ''}`,
      g.via === 'type' ? 'by ticket type' : 'added to the ticket',
      ...(g.disabled ? ['not usable, its approved checks ran'] : []),
      ...(g.checklist ? [`checklist ${g.checklist.answered} of ${g.checklist.items}`] : []),
    ];
    return `- ${parts.join(', ')}`;
  };
  return ['', '**Guides:**', ...p.guides.map(line)];
}

function gitLines(p: Proof): string[] {
  const g = p.git;
  if (!g) return [];
  const flags = g.flags.length ? `, flagged: ${g.flags.map((f) => md(f, 40)).join(', ')}` : '';
  return [
    '',
    `**Changes:** ${short(g.base)} → ${short(g.head)} on ${md(g.branch ?? 'detached HEAD', 80)}, ${g.files} files (+${g.add} −${g.del})${flags}`,
    ...scopeLines(g.scope),
  ];
}

const SCOPE_SHOWN = 10;
const path = (s: string) => md(s, 120);

/** What changed outside the files the agent declared: the code a reviewer reads first, since nothing asked for it. */
function scopeLines(s?: { declared: string[]; outside: string[] }): string[] {
  if (!s) return [];
  const declared = s.declared.slice(0, SCOPE_SHOWN).map(path).join(', ');
  if (!s.outside.length) return ['', `**Scope:** every changed file is inside the declared ${declared}.`];
  const more = s.outside.length > SCOPE_SHOWN ? `, and ${s.outside.length - SCOPE_SHOWN} more` : '';
  const files = s.outside.slice(0, SCOPE_SHOWN).map(path).join(', ');
  return [
    '',
    `**Scope:** ${s.outside.length} changed file${s.outside.length === 1 ? '' : 's'} outside the declared ${declared}: ${files}${more}.`,
  ];
}

/**
 * The proof as a pull request shows it. Everything an agent wrote is escaped; the hidden marker carries the digest
 * so a changed copy can be told from the original; the last line carries the proof itself (base64 of its canonical
 * JSON) so anyone can check the text against it (verifyProofText.ts).
 */
export function proofMarkdown(p: Proof, signature?: ProofSignature): string {
  const title = p.status === 'verified' ? 'Verified by Teamtrail' : 'Not verified by Teamtrail';
  const lines = [
    proofMarker(p.digest, signature),
    proofBadge(p.status),
    '',
    `### ${title}`,
    '',
    `**${md(p.ticket.key, 20)} ${md(p.ticket.title, 120)}** · ${md(p.trail, 80)} · level ${p.level}`,
    '',
    ...(p.gaps.length ? ['**Not yet proven:**', ...p.gaps.map((g) => `- ${md(g)}`), ''] : []),
    '**Checks Teamtrail ran:**',
    ...checkLines(p),
    ...guardLines(p, md),
    '',
    '**Acceptance criteria:**',
    ...criteriaLines(p),
    '',
    '**Review:**',
    ...reviewLines(p),
    '',
    '**Decisions this relies on:**',
    ...decisionLines(p),
    ...proofRuleLines(p, md),
    ...guideLines(p),
    ...gitLines(p),
    '',
    `<sub>Attempt ${md(p.attempt.id, 40)} by ${md(p.attempt.agent, 60)}${p.earlier.length ? ` after ${p.earlier.length} earlier` : ''} · ${p.digest.slice(0, 19)}… · Teamtrail records what ran on the trail lead's machine; it does not judge the code.</sub>`,
    '',
    `<!-- teamtrail:proof-data ${Buffer.from(canonicalJson(p)).toString('base64')} -->`,
  ];
  return lines.join('\n');
}
