/**
 * Markdown-style shortcuts
 *
 * Typing a Markdown prefix at the start of a line turns it into the
 * matching block; wrapping text in Markdown markers formats it. Backspace
 * straight after a conversion undoes it.
 *
 *   # … ######   heading (levels limited by `headingLevels`)
 *   >            quote
 *   - * +        bulleted list
 *   1.           numbered list
 *   [ ] [x]      task list
 *   ```          code block
 *   --- ***      divider
 *   **b** __b__  bold        *i* _i_  italic
 *   `c`          code        ~~s~~    strikethrough
 *
 * Typography: -- becomes an em dash and ... an ellipsis.
 */

import {
  inputRules, InputRule, wrappingInputRule, textblockTypeInputRule, emDash, ellipsis
} from 'prosemirror-inputrules';
import { TextSelection } from 'prosemirror-state';
import { findWrapping } from 'prosemirror-transform';

/**
 * Applies a mark to the text between Markdown markers, e.g. **text**.
 * The regexp must end with the closing marker and capture the text in group 1.
 */
export function markInputRule(regexp, markType) {
  return new InputRule(regexp, (state, match, start, end) => {
    const full = match[0];
    const text = match[1];
    if (!text || /^\s|\s$/.test(text)) return null;
    // The match may begin with one boundary character (space or bracket) that stays
    const lead = /^[\s(]/.test(full) ? 1 : 0;
    const markerLength = (full.length - lead - text.length) / 2;
    const markupStart = start + lead;
    const textStart = markupStart + markerLength;
    const textEnd = textStart + text.length;
    if (!state.doc.resolve(textStart).parent.type.allowsMarkType(markType)) return null;
    // `end` is where the final marker character would go: it was typed, not inserted
    const tr = state.tr.delete(textEnd, end).delete(markupStart, textStart);
    tr.addMark(markupStart, textEnd - markerLength, markType.create());
    tr.removeStoredMark(markType);
    return tr;
  }, { inCodeMark: false });
}

/** "[ ] " or "[x] " at the start of a line starts a (checked) task list */
function taskListRule(listType, itemType) {
  return new InputRule(/^\s*\[([ xX]?)\]\s$/, (state, match, start, end) => {
    const tr = state.tr.delete(start, end);
    const $start = tr.doc.resolve(start);
    const range = $start.blockRange();
    const wrapping = range && findWrapping(range, listType);
    if (!wrapping) return null;
    const checked = /x/i.test(match[1]);
    tr.wrap(range, wrapping.map(w => (w.type === itemType ? { type: itemType, attrs: { checked } } : w)));
    return tr;
  });
}

/** Replaces a paragraph containing only "---" with a divider ("—-" too: "--" may already be an em dash) */
function dividerRule(hrType, paragraphType) {
  return new InputRule(/^(?:---|—-|\*\*\*|___)$/, (state, match, start, end) => {
    const $start = state.doc.resolve(start);
    if ($start.parent.type !== paragraphType || $start.depth < 1) return null;
    const blockStart = $start.before();
    const blockEnd = $start.after();
    const tr = state.tr.replaceWith(blockStart, blockEnd, [hrType.create(), paragraphType.create()]);
    tr.setSelection(TextSelection.create(tr.doc, blockStart + 2));
    return tr;
  });
}

/**
 * @param {Schema} schema
 * @param {{headingLevels?: number[], markdown?: boolean, typography?: boolean, extraRules?: InputRule[]}} options
 * @returns {Plugin}
 */
export function buildInputRules(schema, { headingLevels = [1, 2, 3, 4, 5, 6], markdown = true, typography = true, extraRules = [] } = {}) {
  const { nodes, marks } = schema;
  const rules = [];
  if (markdown) addMarkdownRules(rules, nodes, marks, headingLevels);
  if (typography) rules.push(emDash, ellipsis);
  return inputRules({ rules: [...rules, ...extraRules] });
}

function addMarkdownRules(rules, nodes, marks, headingLevels) {
  const maxLevel = Math.max(0, ...headingLevels);
  if (maxLevel > 0) {
    const heading = textblockTypeInputRule(new RegExp(`^(#{1,${maxLevel}})\\s$`), nodes.heading, (match) => ({ level: match[1].length }));
    // Only levels allowed by `headingLevels` (otherwise "## " would become the default level)
    rules.push(new InputRule(heading.match, (state, match, start, end) =>
      (headingLevels.includes(match[1].length) ? heading.handler(state, match, start, end) : null)));
  }
  rules.push(wrappingInputRule(/^\s*>\s$/, nodes.blockquote));
  rules.push(wrappingInputRule(/^\s*([-+*])\s$/, nodes.bullet_list));
  rules.push(wrappingInputRule(
    /^(\d+)\.\s$/,
    nodes.ordered_list,
    (match) => ({ order: Number(match[1]) }),
    (match, node) => node.childCount + node.attrs.order === Number(match[1])
  ));
  rules.push(taskListRule(nodes.task_list, nodes.task_item));
  rules.push(textblockTypeInputRule(/^```$/, nodes.code_block));
  rules.push(dividerRule(nodes.horizontal_rule, nodes.paragraph));

  // Inline marks. A leading boundary (start of text, space or bracket) avoids
  // matching inside words like snake_case_names.
  rules.push(markInputRule(/(?:^|[\s(])\*\*([^*]+)\*\*$/, marks.bold));
  rules.push(markInputRule(/(?:^|[\s(])__([^_]+)__$/, marks.bold));
  rules.push(markInputRule(/(?:^|[\s(])\*([^*]+)\*$/, marks.italic));
  rules.push(markInputRule(/(?:^|[\s(])_([^_]+)_$/, marks.italic));
  rules.push(markInputRule(/(?:^|[\s(])~~([^~]+)~~$/, marks.strike));
  rules.push(markInputRule(/(?:^|[\s(])`([^`]+)`$/, marks.code));
}
