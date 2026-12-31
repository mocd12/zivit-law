import { readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { acquireBuildLock } from './build-lock.mjs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { productionCandidateEnv, validateProductionCandidate, validateProductionCandidateConfig, PRODUCTION_CANDIDATE_DIR, PRODUCTION_CANDIDATE_CONFIG } from './production-candidate.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = join(root, PRODUCTION_CANDIDATE_DIR);
const configPath = join(root, PRODUCTION_CANDIDATE_CONFIG);
const dryRunDir = join(root, '.wrangler/production-candidate-dry-run');
const run = (args, env) => {
  const result = spawnSync(process.execPath, args, { cwd: root, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error('Candidate gate failed: ' + args.join(' '));
};

let release;
try {
  release = await acquireBuildLock(root);
  await rm(dir, { recursive: true, force: true });
  await rm(dryRunDir, { recursive: true, force: true });
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== '--dry-run')) throw Error('Only --dry-run is supported');
  const env = productionCandidateEnv();
  validateProductionCandidateConfig(JSON.parse(await readFile(configPath, 'utf8')));
  // Existing tests perform synthetic builds with different origins: keep their default env.
  const testEnv = { ...env };
  for (const key of ['SITE_URL', 'SITE_INDEXABLE', 'CONTACT_FORM_ENABLED', 'CONTACT_ENABLED', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET']) delete testEnv[key];
  run(['node_modules/astro/bin/astro.mjs', 'check'], env);
  run(['node_modules/typescript/bin/tsc', '--ignoreConfig', '--noEmit', '--strict', '--target', 'ES2022', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--allowImportingTsExtensions', '--lib', 'ES2022,DOM', '--skipLibCheck', 'worker/contact.ts', 'worker/index.ts'], env);
  run(['--test','--test-concurrency=1','tests/*.test.mjs'], testEnv);
  // Astro CLI outDir overrides its default staging output. The staging artifact is never removed here.
  run(['node_modules/astro/bin/astro.mjs', 'build', '--outDir', dir], env);
  const sizes = await validateProductionCandidate(dir);
  console.log('Isolated candidate verified; noindex, disabled contact, correct public origin.', sizes);
  if (args.length) {
    validateProductionCandidateConfig(JSON.parse(await readFile(configPath, 'utf8')));
    run(['node_modules/wrangler/bin/wrangler.js','deploy','--dry-run','--config',configPath,'--outdir',dryRunDir,'--no-autoconfig'], { ...env, WRANGLER_SEND_METRICS:'false' });
    console.log('Wrangler dry-run complete; nothing uploaded.');
  }
} catch (error) {
  if (release) {
    await rm(dir, { recursive: true, force: true });
    await rm(dryRunDir, { recursive: true, force: true });
  }
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (release) await release();
}
