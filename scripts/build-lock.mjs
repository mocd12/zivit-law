import { mkdir, rmdir } from 'node:fs/promises';
import { join } from 'node:path';

// All supported guarded builds share Astro's .astro workspace. Never let a
// contender delete a valid artifact or race a running build.
export async function acquireBuildLock(root) {
  const lock = join(root, '.astro-build.lock');
  try { await mkdir(lock); }
  catch (e) {
    if (e.code === 'EEXIST') throw Error('Another guarded build is running (or a stale .astro-build.lock exists).');
    throw e;
  }
  return async () => { await rmdir(lock); };
}
