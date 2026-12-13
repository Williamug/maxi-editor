import { createElement, createRef, StrictMode, useState, act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createApp, h, nextTick, ref } from 'vue';
import { renderToString as vueRenderToString } from 'vue/server-renderer';

import { EditorBinding, resolveOptions } from '../integrations/binding.js';
import { MaxiEditor as ReactEditor } from '../integrations/react.js';
import { MaxiEditor as VueEditor } from '../integrations/vue.js';
import { maxiEditor } from '../integrations/svelte.js';
import { presets } from '../auto.js';
import { TablePlugin, InsertLinkPlugin } from '../plugins/index.js';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/** Types into the editor the way a user would (a transaction, so 'change' fires) */
function type(editor, text) {
  editor.focus();
  const { state } = editor.view;
  editor.view.dispatch(state.tr.insertText(text, state.doc.content.size - 1));
}

function host() {
  const el = document.createElement('div');
  document.body.appendChild(el);
  return el;
}

afterEach(() => { document.body.innerHTML = ''; });

describe('resolveOptions', () => {
  test('starts from the full preset and adds the plugins the toolbar needs', () => {
    const config = resolveOptions({});
    expect(config.toolbar).toEqual(presets.full.toolbar);
    expect(config.plugins).toEqual(expect.arrayContaining([TablePlugin, InsertLinkPlugin]));
  });

  test('a preset, own options over it, and undefined meaning "not given"', () => {
    const config = resolveOptions({ preset: 'minimal', toolbar: ['bold', 'table'], placeholder: undefined, height: '120px' });
    expect(config.toolbar).toEqual(['bold', 'table']);
    expect(config.plugins).toEqual([TablePlugin]);
    expect(config.height).toBe('120px');
    expect('placeholder' in config).toBe(false);
  });

  test('an unknown preset falls back to full', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(resolveOptions({ preset: 'nope' }).toolbar).toEqual(presets.full.toolbar);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('EditorBinding', () => {
  test('creates the editor in its own element and reports changes', () => {
    const el = host();
    const change = jest.fn();
    const binding = new EditorBinding(el, { preset: 'minimal' }, '<p>Hi</p>', { change });
    expect(el.children).toHaveLength(1);
    expect(binding.editor.getContent()).toBe('<p>Hi</p>');
    type(binding.editor, '!');
    expect(change).toHaveBeenLastCalledWith('<p>Hi!</p>', binding.editor);
  });

  test('setValue ignores its own echo and repeated values, so typing is never reset', () => {
    const binding = new EditorBinding(host(), {}, '<p>A</p>');
    const setContent = jest.spyOn(binding.editor, 'setContent');
    type(binding.editor, 'b');
    binding.setValue('<p>Ab</p>'); // the echo of what was typed
    binding.setValue('<p>Ab</p>');
    expect(setContent).not.toHaveBeenCalled();

    binding.setValue('<p>From outside</p>');
    expect(binding.editor.getContent()).toBe('<p>From outside</p>');
    expect(setContent).toHaveBeenCalledWith('<p>From outside</p>', { emitChange: false });
  });

  test('setting a value does not report a change back', () => {
    const change = jest.fn();
    const binding = new EditorBinding(host(), {}, '', { change });
    binding.setValue('<p>X</p>');
    expect(change).not.toHaveBeenCalled();
  });

  test('live options update the editor; destroy removes it', () => {
    const el = host();
    const binding = new EditorBinding(el, { theme: 'light' }, '');
    binding.update({ theme: 'dark', readOnly: true, accentColor: '#ff0000' });
    expect(binding.editor.container.dataset.maxiTheme).toBe('dark');
    expect(binding.editor.isReadOnly()).toBe(true);
    expect(binding.editor.container.style.getPropertyValue('--maxi-accent')).toBe('#ff0000');
    binding.update({ theme: 'dark', readOnly: false });
    expect(binding.editor.isReadOnly()).toBe(false);

    const destroyed = jest.fn();
    binding.editor.on('destroy', destroyed);
    binding.destroy();
    binding.destroy();
    expect(destroyed).toHaveBeenCalledTimes(1);
    expect(el.children).toHaveLength(0);
  });
});

describe('React', () => {
  async function render(element) {
    const el = host();
    const root = createRoot(el);
    await act(async () => root.render(element));
    return { el, root };
  }

  test('two-way binding with state', async () => {
    let editor;
    let setBody;
    function App() {
      const [body, set] = useState('<p>Hello</p>');
      setBody = set;
      return createElement('div', null,
        createElement(ReactEditor, { value: body, onChange: set, onReady: e => { editor = e; }, preset: 'minimal' }),
        createElement('output', null, body));
    }
    const { el } = await render(createElement(App));
    expect(editor.getContent()).toBe('<p>Hello</p>');

    await act(async () => type(editor, '!'));
    expect(el.querySelector('output').textContent).toBe('<p>Hello!</p>');

    await act(async () => setBody('<p>Reset</p>'));
    expect(editor.getContent()).toBe('<p>Reset</p>');
  });

  test('ref, className, a hidden input for forms, and live props', async () => {
    const editorRef = createRef();
    function App({ theme }) {
      return createElement(ReactEditor, { ref: editorRef, defaultValue: '<p>Body</p>', name: 'body', className: 'my-editor', theme });
    }
    const { el, root } = await render(createElement(App, { theme: 'light' }));
    const input = el.querySelector('input[type=hidden][name=body]');
    expect(input.value).toBe('<p>Body</p>');
    expect(el.querySelector('.my-editor .maxi-root')).not.toBeNull();

    await act(async () => type(editorRef.current, '!'));
    expect(input.value).toBe('<p>Body!</p>');

    await act(async () => root.render(createElement(App, { theme: 'dark' })));
    expect(editorRef.current.container.dataset.maxiTheme).toBe('dark');

    const editor = editorRef.current;
    const destroyed = jest.fn();
    editor.on('destroy', destroyed);
    await act(async () => root.unmount());
    expect(destroyed).toHaveBeenCalled();
    expect(editorRef.current).toBeNull();
  });

  test('StrictMode mounts twice but leaves one editor', async () => {
    const { el } = await render(createElement(StrictMode, null, createElement(ReactEditor, { value: '<p>A</p>' })));
    expect(el.querySelectorAll('.maxi-root')).toHaveLength(1);
    expect(el.querySelector('.maxi-content').innerHTML).toContain('A');
  });

  test('callbacks are the latest ones without recreating the editor', async () => {
    const first = jest.fn();
    const second = jest.fn();
    let editor;
    const { root } = await render(createElement(ReactEditor, { onChange: first, onReady: e => { editor = e; } }));
    await act(async () => root.render(createElement(ReactEditor, { onChange: second, onReady: () => { throw new Error('recreated'); } })));
    await act(async () => type(editor, 'x'));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('<p>x</p>', editor);
  });

  test('renders on the server without touching the DOM', () => {
    const html = renderToString(createElement(ReactEditor, { value: '<p>A</p>', name: 'body', className: 'c' }));
    expect(html).toBe('<div class="c"><input type="hidden" name="body" value="&lt;p&gt;A&lt;/p&gt;"/></div>');
  });
});

describe('Vue', () => {
  async function mount(component) {
    const el = host();
    const app = createApp(component);
    app.mount(el);
    await nextTick();
    return { el, app };
  }

  test('v-model, events, expose and attributes', async () => {
    const body = ref('<p>Hello</p>');
    const comp = ref(null);
    const events = [];
    const { el, app } = await mount({
      render: () => h(VueEditor, {
        ref: comp,
        modelValue: body.value,
        'onUpdate:modelValue': v => { body.value = v; },
        onReady: () => events.push('ready'),
        onFocus: () => events.push('focus'),
        class: 'my-editor',
        preset: 'minimal',
        readOnly: false
      })
    });
    const editor = comp.value.editor;
    expect(editor.getContent()).toBe('<p>Hello</p>');
    expect(el.querySelector('.my-editor .maxi-root')).not.toBeNull();
    expect(events).toContain('ready');

    type(editor, '!');
    expect(body.value).toBe('<p>Hello!</p>');

    body.value = '<p>Reset</p>';
    await nextTick();
    expect(editor.getContent()).toBe('<p>Reset</p>');

    const destroyed = jest.fn();
    editor.on('destroy', destroyed);
    app.unmount();
    expect(destroyed).toHaveBeenCalled();
  });

  test('boolean props: absent is "not given", present is true; live props update', async () => {
    const theme = ref('light');
    const comp = ref(null);
    await mount({ render: () => h(VueEditor, { ref: comp, theme: theme.value, readOnly: '' }) });
    const editor = comp.value.editor;
    expect(editor.isReadOnly()).toBe(true);
    // statusBar wasn't given, so the preset's value (off) applies, not false-by-cast
    expect(editor.config.statusBar).toBe(false);
    theme.value = 'dark';
    await nextTick();
    expect(editor.container.dataset.maxiTheme).toBe('dark');
  });

  test('the options prop and a hidden input for forms', async () => {
    const comp = ref(null);
    const { el } = await mount({ render: () => h(VueEditor, { ref: comp, name: 'body', modelValue: '<p>A</p>', options: { placeholder: 'Write' } }) });
    expect(comp.value.editor.config.placeholder).toBe('Write');
    expect(el.querySelector('input[type=hidden][name=body]').value).toBe('<p>A</p>');
  });

  test('renders on the server', async () => {
    const html = await vueRenderToString(createApp({ render: () => h(VueEditor, { modelValue: '<p>A</p>', name: 'body' }) }));
    expect(html).toBe('<div><input type="hidden" name="body" value="&lt;p&gt;A&lt;/p&gt;"></div>');
  });
});

describe('Svelte action', () => {
  test('value, onChange, update and destroy', () => {
    const el = host();
    let value = '<p>Hi</p>';
    let editor;
    const action = maxiEditor(el, { value, onChange: html => { value = html; }, onReady: e => { editor = e; }, preset: 'minimal' });
    expect(editor.getContent()).toBe('<p>Hi</p>');

    type(editor, '!');
    expect(value).toBe('<p>Hi!</p>');

    const later = jest.fn();
    action.update({ value: '<p>Set</p>', onChange: later, theme: 'dark' });
    expect(editor.getContent()).toBe('<p>Set</p>');
    expect(editor.container.dataset.maxiTheme).toBe('dark');
    type(editor, 'x');
    expect(later).toHaveBeenCalledWith('<p>Setx</p>', editor);

    action.destroy();
    expect(el.children).toHaveLength(0);
  });
});
