/**
 * Background Color Plugin
 * Kept for v2 compatibility: applies a background colour to text, which is
 * the same as a highlight. Toolbar item and command: 'backgroundColor'.
 */

import { isMarkActive } from '../core/commands.js';
import { getColorPicker, anchorFor } from './shared.js';

export class BackgroundColorPlugin {
  static init(editor) {
    const picker = getColorPicker(editor);
    picker.addMode('highlight');

    editor.registerCommand('backgroundColor', (value) => {
      if (value !== null && value !== undefined) return editor.executeCommand('setHighlight', value);
      picker.toggle(anchorFor(editor, 'backgroundColor'), 'highlight');
      return true;
    });

    editor.registerToolbarItem('backgroundColor', {
      label: 'Background colour',
      icon: 'paintBucket',
      group: 'color',
      opensPopover: true,
      run: (ed, button) => picker.toggle(button, 'highlight'),
      isActive: (ed) => isMarkActive(ed.state, ed.schema.marks.highlight)
    });
  }
}

export default BackgroundColorPlugin;
