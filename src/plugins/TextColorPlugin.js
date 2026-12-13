/**
 * Text Color Plugin
 * Toolbar item: 'textColor'. Command: 'textColor' (opens the picker) or
 * 'textColor' with a value, e.g. executeCommand('textColor', '#dc2626').
 */

import { getMarkAttrs } from '../core/commands.js';
import { getColorPicker, anchorFor } from './shared.js';

export class TextColorPlugin {
  static init(editor) {
    const picker = getColorPicker(editor);
    picker.addMode('text');

    editor.registerCommand('textColor', (value) => {
      if (value !== null && value !== undefined) return editor.executeCommand('setTextColor', value);
      picker.toggle(anchorFor(editor, 'textColor'), 'text');
      return true;
    });

    editor.registerToolbarItem('textColor', {
      label: 'Text colour',
      icon: 'textColor',
      group: 'color',
      opensPopover: true,
      className: 'maxi-color-btn',
      run: (ed, button) => picker.toggle(button, 'text'),
      render(button, ed) {
        const attrs = getMarkAttrs(ed.state, ed.schema.marks.textColor);
        let bar = button.querySelector('.maxi-color-bar');
        if (!bar) {
          bar = document.createElement('span');
          bar.className = 'maxi-color-bar';
          button.appendChild(bar);
        }
        bar.style.background = attrs ? attrs.color : 'currentColor';
      }
    });
  }
}

export default TextColorPlugin;
