import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import net from 'node:net';

const script = fileURLToPath(new URL('./preflight.mjs', import.meta.url));
function run(...args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { windowsHide: true });
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, stdout, stderr }));
  });
}

test('discovers nested configs without exposing file contents or dependencies', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dev-container-test-'));
  try {
    await mkdir(path.join(root, '.devcontainer'));
    await mkdir(path.join(root, 'node_modules'));
    await writeFile(path.join(root, 'package.json'), '{"secret":"DO_NOT_PRINT"}');
    await writeFile(path.join(root, '.devcontainer', '.env'), 'SECRET=DO_NOT_PRINT');
    await writeFile(path.join(root, 'node_modules', 'package.json'), '{}');
    const result = await run('inspect', root);
    assert.equal(result.code, 0);
    const report = JSON.parse(result.stdout);
    assert.deepEqual(report.files.sort(), ['.devcontainer/.env', 'package.json']);
    assert.equal(report.empty, false);
    assert.equal(report.truncated, false);
    assert.ok(!result.stdout.includes('DO_NOT_PRINT'));
    assert.equal((await run('inspect', path.join(root, 'missing'))).code, 1);
    assert.equal((await run('inspect', root, 'invalid-engine')).code, 1);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('reports occupied and available ports and rejects invalid input', async () => {
  const server = net.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const result = await run('ports', String(server.address().port));
    assert.equal(result.code, 0);
    assert.equal(JSON.parse(result.stdout).ports[0].available, false);
    const free = await run('ports');
    assert.equal(free.code, 0);
    assert.equal(JSON.parse(free.stdout).ports[0].available, true);
    assert.ok(JSON.parse(free.stdout).ports[0].port > 0);
    assert.equal((await run('ports', '65536')).code, 1);
    assert.equal((await run('ports', 'invalid')).code, 1);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
