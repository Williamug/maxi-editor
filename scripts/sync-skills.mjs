#!/usr/bin/env node
/**
 * Copies the agent skills in skills/ (the originals) to resources/boost/skills/,
 * where Laravel Boost looks for a package's skills, in both the Composer and
 * the npm package. `npm run build` runs this; CI fails if the copy is stale.
 *
 *   node scripts/sync-skills.mjs          copy
 *   node scripts/sync-skills.mjs --check  exit 1 if the copy differs
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'skills');
const target = join(root, 'resources', 'boost', 'skills');

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

function snapshot(dir) {
  return new Map(files(dir).map(path => [relative(dir, path), readFileSync(path, 'utf8')]));
}

if (process.argv.includes('--check')) {
  const want = snapshot(source);
  const have = snapshot(target);
  const stale = [...new Set([...want.keys(), ...have.keys()])].filter(file => want.get(file) !== have.get(file));
  if (stale.length) {
    console.error(`resources/boost/skills is out of date (${stale.join(', ')}). Run 'npm run build' and commit the result.`);
    process.exit(1);
  }
  console.log('resources/boost/skills matches skills/');
} else {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
  console.log(`Copied ${readdirSync(source).length} skills to resources/boost/skills`);
}
