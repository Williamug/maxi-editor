# AI coding agents

MaxiEditor ships **agent skills**: instructions that coding agents such as Claude Code, Cursor, Codex, Copilot and Gemini read when a task involves the editor. They tell the agent how to add the editor, which options exist, what's easy to get wrong, and how to fix common problems, for the version you have installed.

| Skill | The agent uses it for |
| --- | --- |
| `maxi-editor` | Plain HTML and JavaScript: `data-maxi-editor`, `MaxiEditor.set()`, presets, options, uploads, plugins and custom buttons, saving and showing content |
| `maxi-editor-laravel` | Laravel: the `<x-maxi-editor>` component, `@maxiEditorAssets`, Livewire `wire:model`, uploads with the trait, mews/purifier, dark mode with Flux, troubleshooting |
| `maxi-editor-frameworks` | The React, Vue and Svelte components, with Next.js, Nuxt, SvelteKit and Inertia |

The skills follow the [Agent Skills](https://agentskills.io) format: a folder per skill with a `SKILL.md` file. They're in [`skills/`](../skills) in this repository, and in both packages.

## Laravel, with Laravel Boost

[Laravel Boost](https://laravel.com/docs/boost) (version 2 or later) finds the skills in the Composer package, along with a short guideline that is always loaded and tells the agent to use `<x-maxi-editor>`, where `@maxiEditorAssets` goes, and to sanitize the HTML.

After `composer require williamug/maxi-editor`:

```bash
php artisan boost:update    # asks whether to add packages with new guidelines or skills
```

or run `php artisan boost:install` and select `williamug/maxi-editor` in the list of third-party packages. Boost then installs the skills into your agents' skills folders and adds the guideline to their instructions file (`CLAUDE.md`, `AGENTS.md`…). Run `php artisan boost:update` after updating the package to refresh them.

Apps that install the editor from npm (bundled with Vite) instead of Composer get the skills the same way: Boost also reads npm packages the app depends on directly.

## JavaScript projects

**From the installed package**, with the [`skills` CLI](https://github.com/vercel-labs/skills):

```bash
npm install maxi-editor
npx skills sync
```

`skills sync` finds the skills in `node_modules/maxi-editor/skills/` and links them into `.agents/skills/` and your agents' folders (for example `.claude/skills/`), so they update when you update the package. To keep them linked after every install, add it to your `prepare` script: `"prepare": "skills sync -y"` (with `skills` as a dev dependency).

**From GitHub**, for any project, including ones that load the editor from a CDN:

```bash
npx skills add Williamug/maxi-editor                       # choose the skills
npx skills add Williamug/maxi-editor --skill maxi-editor   # just one
```

These follow the repository's `main` branch, which is the latest release.

## Without a tool

Copy the skill folders you want from `node_modules/maxi-editor/skills/` (or from [`skills/`](../skills) on GitHub) into your agent's skills folder: `.claude/skills/` for Claude Code, `.agents/skills/` for most others. Or tell your agent to read `node_modules/maxi-editor/skills/<skill>/SKILL.md` before working on the editor.

## For contributors

The originals are in `skills/`. `npm run build` copies them to `resources/boost/skills/`, where Boost looks, and CI fails if that copy is out of date. `src/__tests__/skills.test.js` checks each skill's frontmatter and that the docs and skills it refers to exist. The Boost guideline is `resources/boost/guidelines/core.md`. When a change affects how the editor is used, update the matching skill in the same pull request.
