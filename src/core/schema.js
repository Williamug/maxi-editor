/**
 * Document schema
 *
 * Defines every node and mark the editor can contain. Anything not described
 * here is dropped when HTML is parsed, so the schema is also a second layer of
 * sanitization after DOMPurify.
 *
 * Parsing rules accept the markup MaxiEditor v1/v2 produced (<b>, <font>,
 * inline text-align / margin-left / color styles), so existing saved content
 * loads without loss.
 */

import { Schema } from 'prosemirror-model';
import { addListNodes } from 'prosemirror-schema-list';
import { tableNodes } from 'prosemirror-tables';
import { isSafeURL } from './Sanitizer.js';

const ALIGNMENTS = ['left', 'center', 'right', 'justify'];
const INDENT_STEP_PX = 32;
const MAX_INDENT = 8;

/**
 * Accepts only plain CSS colour values, so a parsed value can never smuggle
 * extra declarations (e.g. "red; background: url(...)") into a style attribute.
 * @param {string} value
 * @returns {string|null}
 */
export function safeColor(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (/^#[0-9a-f]{3,8}$/i.test(v)) return v;
  if (/^(rgb|hsl)a?\(\s*[\d.%\s,/+-]+\)$/i.test(v)) return v;
  if (/^[a-z]{3,20}$/i.test(v) && !/^(inherit|initial|unset|revert|transparent|currentcolor)$/i.test(v)) return v.toLowerCase();
  return null;
}

/**
 * Accepts only font-family lists made of names, spaces, commas, quotes and hyphens.
 * @param {string} value
 * @returns {string|null}
 */
export function safeFontFamily(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return /^[\w\s,'"-]{1,100}$/.test(v) ? v : null;
}

function parseAlign(dom) {
  const align = (dom.style && dom.style.textAlign) || dom.getAttribute('align');
  return ALIGNMENTS.includes(align) ? align : null;
}

function parseIndent(dom) {
  const data = parseInt(dom.getAttribute('data-indent'), 10);
  if (data > 0) return Math.min(data, MAX_INDENT);
  const margin = parseInt(dom.style && dom.style.marginLeft, 10);
  return margin > 0 ? Math.min(Math.round(margin / INDENT_STEP_PX), MAX_INDENT) : 0;
}

function blockAttrsToDOM(attrs) {
  const style = [];
  if (attrs.align && attrs.align !== 'left') style.push(`text-align: ${attrs.align}`);
  if (attrs.indent) style.push(`margin-left: ${attrs.indent * INDENT_STEP_PX}px`);
  const out = {};
  if (style.length) out.style = style.join('; ');
  if (attrs.indent) out['data-indent'] = String(attrs.indent);
  return out;
}

const blockAttrs = {
  align: { default: null },
  indent: { default: 0 }
};

const nodes = {
  doc: { content: 'block+' },

  paragraph: {
    content: 'inline*',
    group: 'block',
    attrs: blockAttrs,
    parseDOM: [
      { tag: 'p', getAttrs: (dom) => ({ align: parseAlign(dom), indent: parseIndent(dom) }) },
      // Legacy content often used <div> for lines; treat text-only divs as paragraphs
      {
        tag: 'div',
        priority: 40,
        getAttrs: (dom) => {
          const hasBlockChild = Array.from(dom.children).some(el =>
            /^(P|DIV|H[1-6]|UL|OL|LI|TABLE|BLOCKQUOTE|PRE|FIGURE|HR)$/.test(el.nodeName));
          return hasBlockChild ? false : { align: parseAlign(dom), indent: parseIndent(dom) };
        }
      }
    ],
    toDOM: (node) => ['p', blockAttrsToDOM(node.attrs), 0]
  },

  heading: {
    content: 'inline*',
    group: 'block',
    defining: true,
    attrs: { level: { default: 1 }, ...blockAttrs },
    parseDOM: [1, 2, 3, 4, 5, 6].map(level => ({
      tag: `h${level}`,
      getAttrs: (dom) => ({ level, align: parseAlign(dom), indent: parseIndent(dom) })
    })),
    toDOM: (node) => [`h${node.attrs.level}`, blockAttrsToDOM(node.attrs), 0]
  },

  blockquote: {
    content: 'block+',
    group: 'block',
    defining: true,
    parseDOM: [{ tag: 'blockquote' }],
    toDOM: () => ['blockquote', 0]
  },

  code_block: {
    content: 'text*',
    marks: '',
    group: 'block',
    code: true,
    defining: true,
    parseDOM: [{ tag: 'pre', preserveWhitespace: 'full' }],
    toDOM: () => ['pre', ['code', 0]]
  },

  horizontal_rule: {
    group: 'block',
    parseDOM: [{ tag: 'hr' }],
    toDOM: () => ['hr']
  },

  text: { group: 'inline' },

  hard_break: {
    inline: true,
    group: 'inline',
    selectable: false,
    parseDOM: [{ tag: 'br' }],
    toDOM: () => ['br']
  },

  image: {
    inline: true,
    group: 'inline',
    draggable: true,
    attrs: {
      src: {},
      alt: { default: '' },
      title: { default: null },
      width: { default: null }
    },
    parseDOM: [{
      tag: 'img[src]',
      getAttrs: (dom) => {
        const src = dom.getAttribute('src');
        if (!isSafeURL(src, { allowDataImage: true })) return false;
        const width = parseInt(dom.getAttribute('width'), 10);
        return {
          src,
          alt: dom.getAttribute('alt') || '',
          title: dom.getAttribute('title'),
          width: width > 0 ? width : null
        };
      }
    }],
    toDOM: (node) => {
      const { src, alt, title, width } = node.attrs;
      const attrs = { src, alt };
      if (title) attrs.title = title;
      if (width) attrs.width = String(width);
      return ['img', attrs];
    }
  }
};

const marks = {
  link: {
    attrs: {
      href: {},
      title: { default: null },
      target: { default: null }
    },
    inclusive: false,
    parseDOM: [{
      tag: 'a[href]',
      getAttrs: (dom) => {
        const href = dom.getAttribute('href');
        if (!isSafeURL(href)) return false;
        return {
          href,
          title: dom.getAttribute('title'),
          target: dom.getAttribute('target') === '_blank' ? '_blank' : null
        };
      }
    }],
    toDOM: (mark) => {
      const { href, title, target } = mark.attrs;
      const attrs = { href };
      if (title) attrs.title = title;
      if (target) {
        attrs.target = target;
        attrs.rel = 'noopener noreferrer';
      }
      return ['a', attrs, 0];
    }
  },

  bold: {
    parseDOM: [
      { tag: 'strong' },
      // Google Docs wraps everything in <b style="font-weight:normal">
      { tag: 'b', getAttrs: (dom) => dom.style.fontWeight !== 'normal' && null },
      { style: 'font-weight', getAttrs: (value) => /^(bold(er)?|[6-9]\d{2})$/.test(value) && null }
    ],
    toDOM: () => ['strong', 0]
  },

  italic: {
    parseDOM: [
      { tag: 'em' },
      { tag: 'i' },
      { style: 'font-style=italic' }
    ],
    toDOM: () => ['em', 0]
  },

  underline: {
    parseDOM: [
      { tag: 'u' },
      { style: 'text-decoration', getAttrs: (value) => value.includes('underline') && null },
      { style: 'text-decoration-line', getAttrs: (value) => value.includes('underline') && null }
    ],
    toDOM: () => ['u', 0]
  },

  strike: {
    parseDOM: [
      { tag: 's' },
      { tag: 'del' },
      { tag: 'strike' },
      { style: 'text-decoration', getAttrs: (value) => value.includes('line-through') && null },
      { style: 'text-decoration-line', getAttrs: (value) => value.includes('line-through') && null }
    ],
    toDOM: () => ['s', 0]
  },

  code: {
    excludes: '_',
    parseDOM: [{ tag: 'code' }],
    toDOM: () => ['code', 0]
  },

  textColor: {
    attrs: { color: {} },
    parseDOM: [
      {
        style: 'color',
        getAttrs: (value) => {
          const color = safeColor(value);
          return color ? { color } : false;
        }
      },
      {
        tag: 'font[color]',
        getAttrs: (dom) => {
          const color = safeColor(dom.getAttribute('color'));
          return color ? { color } : false;
        }
      }
    ],
    toDOM: (mark) => ['span', { style: `color: ${mark.attrs.color}` }, 0]
  },

  highlight: {
    attrs: { color: { default: '#fef08a' } },
    parseDOM: [
      {
        tag: 'mark',
        getAttrs: (dom) => ({ color: safeColor(dom.style.backgroundColor) || '#fef08a' })
      },
      {
        style: 'background-color',
        getAttrs: (value) => {
          const color = safeColor(value);
          return color ? { color } : false;
        }
      }
    ],
    toDOM: (mark) => ['mark', { style: `background-color: ${mark.attrs.color}` }, 0]
  },

  fontFamily: {
    attrs: { family: {} },
    parseDOM: [
      {
        style: 'font-family',
        getAttrs: (value) => {
          const family = safeFontFamily(value);
          return family ? { family } : false;
        }
      },
      {
        tag: 'font[face]',
        getAttrs: (dom) => {
          const family = safeFontFamily(dom.getAttribute('face'));
          return family ? { family } : false;
        }
      }
    ],
    toDOM: (mark) => ['span', { style: `font-family: ${mark.attrs.family}` }, 0]
  }
};

const baseSchema = new Schema({ nodes, marks });

const withLists = addListNodes(baseSchema.spec.nodes, 'paragraph block*', 'block');

// Checklists: <ul data-type="taskList"><li data-checked="true"><p>…</p></li></ul>
const withTasks = withLists.append({
  task_list: {
    content: 'task_item+',
    group: 'block',
    parseDOM: [{ tag: 'ul[data-type="taskList"]', priority: 60 }],
    toDOM: () => ['ul', { 'data-type': 'taskList' }, 0]
  },
  task_item: {
    content: 'paragraph block*',
    defining: true,
    attrs: { checked: { default: false } },
    parseDOM: [{
      tag: 'li',
      context: 'task_list/',
      priority: 60,
      getAttrs: (dom) => ({ checked: dom.getAttribute('data-checked') === 'true' })
    }],
    toDOM: (node) => ['li', { 'data-checked': String(!!node.attrs.checked) }, 0]
  }
});

const withTables = withTasks.append(tableNodes({
  tableGroup: 'block',
  cellContent: 'block+',
  cellAttributes: {
    background: {
      default: null,
      getFromDOM: (dom) => safeColor(dom.style.backgroundColor),
      setDOMAttr: (value, attrs) => {
        if (value) attrs.style = `${attrs.style || ''}background-color: ${value};`;
      }
    }
  }
}));

/** The MaxiEditor document schema */
export const schema = new Schema({
  nodes: withTables,
  marks: baseSchema.spec.marks
});

export { ALIGNMENTS, INDENT_STEP_PX, MAX_INDENT };
