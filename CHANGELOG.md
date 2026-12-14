# Changelog

All notable changes to MaxiEditor will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [3.4.0] - 2026-12-14

### Added
- **Agent skills** for coding agents (`maxi-editor`, `maxi-editor-laravel`, `maxi-editor-frameworks`) and a Laravel Boost guideline. Laravel Boost picks them up from the Composer or npm package, `npx skills sync` links them in JavaScript projects, and `npx skills add Williamug/maxi-editor` installs them from GitHub. See [docs/AI_AGENTS.md](docs/AI_AGENTS.md)

## [3.3.0] - 2026-12-14

### Added
- **`theme: 'class'`** follows a `dark` class on `<html>`, as set by Tailwind's class-based dark mode, the Laravel starter kits' Flux appearance switcher and most dark mode switches, and updates when it changes. `'auto'` still follows the operating system
- **[How do I…?](docs/HOW_TO.md)**, a guide with short answers for Blade, HTML markup, React, Vue, Svelte and JavaScript

### Changed
- The README opens with a demo GIF, setup for each stack and why the editor fits forms and Livewire

### Fixed
- An editor whose theme changes from `'auto'` to another theme stops listening for the operating system's setting

## [3.2.0] - 2026-12-13

### Added
- **React, Vue and Svelte components**, in the same package: `maxi-editor/react` (`<MaxiEditor value onChange />`, React 18 and 19), `maxi-editor/vue` (`<MaxiEditor v-model />`, Vue 3), `maxi-editor/svelte/MaxiEditor.svelte` (`bind:value`, Svelte 5) and a `use:maxiEditor` action for Svelte 3, 4 and 5. Every editor option is a prop, the toolbar's plugins are added automatically, `name` adds a hidden input for form posts and server actions, and they render on the server (Next.js, Nuxt, SvelteKit). React, Vue and Svelte are optional peer dependencies. See [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md)

## [3.1.0] - 2026-12-13

### Added
- **Laravel and Livewire package** (`composer require williamug/maxi-editor`): `<x-maxi-editor wire:model="body" />` works with `wire:model` and its modifiers, server-side changes, validation errors, `@if` and `wire:navigate`, on Livewire 3 and 4 and Laravel 12 and 13. The `WithMaxiEditorUploads` trait uploads pasted and dropped images through Livewire and stores them on a disk. In plain Blade forms the component keeps `old()` input. `@maxiEditorAssets` serves the script and stylesheet from the package (or jsDelivr). See [docs/LARAVEL.md](docs/LARAVEL.md)
- `data-maxi-editor`: turns a textarea or div into an editor with no JavaScript, with a preset name (`full`, `minimal`) or JSON options; the plugins the toolbar needs are added automatically. Elements added later are picked up and removed ones cleaned up (`startAutoInit()`, started automatically by the CDN build; also `autoInit()`, `initElement()`)
- A textarea-backed editor now behaves like an ordinary input: typing fires `input` on the textarea, leaving it fires `change` and `blur`, and setting `textarea.value` (as Livewire, Alpine or any code does) updates the editor. Resetting the form restores the editor too
- TypeScript types
- Image upload errors can carry a message for the user (`error.userMessage`), such as a server validation message
- Saved task lists show read-only checkboxes when displayed outside the editor inside `class="maxi-root maxi-content"`
- Short toolbar names (`link`, `table`, `image`…) in `data-maxi-editor` bring their plugins too, and are in the TypeScript types
- Guides: [Getting started](docs/GETTING_STARTED.md), [Forms](docs/FORMS.md), an [API reference](docs/API.md), and a step-by-step tutorial, troubleshooting and a tested HTML Purifier configuration in the [Laravel guide](docs/LARAVEL.md). New example page: `examples/forms.html`

### Fixed
- A required textarea-backed editor that was empty blocked form submission silently (the browser can't show its message on a hidden field). The editor is now highlighted, focused and marked `aria-invalid`, and the browser's message is shown
- Pages restored from an HTML snapshot (Back with `wire:navigate`, Turbo, htmx history) no longer end up with two toolbars per editor

## [3.0.0] - 2026-12-13

The editing engine has been replaced and the UI redesigned; see "Breaking changes".

### Breaking changes
- The editor now runs on [ProseMirror](https://prosemirror.net) instead of `document.execCommand`. Content is held in a document model, so the output HTML is normalized: list items contain paragraphs (`<li><p>…</p></li>`), `<b>`/`<i>`/`<strike>`/`<font color>` become `<strong>`/`<em>`/`<s>`/`<span style="color">`, and markup the editor doesn't support is dropped
- The element passed to `MaxiEditor.set()` becomes the editor's outer container (`editor.container`); `editor.element` is now the editable element inside it. The `maxi-editor` class is replaced by `maxi`
- New stylesheet: all classes are prefixed and scoped to `.maxi-root`, and the editor no longer styles every `button` and `select` on the page. Custom CSS written for v2 will need updating; prefer the `--maxi-*` custom properties
- `editor.history` is now a small facade (`undo`, `redo`, `canUndo`, `canRedo`, `clear`, `depth`); `history.save()` and `history.stack` are gone
- `setContent()` is no longer undoable unless you pass `{ addToHistory: true }`
- Shortcuts use ProseMirror key names (`Mod-Shift-t`); the v2 form (`Ctrl+Shift+T`) is still accepted
- Removed: the `Selection` export, `src/commands/`, `core/History.js`, the unused `utils/a11y.js` and `utils/errorHandler.js`, and the `handlePaste` option
- Published to npm as `maxi-editor` (2.x was only on GitHub Packages as `@williamug/maxi-editor`): `npm install maxi-editor`, or from jsDelivr at `cdn.jsdelivr.net/npm/maxi-editor@3`
- About 120 KB gzipped for the full browser build (was about 22 KB)

### Added
- Redesigned UI: icon toolbar with automatic groups, dropdowns for text style, font and alignment, tooltips with shortcuts, and items that don't fit move into a "More" menu
- Light, dark and system themes (`theme`), `accentColor`, `setTheme()`, `setAccentColor()`
- Inline link editor (`Mod+K`) with URL validation and a preview with open, edit and remove actions
- Colour picker popover with Text and Highlight tabs, recent colours and a custom colour
- Tables: size grid, header row, row/column/merge/delete actions, resizable columns and Tab between cells
- Images: paste and drag-and-drop, toasts instead of `alert()`, optional `uploadImage(file)` hook
- New toolbar items: `code`, `blockquote`, `codeBlock`, `horizontalRule`, `clearFormatting`, `align`, `justifyFull`, `fullscreen`
- `onChange`, `onFocus`, `onBlur`, `onSelectionChange` options and `on()`/`off()` events
- `getJSON()`, `setJSON()`, `getText()`, `isEmpty()`, `focus()`, `blur()`, `hasFocus()`, `notify()`
- `readOnly`, `setReadOnly()`, `statusBar`, `autofocus`, `spellcheck`, `content`, `minHeight`, `maxHeight`, `fonts`, `headingLevels` options
- `registerToolbarItem()`, `addShortcut()` and `addProseMirrorPlugin()` for plugins
- Enhancing a `<textarea>` keeps its value in sync for plain form posts
- Neighbouring lists of the same type are merged; Tab nests list items and never traps focus outside lists and tables
- Accessible dialogs (`role="dialog"`, focus trap, focus return) and keyboard-operable menus
- Floating formatting toolbar on text selection (`bubbleMenu`), placed so it never covers the main toolbar
- Slash commands (`slashCommands`): type `/` to insert blocks, with filtering, keyboard navigation and `registerSlashCommand()` for plugins
- Markdown shortcuts (`markdownShortcuts`) for headings, quotes, lists, task lists, code blocks, dividers and inline formatting, undone with Backspace; `typography` for em dashes and ellipses
- Task lists (`taskList` toolbar item, `Mod+Shift+9`, `[ ] `), saved as `<ul data-type="taskList"><li data-checked="…">`
- Images: drag handle to resize and an image toolbar for alt text, preset sizes, original size and removal (`imageResize`)
- Links: URLs are linked as you type, and pasting a URL over selected text links it (`autolink`)
- Accessibility: WCAG 2.1 AA audit with axe in light and dark themes in CI; a polite live region that announces formatting shortcuts ("Bold on") and the highlighted slash command; `announce()` for apps; `aria-activedescendant` while the slash menu is open; contrast-safe accent, danger and focus colours in dark mode; Windows High Contrast (`forced-colors`) styles; reduced-motion support. See `docs/ACCESSIBILITY.md`
- Browser test suite (Playwright): `npm run test:e2e`, also run in CI
- The CDN/UMD build now includes every plugin, available as `MaxiEditor.HighlightPlugin` and so on
- `escapeHTML`, `isSafeURL` and `schema` are exported
- `sanitizerOptions` config is now applied (it was documented but ignored)
- `examples/` playground and `npm run dev` server with live reload
- Package `exports` map: `maxi-editor`, `maxi-editor/plugins`, `maxi-editor/style.css`

### Security
- DOMPurify is now actually bundled. The browser build previously left `require('dompurify')` unresolved and silently fell back to the built-in sanitizer
- Upgraded DOMPurify to 3.5.1 (fixes several published advisories)
- Fixed a sanitizer bypass where `java&#x09;script:` URLs were kept by the fallback sanitizer
- Escaped user-controlled values inserted into HTML by `Modal`, `InsertLinkPlugin` and `ImageUploadPlugin`
- `sanitize: undefined` no longer disables sanitization

### Fixed
- `package.json` `main` pointed to a file that did not exist
- `npm run dev` crashed on startup
- CI now runs on `v2.x-2` and phase branches, builds the bundle and checks `dist/` is up to date

### Removed
- The v1 single-file editor (`src/maxi-editor.js`) and old demo pages, replaced by `examples/`
- The stray `dist/maxi-editor-styles.js` build artifact

## [2.0.0] - 2025-12-22

### Added

#### Core Features
- Complete modular architecture with 24 separate modules
- `getStats()` method for content statistics (characters, words, paragraphs, sentences, reading time)
- Keyboard shortcuts system with 14 default shortcuts and Mac compatibility
- Comprehensive error handling with ErrorHandler utility
- Memory management with `destroy()` method and automatic cleanup
- Content sanitization with DOMPurify integration

#### Plugins
- **TextColorPlugin** - Change text color with color picker
- **BackgroundColorPlugin** - Change background color with color picker
- **HighlightPlugin** - Highlight text with customizable colors
- **ImageUploadPlugin** - Upload images with validation, preview, and auto-resize
- **TablePlugin** - Insert tables with modal dialog
- **InsertLinkPlugin** - Insert links with URL validation
- **StrikeThroughPlugin** - Strikethrough text formatting
- **RemoveLinkPlugin** - Remove links from text

#### UI Components
- **ColorPicker** - Beautiful color picker with recent colors and custom input
- **Modal** - Reusable modal dialog with custom buttons
- **Toolbar** - Accessible toolbar with keyboard navigation

#### Utilities
- **KeyboardHandler** - Keyboard shortcut management
- **A11yHelper** - Accessibility utilities (screen reader announcements, focus management)
- **ErrorHandler** - Centralized error handling
- **Validation** - Input validation utilities
- **Sanitizer** - XSS protection and content sanitization

#### Accessibility
- WCAG 2.1 Level AA compliance
- Screen reader support (NVDA, JAWS, VoiceOver)
- Keyboard navigation
- ARIA labels and roles
- High contrast mode support
- Reduced motion support
- Live announcements

#### Testing
- 33 comprehensive tests (18 unit + 15 integration)
- Test utilities and fixtures
- Jest configuration
- 100% test pass rate

#### Documentation
- SECURITY.md - Security guidelines and CSP configuration
- ACCESSIBILITY.md - Accessibility features and testing
- KEYBOARD_SHORTCUTS.md - Complete keyboard shortcut reference
- CONTRIBUTING.md - Contribution guidelines
- CHANGELOG.md - Version history

### Changed
- **Breaking:** Restructured entire codebase into modular architecture
- **Breaking:** Changed initialization API to use `MaxiEditor.set()` or `new MaxiEditor()`
- Improved paste handling with multiple clipboard formats
- Enhanced toolbar with better keyboard navigation
- Updated color picker to support customizable palettes

### Fixed
- Memory leaks from event listeners
- XSS vulnerabilities in content handling
- Paste handling edge cases
- Destroy method not cleaning up properly
- History size limits not enforced

### Security
- Added DOMPurify for XSS protection
- Implemented URL validation to block dangerous protocols
- Added input sanitization on paste
- Created SECURITY.md with CSP guidelines
- Sanitize all user-provided content

### Performance
- Debounced history saves (300ms)
- Debounced toolbar updates (50ms)
- History size limits (100 entries default)
- Efficient event listener management
- Optimized rendering

## [1.0.0] - Previous Version

### Initial Release
- Basic rich text editing
- Simple toolbar
- Basic formatting commands
- Undo/redo functionality

---

## Migration Guide

### From 1.x to 2.0

#### Initialization

**Before (1.x):**
```javascript
const editor = new MaxiEditor('#editor');
```

**After (2.0):**
```javascript
const editor = MaxiEditor.set('#editor', {
  toolbar: ['bold', 'italic', 'underline'],
  height: '400px'
});
```

#### Plugins

**Before (1.x):**
Plugins were built-in

**After (2.0):**
```javascript
import { HighlightPlugin, InsertLinkPlugin } from './plugins/index.js';

const editor = MaxiEditor.set('#editor', {
  plugins: [HighlightPlugin, InsertLinkPlugin]
});
```

#### Cleanup

**Before (1.x):**
No cleanup method

**After (2.0):**
```javascript
editor.destroy(); // Always call when done
```

---

[Unreleased]: https://github.com/Williamug/maxi-editor/compare/v3.4.0...HEAD
[3.4.0]: https://github.com/Williamug/maxi-editor/compare/v3.3.0...v3.4.0
[3.3.0]: https://github.com/Williamug/maxi-editor/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/Williamug/maxi-editor/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/Williamug/maxi-editor/compare/v3.0.0...v3.1.0
[3.0.0]: https://github.com/Williamug/maxi-editor/compare/v2.0.1...v3.0.0
[2.0.0]: https://github.com/Williamug/maxi-editor/releases/tag/v2.0.0
[1.0.0]: https://github.com/Williamug/maxi-editor/releases/tag/v1.0.0
