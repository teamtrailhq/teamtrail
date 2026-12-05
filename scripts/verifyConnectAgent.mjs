// Connecting the coding agent from setup (verify-mcp.mjs): a scratch repo, a fake `claude` on the Lookout's PATH
// and a scratch HOME and Claude config, so nothing touches the real ones. The wizard's Your agent step's Connect
// registers Teamtrail with "Claude Code" (the fake records the call), writes /scout and the sandbox into the repo,
// and says so; First trail charts a trail with a dropped transcript and a Linear link as its sources, kept on this
// machine, and gives the one command that opens Claude Code on it. Settings opens on Basics, each row saying when a
// change applies, and its headings read larger than their sections. Waits on what the user sees.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { lookoutLinks, shootThemes, signInWith } from './e2eHelpers.mjs';
import { e2eTemp } from './e2eTemp.mjs';
import { stopProcess } from './stopProcess.mjs';

/** A git repo, a fake `claude` that records its arguments, and a home of its own. */
function scratch() {
  const base = e2eTemp('teamtrail-connect-e2e-');
  const top = path.join(base, 'app');
  const bin = path.join(base, 'bin');
  fs.mkdirSync(top, { recursive: true });
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(top, 'README.md'), '# App\n');
  const git = (...a) =>
    execFileSync('git', ['-c', 'user.name=e2e', '-c', 'user.email=e2e@teamtrail', ...a], { cwd: top });
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'init');
  const calls = path.join(base, 'claude-calls.txt');
  fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh\necho "$*" >> '${calls}'\n`, { mode: 0o755 });
  const env = {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH}`,
    HOME: path.join(base, 'home'),
    CLAUDE_CONFIG_DIR: path.join(base, 'claude'),
  };
  return { base, top, calls, env };
}

async function startServer(cli, cwd, env) {
  const server = spawn(process.execPath, [cli, '--no-open', '--port', '0'], { cwd, env });
  const links = await new Promise((resolve, reject) => {
    let out = '';
    server.stdout.on('data', (c) => {
      out += c;
      const found = lookoutLinks(out);
      if (found) resolve(found);
    });
    server.on('exit', (code) => reject(new Error(`teamtrail exited ${code}: ${out}`)));
  });
  return { server, ...links };
}

/** The first run up to the setup wizard, then its Your agent step. */
async function openAgentStep(page) {
  const wizard = page.locator('.setup-wizard');
  const start = page.getByRole('button', { name: 'Get started' });
  const deadline = Date.now() + 20_000;
  while (!(await wizard.isVisible().catch(() => false))) {
    if (Date.now() > deadline) throw new Error('the setup wizard never opened');
    if (await start.isVisible().catch(() => false)) await start.click({ timeout: 2_000 }).catch(() => {});
    else await page.waitForTimeout(100);
  }
  await wizard.locator('.setup-stepper').getByRole('button', { name: 'Your agent' }).click();
  return wizard;
}

/**
 * Setup's First trail: a name, the goal, a transcript dropped as a file and a Linear link, then Create trail. The
 * trail keeps both sources (local only) and the command opens Claude Code on it.
 */
async function firstTrailWithSources(wizard, top) {
  await wizard.getByRole('button', { name: 'Next' }).click();
  await wizard.getByText('What should your first trail deliver?').waitFor({ timeout: 10_000 });
  await wizard.locator('.new-trail-title input').fill('Order export');
  await wizard.locator('.doc-destination textarea').fill('Shop owners export their orders as CSV.');
  // A transcript on disk, next to the repo in the step's own folder, dropped as a person would.
  const call = path.join(path.dirname(top), 'call with Northwind.md');
  fs.writeFileSync(call, '# Call\n\nThey export orders to Excel every month.\n');
  await wizard.locator('.src-drop input[type=file]').setInputFiles(call);
  await wizard.getByLabel('Link').fill('https://linear.app/acme/issue/ENG-412');
  await wizard.getByRole('button', { name: 'Add link' }).click();
  await wizard.getByRole('button', { name: 'Create trail' }).click();
  const code = wizard.locator('.agent-cmd code');
  await code.waitFor({ timeout: 15_000 });
  const command = (await code.textContent()) ?? '';
  const id = command.match(/\/scout resume ([\w-]+)'$/)?.[1];
  const dir = id ? path.join(top, '.teamtrail', '.sources', id) : '';
  const kept = dir && fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.json')).length : 0;
  const said = await wizard.getByText(/on the map with 2 sources/).isVisible();
  const ok = !!id && kept === 2 && said && command.startsWith("claude '/scout resume ");
  return { ok, why: `${command}; ${kept} kept; said so ${said}` };
}

/** Settings opens on Basics: each row says what it is now and when a change applies; Edit opens Checks on its own. */
async function basicsRows(page, url) {
  await page.goto(`${url}${url.includes('?') ? '&' : '?'}settings=`);
  const rows = page.locator('.set-row');
  await rows.first().waitFor({ timeout: 15_000 });
  const tags = await page.locator('.set-row .set-scope').allTextContents();
  await rows.filter({ hasText: 'Checks' }).getByRole('button', { name: 'Edit' }).click();
  const alone = await page.locator('.set-scope-note').getByText('Next finished ticket').isVisible({ timeout: 10_000 });
  return tags.includes('Next ticket claimed') && alone;
}

/** Settings' headings (Basics, You, Advanced) read larger than the sections under an open group. */
async function navReadsAsHeadings(page, url) {
  await page.goto(`${url}${url.includes('?') ? '&' : '?'}settings=tracker`);
  const group = page.locator('.sp-grp').first();
  await group.waitFor({ timeout: 15_000 });
  const size = (l) => l.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  return (await size(group)) > (await size(page.locator('.sp-sub').first()));
}

export async function verifyConnectAgent({ browser, cli, log, shots }) {
  const { base, top, calls, env } = scratch();
  const { server, url, pair } = await startServer(cli, top, env);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await signInWith(page, pair);
    const wizard = await openAgentStep(page);
    await wizard.getByRole('button', { name: 'Connect Claude Code' }).click();
    const said = await wizard
      .getByText('Claude Code is set up for this repo.')
      .waitFor({ timeout: 30_000 })
      .then(
        () => true,
        () => false,
      );
    const recorded = fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8') : '';
    const registered = /^mcp add teamtrail -- .*\bmcp$/m.test(recorded);
    const scout = fs.existsSync(path.join(top, '.claude', 'commands', 'scout.md'));
    const local = path.join(top, '.claude', 'settings.local.json');
    const sandbox = fs.existsSync(local) && JSON.parse(fs.readFileSync(local, 'utf8')).sandbox?.enabled === true;
    await shootThemes(page, shots, 'setup-connect-agent');
    const trail = await firstTrailWithSources(wizard, top);
    await shootThemes(page, shots, 'setup-first-trail');
    await wizard.getByRole('button', { name: 'Go to the trail' }).click();
    const basics = await basicsRows(page, url);
    await shootThemes(page, shots, 'settings-basics');
    const nav = await navReadsAsHeadings(page, url);
    await shootThemes(page, shots, 'settings-nav');
    const ok = said && registered && scout && sandbox && trail.ok && basics && nav && !errors.length;
    log(
      `connect agent ${ok ? 'ok' : 'WRONG'}: Connect said so (${said}); registered with Claude Code (${registered}${registered ? '' : `: ${recorded.trim() || 'not called'}`}); /scout written (${scout}); sandbox on (${sandbox}); first trail with sources (${trail.ok}: ${trail.why}); Basics with when each applies (${basics}); settings headings larger than sections (${nav})${errors.length ? `; page errors: ${errors.join(' | ')}` : ''}`,
    );
    return ok;
  } finally {
    await page.close();
    await stopProcess(server);
    if (!process.env.KEEP) fs.rmSync(base, { recursive: true, force: true });
  }
}
