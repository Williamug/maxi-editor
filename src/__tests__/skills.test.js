/**
 * @jest-environment node
 *
 * The agent skills in skills/, which Laravel Boost (resources/boost/skills),
 * `npx skills sync` (npm package) and `npx skills add` (GitHub) install.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import yaml from 'js-yaml';

const root = join(__dirname, '..', '..');
const skillsDir = join(root, 'skills');
const names = readdirSync(skillsDir);

function parse(name) {
  const text = readFileSync(join(skillsDir, name, 'SKILL.md'), 'utf8');
  const match = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${name}/SKILL.md has no frontmatter`);
  return { meta: yaml.load(match[1]), body: match[2] };
}

describe('agent skills', () => {
  test('there are skills for JavaScript, Laravel and the framework components', () => {
    expect(names.sort()).toEqual(['maxi-editor', 'maxi-editor-frameworks', 'maxi-editor-laravel']);
  });

  test.each(names)('%s has valid frontmatter (Agent Skills format)', (name) => {
    const { meta, body } = parse(name);
    // The name must match its directory: lowercase letters, digits and hyphens, at most 64
    expect(meta.name).toBe(name);
    expect(meta.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(meta.name.length).toBeLessThanOrEqual(64);
    // Agents choose a skill by its description: say what it covers and when not to use it
    expect(typeof meta.description).toBe('string');
    expect(meta.description.length).toBeGreaterThan(100);
    expect(meta.description.length).toBeLessThanOrEqual(1024);
    expect(meta.description).toMatch(/^Use when /);
    expect(meta.license).toBe('MIT');
    expect(body.trim().length).toBeGreaterThan(1000);
  });

  test.each(names)('%s only names other skills that exist, and docs that exist', (name) => {
    const { meta, body } = parse(name);
    const text = meta.description + body;
    for (const [, other] of text.matchAll(/\b(maxi-editor(?:-[a-z]+)?) skill\b|use (maxi-editor(?:-[a-z]+)?)\b/g)) {
      if (other) expect(names).toContain(other);
    }
    for (const [, other] of text.matchAll(/use (maxi-editor(?:-[a-z]+)?)[;.]/g)) expect(names).toContain(other);
    for (const [, file] of text.matchAll(/docs\/([A-Z_]+\.md)/g)) {
      expect(existsSync(join(root, 'docs', file))).toBe(true);
    }
  });

  test('the copy Laravel Boost reads (resources/boost/skills) is up to date', () => {
    expect(() => execFileSync('node', [join(root, 'scripts', 'sync-skills.mjs'), '--check'], { stdio: 'pipe' })).not.toThrow();
  });

  test('the Boost guideline points at a skill that exists', () => {
    const guideline = readFileSync(join(root, 'resources', 'boost', 'guidelines', 'core.md'), 'utf8');
    const named = [...guideline.matchAll(/`(maxi-editor[a-z-]*)` skill/g)].map(m => m[1]);
    expect(named.length).toBeGreaterThan(0);
    named.forEach(skill => expect(names).toContain(skill));
  });

  test('the npm package ships the skills where `skills sync` and Boost look', () => {
    const { files } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(files).toEqual(expect.arrayContaining(['skills', 'resources/boost/skills']));
    // The guideline is for the Composer package only, so Boost doesn't load it twice
    expect(files).not.toContain('resources/boost');
    expect(files).not.toContain('resources/boost/guidelines');
  });
});
