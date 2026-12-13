/**
 * Table Plugin
 *
 * Toolbar item 'insertTable' (alias 'table'): outside a table it opens a size
 * grid; inside a table it opens row/column actions. Tab / Shift-Tab move
 * between cells and columns can be resized by dragging.
 *
 * Commands: insertTable ({rows, cols} or opens the grid), addRowBefore,
 * addRowAfter, addColumnBefore, addColumnAfter, deleteRow, deleteColumn,
 * deleteTable, toggleHeaderRow, mergeCells, splitCell.
 */

import {
  tableEditing, columnResizing, goToNextCell, isInTable,
  addRowBefore, addRowAfter, addColumnBefore, addColumnAfter,
  deleteRow, deleteColumn, deleteTable, toggleHeaderRow, mergeCells, splitCell
} from 'prosemirror-tables';
import { keymap } from 'prosemirror-keymap';
import { TextSelection } from 'prosemirror-state';
import { Popover, Menu } from '../ui/Popover.js';
import { validateNumberInRange } from '../utils/validation.js';
import { anchorFor } from './shared.js';

const GRID_ROWS = 8;
const GRID_COLS = 10;
const MAX_SIZE = 50;

/**
 * Creates a table node with a header row
 * @param {Schema} schema
 * @param {number} rows - Total rows including the header
 * @param {number} cols
 */
export function createTable(schema, rows, cols) {
  const { table, table_row: row, table_cell: cell, table_header: header, paragraph } = schema.nodes;
  const makeRow = (cellType) => row.create(null, Array.from({ length: cols }, () => cellType.createAndFill(null, paragraph.create())));
  const content = [makeRow(header)];
  for (let i = 1; i < rows; i++) content.push(makeRow(cell));
  return table.create(null, content);
}

function insertTable(rows, cols) {
  return (state, dispatch) => {
    if (dispatch) {
      const tableNode = createTable(state.schema, rows, cols);
      const tr = state.tr.replaceSelectionWith(tableNode);
      // Put the cursor in the first header cell of the inserted range
      let searchFrom = 0;
      let searchTo = tr.doc.content.size;
      const lastMap = tr.mapping.maps[tr.mapping.maps.length - 1];
      if (lastMap) lastMap.forEach((oldStart, oldEnd, newStart, newEnd) => { searchFrom = newStart; searchTo = newEnd; });
      let cellPos = null;
      tr.doc.nodesBetween(searchFrom, searchTo, (node, pos) => {
        if (cellPos !== null) return false;
        if (node.type.spec.tableRole === 'cell' || node.type.spec.tableRole === 'header_cell') {
          cellPos = pos + 2; // inside the cell's paragraph
          return false;
        }
        return true;
      });
      if (cellPos !== null) tr.setSelection(TextSelection.create(tr.doc, cellPos));
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

class TableSizePicker {
  constructor(editor) {
    this.editor = editor;
    this.popover = new Popover(editor, { className: 'maxi-grid-picker', label: 'Table size' });
    const cells = [];
    for (let r = 1; r <= GRID_ROWS; r++) {
      for (let c = 1; c <= GRID_COLS; c++) {
        cells.push(`<button type="button" class="maxi-grid-cell" data-r="${r}" data-c="${c}" aria-label="${r} by ${c} table" tabindex="-1"></button>`);
      }
    }
    this.popover.element.innerHTML = `<div class="maxi-grid" style="grid-template-columns: repeat(${GRID_COLS}, 18px)">${cells.join('')}</div><div class="maxi-grid-label" aria-live="polite">Choose a size</div>`;

    const el = this.popover.element;
    el.addEventListener('mouseover', (e) => {
      const cell = e.target.closest('.maxi-grid-cell');
      if (cell) this._highlight(+cell.dataset.r, +cell.dataset.c, false);
    });
    el.addEventListener('focusin', (e) => {
      const cell = e.target.closest('.maxi-grid-cell');
      if (cell) this._highlight(+cell.dataset.r, +cell.dataset.c, false);
    });
    el.addEventListener('click', (e) => {
      const cell = e.target.closest('.maxi-grid-cell');
      if (!cell) return;
      this.popover.hide();
      editor.executeCommand('insertTable', { rows: +cell.dataset.r, cols: +cell.dataset.c });
    });
    el.addEventListener('keydown', (e) => {
      const moves = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] };
      if (!moves[e.key]) return;
      e.preventDefault();
      const r = Math.max(1, Math.min(GRID_ROWS, this.r + moves[e.key][0]));
      const c = Math.max(1, Math.min(GRID_COLS, this.c + moves[e.key][1]));
      this._highlight(r, c, true);
    });
  }

  _highlight(r, c, focus) {
    this.r = r;
    this.c = c;
    this.popover.element.querySelectorAll('.maxi-grid-cell').forEach(cell => {
      cell.classList.toggle('is-on', +cell.dataset.r <= r && +cell.dataset.c <= c);
    });
    this.popover.element.querySelector('.maxi-grid-label').textContent = `${r} × ${c}`;
    if (focus) {
      const cell = this.popover.element.querySelector(`[data-r="${r}"][data-c="${c}"]`);
      if (cell) cell.focus();
    }
  }

  open(anchor) {
    this.popover.show(anchor);
    this._highlight(3, 3, true);
  }

  toggle(anchor) {
    if (this.popover.isOpen) this.popover.hide();
    else this.open(anchor);
  }
}

export class TablePlugin {
  static init(editor) {
    const picker = new TableSizePicker(editor);
    const menu = new Menu(editor, { label: 'Table' });
    editor.on('destroy', () => menu.destroy());

    const commands = {
      addRowBefore, addRowAfter, addColumnBefore, addColumnAfter,
      deleteRow, deleteColumn, deleteTable, toggleHeaderRow, mergeCells, splitCell
    };
    Object.entries(commands).forEach(([name, command]) => {
      editor.registerCommand(name, () => editor.run(command));
    });

    editor.registerCommand('insertTable', (value) => {
      if (value && typeof value === 'object') {
        const rows = validateNumberInRange(value.rows, 1, MAX_SIZE);
        const cols = validateNumberInRange(value.cols, 1, MAX_SIZE);
        if (rows === null || cols === null) return false;
        return editor.run(insertTable(rows, cols));
      }
      openFor(anchorFor(editor, 'insertTable'));
      return true;
    });
    editor.registerCommand('table', (value) => editor.executeCommand('insertTable', value));

    const tableMenu = () => {
      const can = (cmd) => editor.can(cmd);
      return [
        { label: 'Insert row above', icon: 'rowAbove', disabled: !can(addRowBefore), run: () => editor.executeCommand('addRowBefore') },
        { label: 'Insert row below', icon: 'rowBelow', disabled: !can(addRowAfter), run: () => editor.executeCommand('addRowAfter') },
        { label: 'Insert column left', icon: 'colLeft', disabled: !can(addColumnBefore), run: () => editor.executeCommand('addColumnBefore') },
        { label: 'Insert column right', icon: 'colRight', disabled: !can(addColumnAfter), run: () => editor.executeCommand('addColumnAfter') },
        { type: 'separator' },
        { label: 'Toggle header row', icon: 'headerRow', run: () => editor.executeCommand('toggleHeaderRow') },
        { label: 'Merge cells', icon: 'table', disabled: !can(mergeCells), run: () => editor.executeCommand('mergeCells') },
        { label: 'Split cell', icon: 'table', disabled: !can(splitCell), run: () => editor.executeCommand('splitCell') },
        { type: 'separator' },
        { label: 'Delete row', icon: 'minus', disabled: !can(deleteRow), run: () => editor.executeCommand('deleteRow') },
        { label: 'Delete column', icon: 'minus', disabled: !can(deleteColumn), run: () => editor.executeCommand('deleteColumn') },
        { label: 'Delete table', icon: 'trash', className: 'is-danger', run: () => editor.executeCommand('deleteTable') }
      ];
    };

    function openFor(anchor) {
      if (isInTable(editor.state)) {
        if (menu.isOpen) menu.close();
        else menu.open(anchor, tableMenu());
      } else {
        picker.toggle(anchor);
      }
    }

    editor.registerToolbarItem('insertTable', {
      label: 'Table',
      icon: 'table',
      group: 'insert',
      opensPopover: true,
      run: (ed, button) => openFor(button),
      isActive: (ed) => isInTable(ed.state),
      render(button, ed) {
        const label = isInTable(ed.state) ? 'Table options' : 'Insert table';
        button.setAttribute('aria-label', label);
        button.dataset.tip = label;
      }
    });

    editor.registerSlashCommand({
      id: 'table', label: 'Table', hint: '3 × 3 table with a header row', icon: 'table', group: 'Insert',
      keywords: ['grid', 'rows', 'columns'], command: 'insertTable', value: { rows: 3, cols: 3 }
    });

    editor.addProseMirrorPlugin(columnResizing());
    editor.addProseMirrorPlugin(tableEditing());
    editor.addProseMirrorPlugin(keymap({
      Tab: goToNextCell(1),
      'Shift-Tab': goToNextCell(-1)
    }));
  }
}

export default TablePlugin;
