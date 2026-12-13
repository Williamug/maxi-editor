/**
 * Remove Link Plugin
 * Toolbar item and command: 'removeLink'. Removes the link at the cursor or
 * across the selection.
 */

import { isMarkActive } from '../core/commands.js';

export class RemoveLinkPlugin {
  static init(editor) {
    editor.registerCommand('removeLink', () => editor.executeCommand('unsetLink'));

    editor.registerToolbarItem('removeLink', {
      label: 'Remove link',
      icon: 'unlink',
      group: 'link',
      command: 'removeLink',
      isEnabled: (ed) => isMarkActive(ed.state, ed.schema.marks.link)
    });
  }
}

export default RemoveLinkPlugin;
