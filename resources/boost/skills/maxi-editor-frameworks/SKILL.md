---
name: maxi-editor-frameworks
description: "Use when adding, configuring or debugging the MaxiEditor rich text editor with its React, Vue or Svelte components (imports maxi-editor/react, maxi-editor/vue, maxi-editor/svelte), including Next.js, Nuxt, SvelteKit and Inertia apps: binding the HTML value, props and options, form posts and server actions, image uploads, refs and editor methods, custom buttons, dark mode, and TypeScript. For plain HTML/JavaScript use maxi-editor; for Blade or Livewire use maxi-editor-laravel."
license: MIT
metadata:
  author: Williamug
---

# MaxiEditor in React, Vue and Svelte

The components ship in the `maxi-editor` npm package. React, Vue and Svelte are optional peer dependencies. All three wrap the same editor, so they behave the same.

Full guide: `node_modules/maxi-editor/docs/FRAMEWORKS.md`, or https://github.com/Williamug/maxi-editor/blob/main/docs/FRAMEWORKS.md. Short answers per setting: `docs/HOW_TO.md`; every option and method: `docs/API.md`.

## Setup

```bash
npm install maxi-editor
```

Import the stylesheet once (entry file or root layout): `import 'maxi-editor/style.css';`. In Nuxt, add `'maxi-editor/style.css'` to `css` in `nuxt.config.ts`.

| Framework | Import | Binding |
| --- | --- | --- |
| React 18/19 | `import { MaxiEditor } from 'maxi-editor/react'` | `value` + `onChange(html, editor)` |
| Vue 3 | `import { MaxiEditor } from 'maxi-editor/vue'` | `v-model` |
| Svelte 5 | `import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte'` | `bind:value` |
| Svelte 3, 4, 5 | `import { maxiEditor } from 'maxi-editor/svelte'` | `use:maxiEditor={{ value, onChange }}` on an empty element |

```jsx
const [body, setBody] = useState('');
<MaxiEditor value={body} onChange={setBody} placeholder="Write…" ariaLabel="Post body" />
```

```vue
<MaxiEditor v-model="body" placeholder="Write…" aria-label="Post body" />
```

```svelte
<MaxiEditor bind:value={body} placeholder="Write…" ariaLabel="Post body" />
```

## How the components behave

- They start from the **`full` preset** (headings, formatting, colours, alignment, lists, links, images, tables), and **add the plugins the toolbar needs**. `preset="minimal"` gives bold, italic, underline, link and lists.
- **Every editor option is a prop** (camelCase in React and Svelte, kebab-case or camelCase in Vue; Vue also takes an `options` object). Booleans can be bare: `statusBar`, Vue `status-bar`.
- **Only `theme`, `readOnly`, `accentColor`, `height` and `width` update in place.** Everything else (`toolbar`, `plugins`, `preset`, `placeholder`…) is read when the editor is created; to change it, change the component's `key`.
- The value round-trips without moving the cursor, setting the value from outside doesn't call `onChange`, and an empty editor is `''`.
- Unmounting destroys the editor. React StrictMode leaves one editor.

## Server rendering

They render on the server as an empty `<div>` and create the editor in the browser: no `dynamic(..., { ssr: false })`, `<ClientOnly>` or `browser` checks needed. `maxi-editor/react` is marked `'use client'`, so a Next.js server component can render it directly, but it can't pass functions such as `onChange`; for state, use it inside your own `'use client'` component.

## Forms and server actions

`name="body"` adds a hidden input that always holds the HTML:

```tsx
// Next.js server component with a server action
async function createPost(form: FormData) {
  'use server';
  const body = String(form.get('body') ?? ''); // sanitize before storing
}

<form action={createPost}>
  <MaxiEditor name="body" ariaLabel="Body" />
  <button>Publish</button>
</form>
```

The same works for plain form posts and SvelteKit form actions. With form libraries, bind it like a custom input, e.g. React Hook Form's `<Controller render={({ field }) => <MaxiEditor value={field.value} onChange={field.onChange} onBlur={field.onBlur} />} />`.

**Always sanitize the HTML on the server** (DOMPurify with jsdom, sanitize-html…) before storing or rendering it. What to allow: `docs/FORMS.md#accepting-html-on-the-server`.

## Using the editor instance

| Framework | Instance |
| --- | --- |
| React | `const ref = useRef(null)`, `<MaxiEditor ref={ref} />`, `ref.current` (`null` until created) |
| Vue | `<MaxiEditor ref="editorRef" />`, `editorRef.value.editor` |
| Svelte 5 | `<MaxiEditor bind:editor />` |
| Any | `onReady(editor)` / Vue `@ready` |

Then `editor.focus()`, `editor.executeCommand('heading2')`, `editor.getText()`, `editor.getStats()`…

## Common props

`placeholder`, `ariaLabel`, `height` (`'auto'` with `minHeight` / `maxHeight`), `theme` (`light` default, `dark`, `auto` for the operating system, `class` for a `dark` class on `<html>`; or pass app state `theme={isDark ? 'dark' : 'light'}`), `accentColor`, `readOnly`, `statusBar`, `toolbar` (`[]` hides it), `bubbleMenu`, `slashCommands`, `markdownShortcuts`, `headingLevels`, `pasteAsPlainText`, `customShortcuts`, `uploadImage`, `onFocus`, `onBlur`, `onSelectionChange`. In React, `id`, `className` and `style` go on the outer element.

## Image uploads

Without `uploadImage`, images are embedded as data URLs.

```jsx
async function uploadImage(file) {
  const data = new FormData();
  data.append('image', file);
  const response = await fetch('/api/images', { method: 'POST', body: data });
  if (!response.ok) throw Object.assign(new Error('Upload failed'), { userMessage: 'The image could not be uploaded.' });
  return (await response.json()).url;
}

<MaxiEditor value={body} onChange={setBody} uploadImage={uploadImage} />
```

## Custom buttons

A button comes from a plugin (an object with a static `init(editor)` that calls `editor.registerCommand()` and `editor.registerToolbarItem()`; see the `maxi-editor` skill). Keep the full preset's buttons:

```jsx
import { presets } from 'maxi-editor';

<MaxiEditor value={body} onChange={setBody}
  toolbar={[...presets.full.toolbar, 'insertTimestamp']} plugins={[TimestampPlugin]} />
```

Slash entries and shortcuts can be added in `onReady`: `editor.registerSlashCommand({ id, label, run })`, `editor.addShortcut('Mod-Shift-t', 'insertTable')`.

## Showing saved content

```jsx
<article className="maxi-root maxi-content" dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
```

Vue `v-html`, Svelte `{@html}`. The stylesheet must be loaded; `data-maxi-theme="dark"` for dark colours.

## TypeScript

Types are included: `MaxiEditorProps` from `maxi-editor/react`, `MaxiEditorVueProps` and `MaxiEditorVueExposed` from `maxi-editor/vue`, `MaxiEditorActionParams` from `maxi-editor/svelte`, and the editor type `import type { MaxiEditor } from 'maxi-editor'`.

## Troubleshooting

- **Unstyled editor:** `maxi-editor/style.css` isn't imported.
- **Toolbar or placeholder change ignored:** those are read at creation; change the component's `key`.
- **Cursor jumps while typing:** you transform the value before passing it back (e.g. trimming or sanitizing in `onChange`); store what `onChange` gives you and sanitize on the server.
- **"Functions cannot be passed to Client Components" in Next.js:** wrap the editor in your own `'use client'` component.
