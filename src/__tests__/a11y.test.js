/**
 * Accessibility behaviour that does not need a real browser:
 * toolbar tab stop, screen-reader announcements and slash menu ARIA wiring.
 * Visual checks (contrast, axe) run in e2e/a11y.spec.js.
 */

import { TextSelection } from 'prosemirror-state';
import { MaxiEditor } from '../core/MaxiEditor.js';

function type(editor, text) {
  const { view } = editor;
  for (const ch of text) {
    const { from, to } = view.state.selection;
    const handled = view.someProp('handleTextInput', f => f(view, from, to, ch));
    if (!handled) view.dispatch(view.state.tr.insertText(ch, from, to));
  }
}

describe('accessibility', () => {
  let host;
  let editor;

  beforeEach(() => {
    jest.useFakeTimers();
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    if (editor) editor.destroy();
    editor = null;
    host.remove();
    jest.useRealTimers();
  });

  const create = (options = {}) => {
    editor = MaxiEditor.set(host, { toolbar: ['undo', 'redo', '|', 'bold', 'italic'], ...options });
    return editor;
  };

  describe('toolbar tab stop', () => {
    const tabStops = () => [...editor.toolbar.element.querySelectorAll('.maxi-btn')].filter(b => b.tabIndex === 0);

    it('is never on a disabled button, so Tab can always reach the toolbar', () => {
      create();
      expect(editor.toolbar.getButton('undo').disabled).toBe(true);
      expect(tabStops()).toHaveLength(1);
      expect(tabStops()[0].disabled).toBe(false);
      expect(tabStops()[0].dataset.command).toBe('bold');
    });

    it('moves off a button that becomes disabled', () => {
      create({ content: '<p>Hi</p>' });
      editor.executeCommand('selectAll');
      editor.executeCommand('bold');
      editor.toolbar.update();
      const undo = editor.toolbar.getButton('undo');
      editor.toolbar.element.querySelectorAll('.maxi-btn').forEach(b => { b.tabIndex = -1; });
      undo.tabIndex = 0;
      editor.history.undo();
      editor.toolbar.update();
      expect(undo.disabled).toBe(true);
      expect(tabStops()).toHaveLength(1);
      expect(tabStops()[0]).not.toBe(undo);
    });

    it('arrow keys skip disabled buttons', () => {
      create();
      const bold = editor.toolbar.getButton('bold');
      bold.focus();
      bold.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement.dataset.command).toBe('italic');
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement.dataset.command).toBe('bold');
    });
  });

  describe('announcements', () => {
    it('has a polite live region inside the editor', () => {
      create();
      const region = editor.container.querySelector('.maxi-sr-only');
      expect(region.getAttribute('aria-live')).toBe('polite');
      expect(region.getAttribute('role')).toBe('status');
    });

    it('announce() fills the live region, repeating messages included', () => {
      create();
      editor.announce('Saved');
      jest.runAllTimers();
      expect(editor.liveRegion.textContent).toBe('Saved');
      editor.announce('Saved');
      expect(editor.liveRegion.textContent).toBe('');
      jest.runAllTimers();
      expect(editor.liveRegion.textContent).toBe('Saved');
    });

    it('reports the new state after a formatting shortcut', () => {
      create({ content: '<p>Hello</p>' });
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 6)));
      const event = new KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true });
      editor.view.someProp('handleKeyDown', f => f(editor.view, event));
      jest.runAllTimers();
      expect(editor.getContent()).toBe('<p><strong>Hello</strong></p>');
      expect(editor.liveRegion.textContent).toBe('Bold on');
    });

    it('destroy() removes the live region', () => {
      create();
      editor.destroy();
      expect(host.querySelector('.maxi-sr-only')).toBeNull();
      expect(() => editor.announce('late')).not.toThrow();
      editor = null;
    });
  });

  describe('slash menu', () => {
    it('points the editor at the highlighted entry and cleans up on close', () => {
      create({ content: '<p></p>' });
      editor.focus();
      type(editor, '/');
      const dom = editor.view.dom;
      const menu = editor.slashMenu.menu;
      expect(dom.getAttribute('aria-controls')).toBe(menu.id);
      expect(dom.getAttribute('aria-activedescendant')).toBe(`${menu.id}-0`);
      expect(document.getElementById(`${menu.id}-0`)).not.toBeNull();

      menu.handleKey(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(dom.getAttribute('aria-activedescendant')).toBe(`${menu.id}-1`);
      jest.runAllTimers();
      expect(editor.liveRegion.textContent).toMatch(/^Heading 1, 2 of \d+$/);

      editor.slashMenu.close();
      expect(dom.hasAttribute('aria-controls')).toBe(false);
      expect(dom.hasAttribute('aria-activedescendant')).toBe(false);
    });
  });
});
