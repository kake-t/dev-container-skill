import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, renameSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function render(name) {
  const url = new URL('../assets/container/' + name + '.tmpl', import.meta.url);
  return readFileSync(url, 'utf8').replaceAll('@@REPO_NAME@@', 'my-app');
}

test('compose, editors and MulmoTerminal use the same siblings', () => {
  const compose = render('compose.yaml');
  assert.match(compose, /source: \.\.\/\.\.\/my-app\.worktrees\s+target: \/workspace\/my-app\.worktrees/);
  assert.ok(!compose.includes('source: worktrees'));
  assert.equal(JSON.parse(render('devcontainer.json')).workspaceFolder, '/workspace/my-app');
  assert.equal(JSON.parse(render('zed-workspace-settings.json')).git.worktree_directory, '../my-app.worktrees');
  const entry = render('Containerfile').replace(/\\\r?\n/g, '').match(/^ENTRYPOINT (.*)$/m);
  const command = JSON.parse(entry[1])[2];
  assert.ok(command.includes('cd "/workspace/my-app"'));
  assert.ok(command.includes('ln -sT "$PWD.worktrees" "$link"'));
});

test('Git resolves both sides after relocating the sibling pair', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dev-siblings-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const base = path.join(dir, 'host');
  const main = path.join(base, 'my-app');
  mkdirSync(main, { recursive: true });
  const script = fileURLToPath(new URL('./preflight.mjs', import.meta.url));
  const info = JSON.parse(execFileSync(process.execPath, [script, 'inspect', main]));
  assert.equal(info.repoName, 'my-app');
  assert.equal(info.worktreeParent, main + '.worktrees');
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git(main, 'init', '-q', '-b', 'main');
  git(main, '-c', 'user.name=Test', '-c', 'user.email=test@example.org',
    'commit', '--no-gpg-sign', '--allow-empty', '-qm', 'initial');
  git(main, 'config', '--local', 'worktree.useRelativePaths', 'true');
  git(main, 'worktree', 'add', '-q', '-b', 'task', path.join(info.worktreeParent, 'task'));
  const moved = path.join(dir, 'workspace');
  renameSync(base, moved);
  const repo = path.join(moved, 'my-app');
  const task = path.join(repo + '.worktrees', 'task');
  assert.equal(git(task, 'branch', '--show-current'), 'task');
  assert.equal(git(task, 'status', '--porcelain'), '');
  assert.equal(git(repo, 'status', '--porcelain'), '');
  const entries = git(repo, 'worktree', 'list', '--porcelain', '-z').split('\0');
  assert.ok(entries.some(line => line.startsWith('worktree ') &&
    path.relative(task, line.slice(9)) === ''));
});
