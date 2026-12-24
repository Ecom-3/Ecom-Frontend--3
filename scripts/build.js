import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const stage = path.join(root, '.dist-build');
const output = path.join(root, 'dist');
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');

if (!stage.startsWith(`${root}${path.sep}`) || !output.startsWith(`${root}${path.sep}`)) {
  throw new Error('Build output path must stay inside the frontend project.');
}

const result = spawnSync(process.execPath, [vite, 'build', '--outDir', '.dist-build', '--emptyOutDir'], {
  cwd: root,
  stdio: 'inherit',
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

if (!fs.existsSync(path.join(stage, 'index.html'))) {
  throw new Error('Vite completed without producing the staged index.html.');
}
fs.mkdirSync(output, { recursive: true });

// Copy fingerprinted assets before publishing the new HTML. Keep prior hashes
// so tabs opened before a deployment can still load their lazy route chunks.
for (const entry of fs.readdirSync(stage, { withFileTypes: true })) {
  if (entry.name === 'index.html') continue;
  fs.cpSync(path.join(stage, entry.name), path.join(output, entry.name), {
    recursive: entry.isDirectory(),
    force: true,
  });
}

const stagedIndex = path.join(output, `.index-${process.pid}.tmp`);
fs.copyFileSync(path.join(stage, 'index.html'), stagedIndex);
fs.renameSync(stagedIndex, path.join(output, 'index.html'));
fs.rmSync(stage, { recursive: true, force: true });
