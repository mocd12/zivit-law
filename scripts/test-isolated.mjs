import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { acquireBuildLock } from './build-lock.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
let release;
try {
  release = await acquireBuildLock(root);
  const result = spawnSync(process.execPath, ['--test','--test-concurrency=1','tests/*.test.mjs'], {cwd:root, stdio:'inherit'});
  if (result.status !== 0) process.exitCode = 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally { if (release) await release(); }
