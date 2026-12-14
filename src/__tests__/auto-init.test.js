/**
 * Textarea syncing (forms, wire:model, x-model) and creating editors from
 * data-maxi-editor markup. Livewire itself is exercised in the Laravel
 * package's browser tests.
 */

import { MaxiEditor } from '../core/MaxiEditor.js';
import {
  autoInit, startAutoInit, stopAutoInit, configFromElement, initElement, presets
} from '../auto.js';
import { TablePlugin, ImageUploadPlugin, InsertLinkPlugin } from '../plugins/index.js';

function type(editor, text) {
  const { view } = editor;
  for (const ch of text) {
    const { from, to } = view.state.selection;
    view.dispatch(view.state.tr.insertText(ch, from, to));
  }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

afterEach(() => {
  stopAutoInit();
  document.querySelectorAll(SELECTOR_ALL).forEach(el => el.maxiEditor && el.maxiEditor.destroy());
  document.body.innerHTML = '';
});
const SELECTOR_ALL = '[data-maxi-editor], textarea';

describe('textarea syncing', () => {
  let form;
  let textarea;
  let editor;

  beforeEach(() => {
    document.body.innerHTML = '<form><textarea name="body"><p>Hello</p></textarea></form>';
    form = document.querySelector('form');
    textarea = form.querySelector('textarea');
    editor = MaxiEditor.set(textarea, { toolbar: ['bold'] });
  });

  afterEach(() => editor.destroy());

  test('typing updates the textarea and fires input', () => {
    const inputs = [];
    textarea.addEventListener('input', () => inputs.push(textarea.value));
    editor.focus();
    type(editor, '!');
    expect(textarea.value).toBe(editor.getContent());
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toBe(editor.getContent());
  });

  test('input bubbles, so listeners on the form hear it', () => {
    const heard = jest.fn();
    form.addEventListener('input', heard);
    type(editor, 'x');
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('leaving the editor fires change (only after an edit) and blur', () => {
    const events = [];
    textarea.addEventListener('change', () => events.push('change'));
    textarea.addEventListener('blur', () => events.push('blur'));

    editor.view.dom.dispatchEvent(new FocusEvent('blur'));
    expect(events).toEqual(['blur']);

    type(editor, 'x');
    editor.view.dom.dispatchEvent(new FocusEvent('blur'));
    expect(events).toEqual(['blur', 'change', 'blur']);

    editor.view.dom.dispatchEvent(new FocusEvent('blur'));
    expect(events).toEqual(['blur', 'change', 'blur', 'blur']);
  });

  test('setting textarea.value updates the editor without firing events back', () => {
    const inputs = jest.fn();
    const changes = jest.fn();
    textarea.addEventListener('input', inputs);
    editor.on('change', changes);

    textarea.value = '<p>From <strong>the server</strong></p>';
    expect(editor.getContent()).toBe('<p>From <strong>the server</strong></p>');
    expect(textarea.value).toBe('<p>From <strong>the server</strong></p>');
    expect(inputs).not.toHaveBeenCalled();
    expect(changes).not.toHaveBeenCalled();

    textarea.value = '';
    expect(editor.isEmpty()).toBe(true);
  });

  test('textarea.value is sanitized on the way into the editor', () => {
    textarea.value = '<p onclick="alert(1)">Hi</p><script>alert(1)</script>';
    expect(editor.getContent()).toBe('<p>Hi</p>');
  });

  test('setContent from code still fires input', () => {
    const inputs = jest.fn();
    textarea.addEventListener('input', inputs);
    editor.setContent('<p>New</p>');
    expect(inputs).toHaveBeenCalledTimes(1);
    editor.setContent('<p>Quiet</p>', { emitChange: false });
    expect(inputs).toHaveBeenCalledTimes(1);
    expect(textarea.value).toBe('<p>Quiet</p>');
  });

  test('resetting the form restores the editor', async () => {
    type(editor, ' world');
    expect(editor.getContent()).not.toBe('<p>Hello</p>');
    form.reset();
    await flush();
    expect(editor.getContent()).toBe('<p>Hello</p>');
  });

  test('FormData sees the current content', () => {
    type(editor, '!');
    expect(new FormData(form).get('body')).toBe(editor.getContent());
  });

  test('a required, empty editor shows the validation message instead of blocking silently', () => {
    textarea.required = true;
    editor.setContent('');
    const notify = jest.spyOn(editor, 'notify');
    const focus = jest.spyOn(editor, 'focus');
    expect(form.checkValidity()).toBe(false);
    expect(editor.container.classList.contains('is-invalid')).toBe(true);
    expect(editor.view.dom.getAttribute('aria-invalid')).toBe('true');
    expect(focus).toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(textarea.validationMessage, 'error');

    type(editor, 'Now filled');
    expect(editor.container.classList.contains('is-invalid')).toBe(false);
    expect(editor.view.dom.hasAttribute('aria-invalid')).toBe(false);
    expect(notify).toHaveBeenCalledTimes(1);
  });

  test('another invalid field earlier in the form keeps the focus', () => {
    const input = document.createElement('input');
    input.required = true;
    form.prepend(input);
    textarea.required = true;
    editor.setContent('');
    const focus = jest.spyOn(editor, 'focus');
    form.checkValidity();
    expect(editor.container.classList.contains('is-invalid')).toBe(true);
    expect(focus).not.toHaveBeenCalled();
  });

  test('destroy gives the textarea its normal value property back', () => {
    type(editor, '!');
    const html = editor.getContent();
    editor.destroy();
    expect(Object.getOwnPropertyDescriptor(textarea, 'value')).toBeUndefined();
    expect(textarea.value).toBe(html);
    expect(textarea.hidden).toBe(false);
    textarea.value = 'plain';
    expect(textarea.value).toBe('plain');
  });
});

describe('configFromElement', () => {
  const element = (html) => {
    document.body.innerHTML = html;
    return document.body.firstElementChild.matches('[data-maxi-editor]')
      ? document.body.firstElementChild
      : document.querySelector('[data-maxi-editor]');
  };

  test('an empty attribute uses the full preset with its plugins', () => {
    const config = configFromElement(element('<textarea data-maxi-editor></textarea>'));
    expect(config.toolbar).toEqual(presets.full.toolbar);
    expect(config.plugins).toEqual(expect.arrayContaining([TablePlugin, ImageUploadPlugin, InsertLinkPlugin]));
  });

  test('a preset name', () => {
    const config = configFromElement(element('<textarea data-maxi-editor="minimal"></textarea>'));
    expect(config.toolbar).toEqual(presets.minimal.toolbar);
    expect(config.plugins).toEqual([InsertLinkPlugin]);
  });

  test('JSON, optionally on top of a preset', () => {
    let config = configFromElement(element(`<textarea data-maxi-editor='{"toolbar":["bold","insertTable"],"height":"120px"}'></textarea>`));
    expect(config.toolbar).toEqual(['bold', 'insertTable']);
    expect(config.height).toBe('120px');
    expect(config.plugins).toEqual([TablePlugin]);

    config = configFromElement(element(`<textarea data-maxi-editor='{"preset":"minimal","theme":"dark"}'></textarea>`));
    expect(config.toolbar).toEqual(presets.minimal.toolbar);
    expect(config.theme).toBe('dark');
    expect(config.preset).toBeUndefined();
  });

  test('toolbar aliases bring their plugins too', () => {
    const config = configFromElement(element(`<textarea data-maxi-editor='{"toolbar":["link","table","image"]}'></textarea>`));
    expect(config.plugins).toEqual([InsertLinkPlugin, TablePlugin, ImageUploadPlugin]);
  });

  test('bad JSON and unknown presets fall back with a message', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(configFromElement(element(`<textarea data-maxi-editor='{oops'></textarea>`)).toolbar).toBeUndefined();
    expect(configFromElement(element('<textarea data-maxi-editor="fancy"></textarea>')).toolbar).toEqual(presets.full.toolbar);
    expect(error).toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    error.mockRestore();
    warn.mockRestore();
  });

  test('uses the textarea attributes and its label', () => {
    const el = element('<div><label for="b">Post body</label><textarea id="b" data-maxi-editor placeholder="Write…" readonly autofocus></textarea></div>');
    const config = configFromElement(el);
    expect(config.placeholder).toBe('Write…');
    expect(config.readOnly).toBe(true);
    expect(config.autofocus).toBe(true);
    expect(config.ariaLabel).toBe('Post body');
  });

  test('the JSON configuration wins over attributes', () => {
    const config = configFromElement(element(`<textarea placeholder="attr" data-maxi-editor='{"placeholder":"json"}'></textarea>`));
    expect(config.placeholder).toBe('json');
  });

  test('data-maxi-uploads only uploads through Livewire inside a Livewire component', () => {
    expect(configFromElement(element('<textarea data-maxi-editor data-maxi-uploads></textarea>')).uploadImage).toBeUndefined();
    const config = configFromElement(element('<div wire:id="abc"><textarea data-maxi-editor data-maxi-uploads></textarea></div>'));
    expect(typeof config.uploadImage).toBe('function');
  });
});

describe('autoInit', () => {
  test('creates one editor per element and exposes it', () => {
    document.body.innerHTML = '<textarea data-maxi-editor="minimal">A</textarea><div data-maxi-editor="minimal"><p>B</p></div>';
    const events = [];
    document.addEventListener('maxi:init', e => events.push(e.detail.editor), { once: false });
    const created = autoInit();
    expect(created).toHaveLength(2);
    const [textarea, div] = [document.querySelector('textarea'), document.querySelector('div[data-maxi-editor]')];
    expect(textarea.maxiEditor.getContent()).toBe('<p>A</p>');
    expect(div.maxiEditor.getContent()).toBe('<p>B</p>');
    expect(events).toEqual(created);

    // Running again doesn't create a second editor
    expect(autoInit()).toEqual(created);
    expect(document.querySelectorAll('.maxi-root')).toHaveLength(2);
  });

  test('initElement merges overrides', () => {
    document.body.innerHTML = '<textarea data-maxi-editor="minimal"></textarea>';
    const editor = initElement(document.querySelector('textarea'), { toolbar: ['bold', 'insertTable'] });
    expect(editor.toolbar.getButton('insertTable')).toBeTruthy();
  });

  test('a preset added before starting gives markup editors your own plugins and buttons', () => {
    // As documented for Blade (preset="blog") and data-maxi-editor="blog" with a bundler
    class TimestampPlugin {
      static init(editor) {
        editor.registerCommand('insertTimestamp', () => true);
        editor.registerToolbarItem('insertTimestamp', { label: 'Insert date', command: 'insertTimestamp' });
      }
    }
    presets.blog = { toolbar: ['bold', 'insertLink', 'insertTimestamp'], plugins: [TimestampPlugin] };
    try {
      document.body.innerHTML = `<textarea data-maxi-editor="blog"></textarea><textarea data-maxi-editor='{"preset":"blog","height":"400px"}'></textarea>`;
      const [byName, byJson] = autoInit();
      for (const editor of [byName, byJson]) {
        expect(editor.toolbar.getButton('insertTimestamp')).toBeTruthy();
        expect(editor.toolbar.getButton('insertLink')).toBeTruthy(); // its plugin is still added for you
      }
      expect(byJson.config.height).toBe('400px');
    } finally {
      delete presets.blog;
    }
  });

  test('one broken element does not stop the others', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    document.body.innerHTML = `<textarea data-maxi-editor='{"plugins":[1]}'></textarea><textarea data-maxi-editor="minimal"></textarea>`;
    const created = autoInit();
    expect(created.length).toBeGreaterThanOrEqual(1);
    error.mockRestore();
  });

  test('watches for added and removed elements', async () => {
    startAutoInit();
    const wrap = document.createElement('div');
    wrap.innerHTML = '<textarea data-maxi-editor="minimal">Later</textarea>';
    document.body.appendChild(wrap);
    await flush();
    const textarea = wrap.querySelector('textarea');
    expect(textarea.maxiEditor.getContent()).toBe('<p>Later</p>');

    const editor = textarea.maxiEditor;
    const destroyed = jest.fn();
    editor.on('destroy', destroyed);
    wrap.remove();
    await flush();
    await flush();
    expect(destroyed).toHaveBeenCalled();
    expect(textarea.maxiEditor).toBeUndefined();
  });

  test('a page restored from a snapshot gets one working editor per element', () => {
    document.body.innerHTML = '<textarea data-maxi-editor="minimal">T</textarea><div data-maxi-editor="minimal"><p>D <strong>bold</strong></p></div>';
    autoInit();
    // What wire:navigate / Turbo do on Back: put back the HTML as it was
    const snapshot = document.body.innerHTML;
    document.querySelectorAll('textarea, div[data-maxi-editor]').forEach(el => el.maxiEditor.destroy());
    document.body.innerHTML = snapshot;
    expect(document.querySelectorAll('.maxi-root')).toHaveLength(2);

    autoInit();
    expect(document.querySelectorAll('.maxi-root')).toHaveLength(2);
    expect(document.querySelectorAll('.maxi-toolbar')).toHaveLength(2);
    expect(document.querySelector('textarea').maxiEditor.getContent()).toBe('<p>T</p>');
    expect(document.querySelector('div[data-maxi-editor]').maxiEditor.getContent()).toBe('<p>D <strong>bold</strong></p>');
  });

  test('an element that is only moved keeps its editor', async () => {
    startAutoInit();
    document.body.innerHTML = '<section id="a"></section><section id="b"></section>';
    const a = document.getElementById('a');
    a.innerHTML = '<textarea data-maxi-editor="minimal">Moving</textarea>';
    await flush();
    const textarea = a.querySelector('textarea');
    const editor = textarea.maxiEditor;
    const container = editor.container;
    document.getElementById('b').append(textarea, container);
    await flush();
    await flush();
    expect(textarea.maxiEditor).toBe(editor);
    expect(editor._destroyed).toBe(false);
  });
});
