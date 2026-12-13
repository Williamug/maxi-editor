/**
 * Helpers shared by the built-in plugins
 */

import { ColorPicker } from '../ui/ColorPicker.js';

/**
 * Screen rectangle of the current selection
 * @param {MaxiEditor} editor
 * @returns {{left:number, right:number, top:number, bottom:number, width:number, height:number}}
 */
export function selectionRect(editor) {
  try {
    const { from, to } = editor.state.selection;
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    const left = Math.min(start.left, end.left);
    const right = Math.max(start.right, end.right);
    const top = Math.min(start.top, end.top);
    const bottom = Math.max(start.bottom, end.bottom);
    return { left, right, top, bottom, width: right - left, height: bottom - top };
  } catch (e) {
    return editor.view.dom.getBoundingClientRect();
  }
}

/**
 * Where to anchor a popover for a toolbar item: its button when visible,
 * the "More" button when it has overflowed, otherwise the selection.
 * @param {MaxiEditor} editor
 * @param {string} itemName
 * @returns {HTMLElement|Object}
 */
export function anchorFor(editor, itemName) {
  const toolbar = editor.toolbar;
  const button = toolbar && toolbar.getButton(itemName);
  if (button && button.isConnected && !button.hidden) return button;
  if (button && button.hidden && toolbar.moreButton && !toolbar.moreButton.hidden) return toolbar.moreButton;
  return selectionRect(editor);
}

/**
 * One colour picker per editor, shared by the colour plugins.
 * @param {MaxiEditor} editor
 * @returns {ColorPicker}
 */
export function getColorPicker(editor) {
  if (!editor._colorPicker) {
    editor._colorPicker = new ColorPicker(editor, {
      onSelect: (mode, color) => {
        editor.executeCommand(mode === 'highlight' ? 'setHighlight' : 'setTextColor', color);
      }
    });
    editor.on('destroy', () => {
      editor._colorPicker.destroy();
      editor._colorPicker = null;
    });
  }
  return editor._colorPicker;
}
