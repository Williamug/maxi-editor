/**
 * Highlight Plugin
 * Toolbar item: 'highlight'. Command: 'highlight' (opens the picker) or
 * 'highlight' with a value, e.g. executeCommand('highlight', '#fef08a').
 */

import { isMarkActive } from '../core/commands.js';
import { getColorPicker, anchorFor } from './shared.js';

export class HighlightPlugin {
  static init(editor) {
    const picker = getColorPicker(editor);
    picker.addMode('highlight');

    editor.registerCommand('highlight', (value) => {
      if (value !== null && value !== undefined) return editor.executeCommand('setHighlight', value);
      picker.toggle(anchorFor(editor, 'highlight'), 'highlight');
      return true;
    });

    editor.registerToolbarItem('highlight', {
      label: 'Highlight',
      icon: 'highlight',
      group: 'color',
      opensPopover: true,
      run: (ed, button) => picker.toggle(button, 'highlight'),
      isActive: (ed) => isMarkActive(ed.state, ed.schema.marks.highlight)
    });
  }
}

export default HighlightPlugin;
