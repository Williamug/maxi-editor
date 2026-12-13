// Makes `maxi-editor` resolve to this repository, through its package.json
// "exports", exactly as it would from node_modules in an app.
import { mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const link = resolve(here, 'node_modules/maxi-editor');
mkdirSync(dirname(link), { recursive: true });
rmSync(link, { recursive: true, force: true });
symlinkSync(resolve(here, '../..'), link, 'dir');
