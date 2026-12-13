# React, Vue and Svelte

MaxiEditor comes with components for React, Vue and Svelte, in the same npm package:

```bash
npm install maxi-editor
```

| Framework | Import | Binding |
| --- | --- | --- |
| React 18 and 19 | `import { MaxiEditor } from 'maxi-editor/react'` | `value` + `onChange` |
| Vue 3 | `import { MaxiEditor } from 'maxi-editor/vue'` | `v-model` |
| Svelte 5 | `import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte'` | `bind:value` |
| Svelte 3, 4 and 5 | `import { maxiEditor } from 'maxi-editor/svelte'` | `use:maxiEditor={{ value, onChange }}` |

React, Vue and Svelte are optional peer dependencies: installing `maxi-editor` doesn't install any of them. Each component is a few dozen lines over the same editor, so they behave the same and need no extra build step. They work with server-side rendering (Next.js, Nuxt, SvelteKit): the editor is created in the browser.

Then import the stylesheet once, for example in your app's entry file or root layout:

```js
import 'maxi-editor/style.css';
```

- [React](#react)
- [Vue](#vue)
- [Svelte](#svelte)
- [Options](#options)
- [What every component does](#what-every-component-does)
- [Next.js, Nuxt and SvelteKit](#nextjs-nuxt-and-sveltekit)
- [Forms](#forms)
- [Image uploads](#image-uploads)
- [TypeScript](#typescript)

## React

```jsx
import { useState } from 'react';
import { MaxiEditor } from 'maxi-editor/react';
import 'maxi-editor/style.css';

export function PostForm() {
  const [body, setBody] = useState('<p>Hello</p>');

  return (
    <MaxiEditor
      value={body}
      onChange={setBody}
      placeholder="Write your post…"
      ariaLabel="Post body"
    />
  );
}
```

| Prop | Description |
| --- | --- |
| `value` | The HTML. Changing it from outside updates the editor. |
| `onChange(html, editor)` | Called after every change. Not called when `value` is set from outside. |
| `defaultValue` | The starting HTML, if you don't pass `value` (an uncontrolled editor). |
| `name` | Adds a hidden `<input>` with this name that always holds the HTML, for ordinary form posts and server actions. |
| `onFocus(editor)`, `onBlur(editor)`, `onReady(editor)` | Focus, blur, and the editor having been created. |
| `ref` | The [MaxiEditor instance](API.md#methods), or `null` until it's created. |
| `id`, `className`, `style` | Set on the outer element. |
| Any other prop | An [editor option](#options). |

To use the editor's methods, take a ref:

```jsx
const editor = useRef(null);

<MaxiEditor ref={editor} value={body} onChange={setBody} />
<button onClick={() => editor.current.executeCommand('heading2')}>Heading</button>
```

## Vue

```vue
<script setup>
import { ref } from 'vue';
import { MaxiEditor } from 'maxi-editor/vue';
import 'maxi-editor/style.css';

const body = ref('<p>Hello</p>');
</script>

<template>
  <MaxiEditor v-model="body" placeholder="Write your post…" aria-label="Post body" />
</template>
```

| Prop or event | Description |
| --- | --- |
| `v-model` | The HTML, both ways. |
| `name` | Adds a hidden `<input>` with this name that always holds the HTML, for ordinary form posts. |
| `options` | Editor options as one object, for anything not listed below. Separate props win. |
| `@change(html, editor)`, `@focus(editor)`, `@blur(editor)`, `@ready(editor)` | Events. |
| `class`, `style`, `id` | Set on the outer element. |
| Editor options | Every [editor option](#options) is a prop: `toolbar`, `preset`, `placeholder`, `theme`, `read-only`, `height`, `upload-image`… |

Boolean options can be written as bare attributes: `<MaxiEditor read-only status-bar />`. To use the editor's methods, a template ref exposes `editor`:

```vue
<script setup>
const editorRef = ref(null);
const addHeading = () => editorRef.value.editor.executeCommand('heading2');
</script>

<template>
  <MaxiEditor ref="editorRef" v-model="body" />
</template>
```

To register it globally: `app.component('MaxiEditor', MaxiEditor)`.

## Svelte

**Svelte 5**, with a component:

```svelte
<script>
  import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte';
  import 'maxi-editor/style.css';

  let body = $state('<p>Hello</p>');
</script>

<MaxiEditor bind:value={body} placeholder="Write your post…" ariaLabel="Post body" />
```

`bind:editor` gives the MaxiEditor instance. `name` adds a hidden input for form posts. `onChange`, `onFocus`, `onBlur` and `onReady` are callbacks, and every other prop is an [editor option](#options). `class`, `id` and `style` go on the outer element.

**Svelte 3, 4 or 5**, with an action, which needs nothing compiled from the package:

```svelte
<script>
  import { maxiEditor } from 'maxi-editor/svelte';
  import 'maxi-editor/style.css';

  let body = '<p>Hello</p>';
</script>

<div use:maxiEditor={{ value: body, onChange: (html) => (body = html), placeholder: 'Write…' }}></div>
```

The action takes the same options and callbacks. Leave the element empty: the editor goes inside it.

## Options

Every component accepts every [editor option](API.md#options), like `toolbar`, `placeholder`, `theme`, `height`, `statusBar`, `uploadImage` and `onSelectionChange`, plus `preset`.

As with `data-maxi-editor`, a component starts from the **`full` preset** (headings, formatting, colours, alignment, lists, links, images, tables), and **the plugins your toolbar needs are added for you**:

```jsx
<MaxiEditor preset="minimal" />
<MaxiEditor toolbar={['bold', 'italic', 'insertLink', 'insertTable']} />  {/* link and table plugins added */}
<MaxiEditor toolbar={['bold', 'myItem']} plugins={[MyPlugin]} />        {/* your own plugins */}
```

**Changing options later:** `theme`, `readOnly`, `accentColor`, `height` and `width` update the editor in place. The others (`toolbar`, `plugins`, `preset`…) are read when the editor is created. To change one of those, give the component a new `key`, which recreates it:

```jsx
<MaxiEditor key={toolbarName} toolbar={toolbars[toolbarName]} value={body} onChange={setBody} />
```

## What every component does

- **The cursor stays put while you type.** The value coming back from `onChange` or `v-model` is recognised and doesn't reset the content. Only a value that really changed from outside does.
- **Setting the value doesn't report a change back**, so there are no loops.
- **Unrelated re-renders don't touch the editor.**
- **Unmounting destroys the editor** (its menus and listeners too). React's StrictMode, which mounts twice in development, leaves one editor.
- **The framework never renders inside the editor.** The editor has its own element in the component's outer `<div>`.
- **Empty is `''`.** An empty editor reports `''`, not `<p></p>`, so `required` checks work.

## Next.js, Nuxt and SvelteKit

The components render on the server as an empty `<div>` (plus the hidden input when you use `name`), and the editor is created in the browser. You don't need dynamic imports or client-only wrappers.

**Next.js (App Router).** `maxi-editor/react` is marked `'use client'`, so you can use it straight in a server component. With `name`, it works with a server action and no client code of your own:

```tsx
// app/posts/new/page.tsx (a server component)
import { MaxiEditor } from 'maxi-editor/react';
import 'maxi-editor/style.css';

async function createPost(form: FormData) {
  'use server';
  const body = String(form.get('body') ?? ''); // sanitize before storing!
  // ...
}

export default function NewPost() {
  return (
    <form action={createPost}>
      <MaxiEditor name="body" ariaLabel="Body" />
      <button>Publish</button>
    </form>
  );
}
```

Functions such as `onChange` can't be passed from a server component. For state, use the editor inside your own `'use client'` component.

**Nuxt.** Import it in a component, or register it in a plugin (`nuxtApp.vueApp.component('MaxiEditor', MaxiEditor)`), and add `'maxi-editor/style.css'` to `css` in `nuxt.config.ts`.

**SvelteKit.** Use the component or the action in any page. With `name`, the editor works with form actions.

## Forms

Give the component a `name`, and the form sends the HTML like any other field. This works for ordinary form posts, Next.js server actions and SvelteKit form actions:

```jsx
<form method="post" action="/posts">
  <MaxiEditor name="body" defaultValue={post.body} />
  <button>Save</button>
</form>
```

With a form library (React Hook Form, Formik, VeeValidate, Superforms), bind the value like any custom input:

```jsx
// React Hook Form
<Controller
  name="body"
  control={control}
  rules={{ required: true }}
  render={({ field }) => (
    <MaxiEditor value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
  )}
/>
```

**Always sanitize the HTML on your server.** See [Accepting HTML on the server](FORMS.md#accepting-html-on-the-server).

## Image uploads

By default, images are embedded in the HTML as data URLs. To upload them to your server instead, pass `uploadImage`, a function that takes the file and resolves to its URL:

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

`error.userMessage` is shown to the user. See [Uploading images](FORMS.md#uploading-images) for what your endpoint should check.

## TypeScript

Types are included for all four imports:

```tsx
import { MaxiEditor, type MaxiEditorProps } from 'maxi-editor/react';
import type { MaxiEditor as Editor } from 'maxi-editor';

const editor = useRef<Editor | null>(null);
```

`maxi-editor/vue` exports `MaxiEditorVueProps` and `MaxiEditorVueExposed`, `maxi-editor/svelte` exports `MaxiEditorActionParams`, and the Svelte 5 component is typed for `bind:value` and `bind:editor`.
