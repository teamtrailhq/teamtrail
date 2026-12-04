// Connecting the coding agent from setup (verify-mcp.mjs): a scratch repo, a fake `claude` on the Lookout's PATH
// and a scratch HOME and Claude config, so nothing touches the real ones. The wizard's Your agent step's Connect
// registers Teamtrail with "Claude Code" (the fake records the call), writes /scout and the sandbox into the repo,
// and says so; the idea typed in the step goes into the one command that opens Claude Code. Settings' groups read
// larger than their sections. Waits on what the user sees.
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

/** Settings' open group reads larger than the sections under it. */
async function navReadsAsHeadings(page, url) {
  await page.goto(`${url}${url.includes('?') ? '&' : '?'}settings=tracker`);
  const group = page.locator('.sp-grp.on');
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
    await wizard.getByLabel(/with your first idea/).fill('Export as CSV');
    const command = await wizard.locator('.setup-start code').textContent();
    const started = command === "claude '/scout new Export as CSV'";
    await shootThemes(page, shots, 'setup-connect-agent');
    const nav = await navReadsAsHeadings(page, url);
    await shootThemes(page, shots, 'settings-nav');
    const ok = said && registered && scout && sandbox && started && nav && !errors.length;
    log(
      `connect agent ${ok ? 'ok' : 'WRONG'}: Connect said so (${said}); registered with Claude Code (${registered}${registered ? '' : `: ${recorded.trim() || 'not called'}`}); /scout written (${scout}); sandbox on (${sandbox}); start command (${started}: ${command}); settings groups larger than sections (${nav})${errors.length ? `; page errors: ${errors.join(' | ')}` : ''}`,
    );
    return ok;
  } finally {
    await page.close();
    await stopProcess(server);
    if (!process.env.KEEP) fs.rmSync(base, { recursive: true, force: true });
  }
}
