#!/usr/bin/env node
// Root test entry: `npm test` from the repo root.
//   default        web unit suite (vitest) + bundle-size check is separate (npm run check:size)
//   --py           also run the Python terrain suite (slow: builds real terrain, ~10+ min)
//   --e2e          also run the Playwright smokes (needs `npx playwright install chromium`)
// shortcut: Python tests are opt-in because they take minutes, upgrade when they get a fast tier.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const win = process.platform === 'win32';
const run = (cmd, a, cwd) => {
  console.log(`\n> ${cwd.replace(root, '.')}: ${cmd} ${a.join(' ')}`);
  const r = spawnSync(cmd, a, { cwd, stdio: 'inherit', shell: win && cmd === 'npm' });
  if (r.error) console.error(String(r.error));
  if (r.status !== 0) { console.error(`FAILED: ${cmd} ${a.join(' ')}`); process.exit(r.status || 1); }
};
const web = join(root, 'web');
run('npm', ['test'], web);
if (args.has('--py')) {
  const venv = join(root, 'generator', '.venv', win ? 'Scripts/python.exe' : 'bin/python');
  run(existsSync(venv) ? venv : 'python', ['-m', 'pytest', 'generator', '-q'], root);
}
if (args.has('--e2e')) run('npm', ['run', 'test:e2e'], web);
console.log('\nAll requested suites passed.');
