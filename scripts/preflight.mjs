#!/usr/bin/env node
// Read-only discovery; no dependencies, installs, or container mutations.
import { readdir, access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import net from 'node:net';

const args = process.argv.slice(2);
const usage = 'node preflight.mjs inspect <project> [docker|podman] | ports [port ...] | find-free-port';
const names = new Set([
  'AGENTS.md', 'CLAUDE.md', 'package.json', 'pnpm-lock.yaml', 'package-lock.json',
  'yarn.lock', 'bun.lock', 'bun.lockb', 'pyproject.toml', 'uv.lock',
  'requirements.txt', '.python-version', '.node-version', '.nvmrc',
  '.tool-versions', 'ruff.toml', '.ruff.toml', 'biome.json', 'biome.jsonc',
  'Cargo.toml', 'Cargo.lock', 'go.mod', 'go.sum', 'global.json',
  'Containerfile', 'Dockerfile', 'compose.yaml', 'compose.yml',
  'docker-compose.yaml', 'docker-compose.yml', '.gitignore',
]);
const excluded = new Set(['.git', 'node_modules', '.venv', 'venv', 'vendor', 'dist', 'build', 'target', '.next']);

function probe(command, commandArgs) {
  const result = spawnSync(command, commandArgs, {
    encoding: 'utf8', timeout: 10000, maxBuffer: 65536, shell: false,
    windowsHide: true,
  });
  // Do not dump daemon/config output that might contain host details.
  return result.error ? { ok: false, error: result.error.code ?? result.error.message }
    : { ok: result.status === 0, exitCode: result.status };
}

async function inspect(project, engine) {
  const root = path.resolve(project);
  const files = [];
  const warnings = [];
  let truncated = false;
  let count = 0;
  async function walk(directory, depth) {
    let entries;
    try { entries = await readdir(directory, { withFileTypes: true }); }
    catch (error) { warnings.push({ path: path.relative(root, directory), error: error.code }); return; }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (++count > 10000) { truncated = true; return; }
      const full = path.join(directory, entry.name);
      const relative = path.relative(root, full).split(path.sep).join('/');
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory() && !excluded.has(entry.name)) {
        if (depth < 3) await walk(full, depth + 1);
        else truncated = true;
      } else if (entry.isFile() && (names.has(entry.name) ||
        relative.startsWith('.container/') || relative.startsWith('.vscode/') ||
        relative.startsWith('.devcontainer/'))) {
        // Never print file contents, especially .env or credentials.
        files.push(relative);
      }
    }
  }
  const entries = await readdir(root);
  await walk(root, 0);
  let gitMarker = false;
  try { await access(path.join(root, '.git')); gitMarker = true; } catch {}
  const repoName = path.basename(root);
  const worktreeParent = path.join(path.dirname(root), repoName + '.worktrees');
  const result = { root, repoName, worktreeParent, empty: entries.length === 0, gitMarker, files, truncated, warnings };
  if (engine) result.engine = {
    name: engine, cli: probe(engine, ['--version']),
    compose: probe(engine, ['compose', 'version']), daemon: probe(engine, ['info']),
  };
  return result;
}

async function checkPort(port) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', error => resolve({ port, available: false, error: error.code }));
    server.listen({ host: '127.0.0.1', port, exclusive: true }, () => {
      const actualPort = server.address().port;
      server.close(() => resolve({ port: actualPort, available: true }));
    });
  });
}

async function findFreePort() {
  const reserved = (await readFile('/proc/sys/net/ipv4/ip_local_reserved_ports', 'utf8')).trim();
  const ranges = reserved ? reserved.split(',').map(range => range.split('-').map(Number)) : [];

  for (let port = 49152; port <= 65535; port++) {
    if (ranges.some(([start, end = start]) => port >= start && port <= end)) continue;

    const result = await checkPort(port);
    if (result.available) return port;
    if (!['EADDRINUSE', 'EACCES'].includes(result.error)) {
      throw new Error(`Could not check TCP port ${port}: ${result.error}`);
    }
  }

  throw new Error('No free IPv4 loopback TCP port found in the range 49152-65535.');
}

try {
  if (args[0] === 'inspect' && args[1] && args.length <= 3 &&
      (!args[2] || ['docker', 'podman'].includes(args[2]))) {
    console.log(JSON.stringify(await inspect(args[1], args[2])));
  } else if (args[0] === 'find-free-port' && args.length === 1) {
    console.log(await findFreePort());
  } else if (args[0] === 'ports') {
    const ports = args.slice(1).map(Number);
    if (ports.some(p => !Number.isInteger(p) || p < 1 || p > 65535)) throw new Error('Ports must be integers from 1 to 65535');
    console.log(JSON.stringify({ ports: await Promise.all((ports.length ? ports : [0]).map(checkPort)),
      note: 'Snapshot only; ports are released, not reserved. Run on the host that publishes container ports.' }));
  } else throw new Error(usage);
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 1;
}
