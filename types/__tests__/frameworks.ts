import { createElement, createRef } from 'react';
import { h, ref } from 'vue';
import type { MaxiEditor as Editor } from 'maxi-editor';
import { MaxiEditor as ReactEditor, type MaxiEditorProps } from 'maxi-editor/react';
import { MaxiEditor as VueEditor } from 'maxi-editor/vue';
import { maxiEditor } from 'maxi-editor/svelte';
import SvelteEditor from 'maxi-editor/svelte/MaxiEditor.svelte';
import { TablePlugin } from 'maxi-editor/plugins';

// React
const editorRef = createRef<Editor | null>();
const props: MaxiEditorProps = {
  value: '<p>Hi</p>',
  onChange: (html, editor) => { html.toUpperCase(); editor.getContent(); },
  toolbar: ['bold', 'table'],
  plugins: [TablePlugin],
  preset: 'minimal',
  theme: 'dark',
  name: 'body',
  className: 'x',
  style: { minHeight: 200 }
};
createElement(ReactEditor, { ...props, ref: editorRef });
// @ts-expect-error onChange gets the HTML, not an editor first
const wrong: MaxiEditorProps = { onChange: (editor: Editor) => editor.focus() };
void wrong;
// @ts-expect-error toolbar is a list
const badToolbar: MaxiEditorProps = { toolbar: 'bold' };
void badToolbar;

// Vue
const body = ref('');
h(VueEditor, { modelValue: body.value, 'onUpdate:modelValue': (v: string) => { body.value = v; }, readOnly: true, preset: 'full' });

// Svelte action
const action = maxiEditor(document.createElement('div'), { value: '', onChange: html => html.length, placeholder: 'x' });
action.update({ value: '<p>a</p>', theme: 'auto' });
action.destroy();
action.update({ theme: 'class' });
// @ts-expect-error theme must be light, dark, auto or class
maxiEditor(document.createElement('div'), { theme: 'blue' });

// Svelte component type
const component: typeof SvelteEditor = SvelteEditor;
void component;
