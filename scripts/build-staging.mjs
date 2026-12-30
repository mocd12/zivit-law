import { rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { acquireBuildLock } from './build-lock.mjs';
import { fileURLToPath } from 'node:url';
import { validateStaticQuality } from './static-quality.mjs';
import { stagingEnv, validateStaging } from './staging.mjs';

const dist = new URL('../dist/', import.meta.url);
const root = new URL('../', import.meta.url);
const run = (args, env) => {
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error('Build gate failed: ' + args.join(' '));
};
let release;
try {
  release = await acquireBuildLock(fileURLToPath(root));
  // Remove stale output even when configuration or validation fails.
  await rm(dist, { recursive: true, force: true });
  const env = stagingEnv();
  run(['node_modules/astro/bin/astro.mjs', 'check'], env);
  run(['node_modules/typescript/bin/tsc', '--ignoreConfig', '--noEmit', '--strict', '--target', 'ES2022', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--allowImportingTsExtensions', '--lib', 'ES2022,DOM', '--skipLibCheck', 'worker/contact.ts', 'worker/index.ts'], env);
  // Astro builds share .astro/.prerender even with distinct output directories.
  run(['--test', '--test-concurrency=1', 'tests/*.test.mjs'], env);
  run(['node_modules/astro/bin/astro.mjs', 'build'], env);
  await validateStaging(fileURLToPath(dist));
  const sizes = await validateStaticQuality(fileURLToPath(dist));
  console.log('Staging artifact verified; noindex, CSP and static quality checks present.', sizes);
} catch (error) {
  if (release) await rm(dist, { recursive: true, force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (release) await release();
}
