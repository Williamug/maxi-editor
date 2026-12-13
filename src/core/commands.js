/**
 * Editing commands
 *
 * ProseMirror commands (state, dispatch?) => boolean, plus helpers to query
 * the current state (active marks, current block, alignment). Calling a
 * command without `dispatch` checks whether it can run, which the toolbar
 * uses to enable/disable buttons.
 */

import { toggleMark } from 'prosemirror-commands';
import { liftTarget, findWrapping, canJoin } from 'prosemirror-transform';
import { wrapInList, liftListItem, sinkListItem, splitListItem } from 'prosemirror-schema-list';
import { TextSelection } from 'prosemirror-state';
import { ALIGNMENTS, MAX_INDENT, safeColor, safeFontFamily } from './schema.js';
import { isSafeURL } from './Sanitizer.js';

// --------------------------------------------------------------------------
// State queries
// --------------------------------------------------------------------------

/**
 * Whether a mark is active at the selection
 * @param {EditorState} state
 * @param {MarkType} type
 * @returns {boolean}
 */
export function isMarkActive(state, type) {
  const { from, $from, to, empty } = state.selection;
  if (empty) return !!type.isInSet(state.storedMarks || $from.marks());
  return state.doc.rangeHasMark(from, to, type);
}

/**
 * Returns the attributes of the first mark of `type` at the selection
 * @param {EditorState} state
 * @param {MarkType} type
 * @returns {Object|null}
 */
export function getMarkAttrs(state, type) {
  const { from, to, empty, $from } = state.selection;
  if (empty) {
    const mark = type.isInSet(state.storedMarks || $from.marks());
    return mark ? mark.attrs : null;
  }
  let attrs = null;
  state.doc.nodesBetween(from, to, (node) => {
    if (attrs) return false;
    const mark = type.isInSet(node.marks);
    if (mark) attrs = mark.attrs;
    return true;
  });
  return attrs;
}

/**
 * Finds the nearest ancestor node of one of the given types
 * @param {ResolvedPos} $pos
 * @param {NodeType|NodeType[]} types
 * @returns {{node: Node, pos: number, depth: number}|null}
 */
export function findParent($pos, types) {
  const list = Array.isArray(types) ? types : [types];
  for (let depth = $pos.depth; depth > 0; depth--) {
    const node = $pos.node(depth);
    if (list.includes(node.type)) {
      return { node, pos: $pos.before(depth), depth };
    }
  }
  return null;
}

/**
 * Identifies the current block for the "Text style" dropdown
 * @param {EditorState} state
 * @returns {string} 'p' | 'h1'...'h6' | 'blockquote' | 'pre'
 */
export function currentBlockType(state) {
  const { $from } = state.selection;
  const { schema } = state;
  const parent = $from.parent;
  if (parent.type === schema.nodes.code_block) return 'pre';
  if (parent.type === schema.nodes.heading) return `h${parent.attrs.level}`;
  if (findParent($from, schema.nodes.blockquote)) return 'blockquote';
  return 'p';
}

/**
 * Text alignment of the block at the selection start
 * @param {EditorState} state
 * @returns {string}
 */
export function currentAlign(state) {
  return state.selection.$from.parent.attrs.align || 'left';
}

/**
 * Whether the selection is inside a list of the given type
 * @param {EditorState} state
 * @param {NodeType} listType
 * @returns {boolean}
 */
const LIST_NAMES = ['bullet_list', 'ordered_list', 'task_list'];
const ITEM_NAMES = ['list_item', 'task_item'];

/** The innermost list item (bullet/numbered or task) around a position */
export function findListItem($pos) {
  const { nodes } = $pos.doc.type.schema;
  return findParent($pos, ITEM_NAMES.map(n => nodes[n]));
}

const itemTypeFor = (listType) => listType.schema.nodes[listType.name === 'task_list' ? 'task_item' : 'list_item'];

/** Enter in a list item: splits it (a new task starts unchecked) */
export function splitAnyListItem(state, dispatch) {
  const item = findListItem(state.selection.$from);
  if (!item) return false;
  const attrs = item.node.type.name === 'task_item' ? { checked: false } : null;
  return splitListItem(item.node.type, attrs)(state, dispatch);
}

/** Nests the current list item (Tab) */
export function sinkAnyListItem(state, dispatch) {
  const item = findListItem(state.selection.$from);
  return !!item && sinkListItem(item.node.type)(state, dispatch);
}

/** Un-nests the current list item (Shift-Tab) */
export function liftAnyListItem(state, dispatch) {
  const item = findListItem(state.selection.$from);
  return !!item && liftListItem(item.node.type)(state, dispatch);
}

/** Checks or unchecks the task item at `pos` (or around the selection) */
export function toggleTask(pos) {
  return (state, dispatch) => {
    let target;
    if (typeof pos === 'number') {
      const node = state.doc.nodeAt(pos);
      target = node && node.type.name === 'task_item' ? { node, pos } : null;
    } else {
      target = findParent(state.selection.$from, state.schema.nodes.task_item);
    }
    if (!target) return false;
    if (dispatch) dispatch(state.tr.setNodeMarkup(target.pos, null, { ...target.node.attrs, checked: !target.node.attrs.checked }));
    return true;
  };
}

export function isInList(state, listType) {
  const { $from } = state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type === listType) return true;
    if (LIST_NAMES.includes(node.type.name)) return false;
  }
  return false;
}

// --------------------------------------------------------------------------
// Block commands
// --------------------------------------------------------------------------

/**
 * Applies a block type: 'p', 'h1'..'h6', 'blockquote', 'pre'
 * (also accepts the v2 formatBlock values 'P', 'H1'...)
 * @param {string} value
 */
export function setBlock(value) {
  const tag = String(value || 'p').toLowerCase().replace(/[<>]/g, '');
  return (state, dispatch) => {
    const { nodes } = state.schema;
    const { $from } = state.selection;
    const inQuote = !!findParent($from, nodes.blockquote);
    const { align = null, indent = 0 } = $from.parent.attrs;
    const tr = state.tr;

    // Leaves the quote (if any) so the result is a plain block
    const liftOutOfQuote = () => {
      const range = tr.selection.$from.blockRange(tr.selection.$to);
      const target = range && liftTarget(range);
      if (target === null || target === undefined) return false;
      tr.lift(range, target);
      return true;
    };
    const retype = (type, attrs) => {
      const { from, to } = tr.selection;
      tr.setBlockType(from, to, type, attrs);
    };

    if (tag === 'blockquote') {
      if (inQuote) {
        if (!liftOutOfQuote()) return false;
      } else {
        // A quote holds paragraphs, so headings and code become text first
        if ($from.parent.type !== nodes.paragraph) retype(nodes.paragraph, { align, indent });
        const range = tr.selection.$from.blockRange(tr.selection.$to);
        const wrapping = range && findWrapping(range, nodes.blockquote);
        if (!wrapping) return false;
        tr.wrap(range, wrapping);
      }
    } else {
      if (inQuote) liftOutOfQuote();
      const heading = tag.match(/^h([1-6])$/);
      if (tag === 'pre') retype(nodes.code_block, null);
      else if (heading) retype(nodes.heading, { level: Number(heading[1]), align, indent });
      else retype(nodes.paragraph, { align, indent });
      if (!tr.docChanged) {
        // Already that block type: still "applicable" for menus
        return true;
      }
    }

    if (dispatch) dispatch(tr.scrollIntoView());
    return true;
  };
}

/**
 * Updates an attribute on every textblock in the selection that supports it
 * @param {Function} update - (attrs) => newAttrs | null
 */
function updateTextblocks(update) {
  return (state, dispatch) => {
    const { from, to } = state.selection;
    const tr = state.tr;
    let changed = false;
    state.doc.nodesBetween(from, to, (node, pos) => {
      if (!node.isTextblock || node.type.spec.attrs === undefined || !('align' in node.attrs)) return true;
      const next = update(node.attrs);
      if (next) {
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...next });
        changed = true;
      }
      return false;
    });
    if (!changed) return false;
    if (dispatch) dispatch(tr.scrollIntoView());
    return true;
  };
}

/** @param {'left'|'center'|'right'|'justify'} align */
export function setAlign(align) {
  if (!ALIGNMENTS.includes(align)) return () => false;
  return updateTextblocks(() => ({ align: align === 'left' ? null : align }));
}

/** Indents list items (nest) or blocks (margin) */
export function indent(state, dispatch) {
  if (findListItem(state.selection.$from)) return sinkAnyListItem(state, dispatch);
  return updateTextblocks(attrs => attrs.indent < MAX_INDENT ? { indent: attrs.indent + 1 } : null)(state, dispatch);
}

/** Outdents list items (un-nest) or blocks (margin) */
export function outdent(state, dispatch) {
  if (findListItem(state.selection.$from)) return liftAnyListItem(state, dispatch);
  return updateTextblocks(attrs => attrs.indent > 0 ? { indent: attrs.indent - 1 } : null)(state, dispatch);
}

/**
 * Toggles a list: wraps, unwraps, or switches between bullet/numbered
 * @param {NodeType} listType
 */
export function toggleList(listType) {
  return (state, dispatch) => {
    const { nodes } = state.schema;
    if (isInList(state, listType)) return liftListItem(itemTypeFor(listType))(state, dispatch);

    // Inside another kind of list: convert that list in place
    const lists = LIST_NAMES.map(n => nodes[n]);
    const found = findParent(state.selection.$from, lists);
    if (found) {
      if (!dispatch) return true;
      const { from, to } = state.selection;
      const tr = state.tr;
      const newItem = itemTypeFor(listType);
      if (found.node.type.name !== 'task_list' && listType.name !== 'task_list') {
        tr.setNodeMarkup(found.pos, listType);
      } else {
        // Item types differ: rebuild the list (sizes are unchanged, so positions stay valid)
        const items = [];
        found.node.forEach(child => items.push(newItem.create(newItem.name === 'task_item' ? { checked: false } : null, child.content)));
        tr.replaceWith(found.pos, found.pos + found.node.nodeSize, listType.create(null, items));
        tr.setSelection(TextSelection.create(tr.doc, from, to));
      }
      dispatch(joinAdjacentLists(tr, listType));
      return true;
    }
    return wrapInList(listType)(state, dispatch && ((tr) => dispatch(joinAdjacentLists(tr, listType))));
  };
}

/**
 * Merges the list around the selection with same-type lists directly
 * before or after it, so neighbouring items form one list.
 */
function joinAdjacentLists(tr, listType) {
  const found = findParent(tr.selection.$from, listType);
  if (!found) return tr;
  const after = found.pos + found.node.nodeSize;
  const $after = tr.doc.resolve(after);
  if ($after.nodeAfter && $after.nodeAfter.type === listType && canJoin(tr.doc, after)) tr.join(after);
  const $before = tr.doc.resolve(found.pos);
  if ($before.nodeBefore && $before.nodeBefore.type === listType && canJoin(tr.doc, found.pos)) tr.join(found.pos);
  return tr;
}

export function insertHorizontalRule(state, dispatch) {
  const { horizontal_rule: hr, paragraph } = state.schema.nodes;
  if (dispatch) {
    const tr = state.tr.replaceSelectionWith(hr.create());
    // Continue in the block after the divider, adding an empty line if needed
    if (!tr.selection.$from.parent.isTextblock || tr.selection.from !== tr.selection.to) {
      const after = tr.selection.to;
      const next = tr.doc.nodeAt(after);
      if (!next || !next.isTextblock) tr.insert(after, paragraph.create());
      tr.setSelection(TextSelection.create(tr.doc, after + 1));
    }
    dispatch(tr.scrollIntoView());
  }
  return true;
}

// --------------------------------------------------------------------------
// Mark commands
// --------------------------------------------------------------------------

/**
 * Applies a mark with attributes to the selection, replacing any existing one.
 * A falsy attribute value removes the mark.
 */
function setMarkWithAttrs(type, attrs) {
  return (state, dispatch) => {
    const { from, to, empty } = state.selection;
    if (dispatch) {
      let tr = state.tr;
      if (empty) {
        tr = attrs ? tr.addStoredMark(type.create(attrs)) : tr.removeStoredMark(type);
      } else {
        tr = tr.removeMark(from, to, type);
        if (attrs) tr = tr.addMark(from, to, type.create(attrs));
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/** @param {string|null} color - CSS colour, or null to remove */
export function setTextColor(color) {
  return (state, dispatch) => {
    const value = color ? safeColor(color) : null;
    if (color && !value) return false;
    return setMarkWithAttrs(state.schema.marks.textColor, value ? { color: value } : null)(state, dispatch);
  };
}

/** @param {string|null} color - CSS colour, or null to remove */
export function setHighlight(color) {
  return (state, dispatch) => {
    const value = color ? safeColor(color) : null;
    if (color && !value) return false;
    return setMarkWithAttrs(state.schema.marks.highlight, value ? { color: value } : null)(state, dispatch);
  };
}

/** @param {string|null} family - font-family, or null/'' for the default font */
export function setFontFamily(family) {
  return (state, dispatch) => {
    const value = family ? safeFontFamily(family) : null;
    if (family && !value) return false;
    return setMarkWithAttrs(state.schema.marks.fontFamily, value ? { family: value } : null)(state, dispatch);
  };
}

/** Removes all inline formatting (except links) from the selection */
export function clearFormatting(state, dispatch) {
  const { from, to, empty } = state.selection;
  if (empty) return false;
  if (dispatch) {
    let tr = state.tr;
    Object.values(state.schema.marks).forEach(type => {
      if (type.name !== 'link') tr = tr.removeMark(from, to, type);
    });
    dispatch(tr);
  }
  return true;
}

/** Expands an empty selection inside a link to the whole link */
export function linkRange(state) {
  const { from, to, empty, $from } = state.selection;
  const type = state.schema.marks.link;
  if (!empty) return { from, to };
  const mark = type.isInSet($from.marks());
  if (!mark) return null;
  let start = $from.index();
  let end = start;
  const parent = $from.parent;
  while (start > 0 && mark.isInSet(parent.child(start - 1).marks)) start--;
  while (end < parent.childCount && mark.isInSet(parent.child(end).marks)) end++;
  let startPos = $from.start();
  for (let i = 0; i < start; i++) startPos += parent.child(i).nodeSize;
  let endPos = startPos;
  for (let i = start; i < end; i++) endPos += parent.child(i).nodeSize;
  return { from: startPos, to: endPos };
}

/**
 * Adds or updates a link on the selection (or the link at the cursor).
 * With an empty selection and no link, inserts `text` (or the URL) as a link.
 * @param {{href: string, title?: string, target?: string, text?: string}} attrs
 */
export function setLink({ href, title = null, target = null, text = null }) {
  return (state, dispatch) => {
    if (!href || !isSafeURL(href)) return false;
    const type = state.schema.marks.link;
    const mark = type.create({ href, title: title || null, target: target === '_blank' ? '_blank' : null });
    const range = linkRange(state);
    if (dispatch) {
      let tr = state.tr;
      if (range) {
        if (text && text !== state.doc.textBetween(range.from, range.to)) {
          tr = tr.insertText(text, range.from, range.to);
          tr = tr.addMark(range.from, range.from + text.length, mark);
        } else {
          tr = tr.removeMark(range.from, range.to, type).addMark(range.from, range.to, mark);
        }
      } else {
        const label = text || href;
        const { from } = state.selection;
        tr = tr.insertText(label, from).addMark(from, from + label.length, mark);
      }
      dispatch(tr.scrollIntoView());
    }
    return true;
  };
}

/** Removes the link at the cursor or across the selection */
export function removeLink(state, dispatch) {
  const range = linkRange(state);
  if (!range || !state.doc.rangeHasMark(range.from, range.to, state.schema.marks.link)) return false;
  if (dispatch) dispatch(state.tr.removeMark(range.from, range.to, state.schema.marks.link));
  return true;
}

/**
 * Inserts an image at the selection
 * @param {{src: string, alt?: string, title?: string, width?: number}} attrs
 */
export function insertImage(attrs) {
  return (state, dispatch) => {
    if (!attrs || !isSafeURL(attrs.src, { allowDataImage: true })) return false;
    const width = parseInt(attrs.width, 10);
    const node = state.schema.nodes.image.create({
      src: attrs.src,
      alt: attrs.alt || '',
      title: attrs.title || null,
      width: width > 0 ? width : null
    });
    if (dispatch) dispatch(state.tr.replaceSelectionWith(node).scrollIntoView());
    return true;
  };
}

export { toggleMark };
