/**
 * Image editing: resize handle and a floating image toolbar
 *
 * Click an image to select it. Drag the corner handle to resize it, or use
 * the toolbar for alt text, preset sizes, original size and removal.
 */

import { Plugin, PluginKey, NodeSelection } from 'prosemirror-state';
import { Popover } from './Popover.js';
import { icon } from './icons.js';
import { escapeHTML } from '../core/Sanitizer.js';

export const imageControlsKey = new PluginKey('maxiImageControls');

const MIN_WIDTH = 32;

class ImageView {
  constructor(node, view, getPos, editor) {
    this.node = node;
    this.view = view;
    this.getPos = getPos;
    this.editor = editor;

    this.dom = document.createElement('span');
    this.dom.className = 'maxi-image';
    this.img = document.createElement('img');
    this.dom.appendChild(this.img);

    this.handle = document.createElement('span');
    this.handle.className = 'maxi-image-handle';
    this.handle.setAttribute('aria-hidden', 'true');
    this.handle.contentEditable = 'false';
    this.dom.appendChild(this.handle);
    this.handle.addEventListener('mousedown', (e) => this._startResize(e));

    this._render();
  }

  _render() {
    const { src, alt, title, width } = this.node.attrs;
    if (this.img.getAttribute('src') !== src) this.img.setAttribute('src', src);
    this.img.alt = alt || '';
    if (title) this.img.title = title; else this.img.removeAttribute('title');
    if (width) this.img.setAttribute('width', String(width)); else this.img.removeAttribute('width');
    this.img.style.width = width ? `${width}px` : '';
  }

  _maxWidth() {
    return Math.max(MIN_WIDTH, this.view.dom.clientWidth - 8);
  }

  _startResize(event) {
    if (!this.view.editable) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = this.img.getBoundingClientRect().width;
    const max = this._maxWidth();
    this.dom.classList.add('is-resizing');
    let width = startWidth;

    const onMove = (e) => {
      width = Math.round(Math.min(max, Math.max(MIN_WIDTH, startWidth + e.clientX - startX)));
      this.img.style.width = `${width}px`;
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      this.dom.classList.remove('is-resizing');
      const pos = this.getPos();
      if (typeof pos !== 'number') return;
      const tr = this.view.state.tr.setNodeMarkup(pos, null, { ...this.node.attrs, width });
      tr.setSelection(NodeSelection.create(tr.doc, pos));
      this.view.dispatch(tr);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }

  update(node) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this._render();
    return true;
  }

  selectNode() { this.dom.classList.add('ProseMirror-selectednode'); }
  deselectNode() { this.dom.classList.remove('ProseMirror-selectednode'); }

  stopEvent(event) {
    return this.handle.contains(event.target);
  }

  ignoreMutation() { return true; }
}

class ImageToolbar {
  constructor(editor) {
    this.editor = editor;
    this.popover = new Popover(editor, { className: 'maxi-image-bar', role: 'toolbar', label: 'Image' });
    this.pos = null;
    this.mode = 'buttons';

    const el = this.popover.element;
    el.addEventListener('click', (e) => {
      const button = e.target.closest('[data-action]');
      if (button) this._action(button.dataset.action, button.dataset.value);
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      this._setAttrs({ alt: el.querySelector('input[name="alt"]').value.trim() });
      this.mode = 'buttons';
      this.editor.focus();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mode === 'alt') {
        e.stopPropagation();
        this.mode = 'buttons';
        this.editor.focus();
        this.update(this.editor.view);
      }
    });

    // Follow the image when the page or the editor scrolls. Runs a frame
    // later so it comes after the popover manager closes popovers on scroll.
    this._frame = null;
    this._onScroll = () => {
      if (this.pos === null || this._frame) return;
      const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
      this._frame = raf(() => { this._frame = null; this._place(); });
    };
  }

  /**
   * Called when the plugin view is created. ProseMirror recreates plugin views
   * whenever the state is replaced (e.g. setContent), so listeners live here,
   * not in the constructor.
   */
  attach() {
    window.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    window.addEventListener('resize', this._onScroll);
  }

  /** The selected image, or null when the selection is something else */
  _selectedImage() {
    const { selection } = this.editor.state;
    return selection instanceof NodeSelection && selection.node.type.name === 'image' ? selection : null;
  }

  /**
   * Places the toolbar at the visible part of the image, or hides it while
   * the image is scrolled out of the editor
   */
  _place() {
    const view = this.editor.view;
    if (!view || !this._selectedImage() || this.editor.isReadOnly()) return;
    if (!view.hasFocus() && !this.popover.element.contains(document.activeElement)) return;
    const dom = view.nodeDOM(this.pos);
    if (!dom || !dom.getBoundingClientRect) return;
    // Measure the <img>: the inline wrapper's box follows the line, not the picture
    const image = (dom.querySelector && dom.querySelector('img') || dom).getBoundingClientRect();
    const area = this.editor.contentWrap.getBoundingClientRect();
    const hasLayout = area.height > 0; // false in environments without layout (jsdom)
    const top = hasLayout ? Math.max(image.top, area.top) : image.top;
    const bottom = hasLayout ? Math.min(image.bottom, area.bottom) : image.bottom;
    if (hasLayout && bottom - top < 8) {
      if (this.popover.isOpen && !this.popover.element.contains(document.activeElement)) this.popover.hide();
      return;
    }
    const rect = { left: image.left, right: image.right, width: image.width, top, bottom, height: bottom - top };
    const toolbar = this.editor.toolbar && this.editor.toolbar.element;
    const options = { placement: 'top', align: 'center', gap: 8, minTop: toolbar && toolbar.isConnected ? toolbar.getBoundingClientRect().bottom + 4 : 8 };
    if (this.popover.isOpen) this.popover.reposition(rect, options);
    else this.popover.show(rect, options);
  }

  detach() {
    window.removeEventListener('scroll', this._onScroll, { capture: true });
    window.removeEventListener('resize', this._onScroll);
    if (this._frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this._frame);
    this._frame = null;
    this.popover.hide();
  }

  _node() {
    const node = this.pos === null ? null : this.editor.state.doc.nodeAt(this.pos);
    return node && node.type.name === 'image' ? node : null;
  }

  _setAttrs(attrs) {
    const node = this._node();
    if (!node) return;
    const tr = this.editor.state.tr.setNodeMarkup(this.pos, null, { ...node.attrs, ...attrs });
    tr.setSelection(NodeSelection.create(tr.doc, this.pos));
    this.editor.view.dispatch(tr);
  }

  _action(action, value) {
    const node = this._node();
    if (!node) return;
    if (action === 'alt') {
      this.mode = 'alt';
      this._render(node);
      const input = this.popover.element.querySelector('input[name="alt"]');
      input.focus();
      input.select();
      return;
    }
    if (action === 'size') {
      const available = Math.max(MIN_WIDTH, this.editor.view.dom.clientWidth - 8);
      this._setAttrs({ width: Math.round(available * Number(value)) });
    } else if (action === 'original') {
      this._setAttrs({ width: null });
    } else if (action === 'remove') {
      this.popover.hide();
      this.editor.view.dispatch(this.editor.state.tr.delete(this.pos, this.pos + node.nodeSize));
      this.editor.focus();
      return;
    }
    this.editor.focus();
  }

  _render(node) {
    const el = this.popover.element;
    if (this.mode === 'alt') {
      el.innerHTML = `
        <form class="maxi-alt-form">
          <input type="text" name="alt" class="maxi-input" placeholder="Describe the image" aria-label="Alt text" value="${escapeHTML(node.attrs.alt || '')}">
          <button type="submit" class="maxi-btn-primary maxi-btn-small">Save</button>
        </form>`;
      return;
    }
    const width = node.attrs.width;
    const available = Math.max(MIN_WIDTH, this.editor.view.dom.clientWidth - 8);
    const sizes = [['S', 'Small', 1 / 3], ['M', 'Medium', 1 / 2], ['L', 'Full width', 1]];
    el.innerHTML = `
      <button type="button" class="maxi-btn maxi-btn-textual" data-action="alt" aria-label="Edit alt text" data-tip="Alt text">${icon('alt')}<span>Alt</span>${node.attrs.alt ? '' : '<span class="maxi-dot" aria-label="missing"></span>'}</button>
      <span class="maxi-sep"></span>
      ${sizes.map(([short, label, ratio]) => `<button type="button" class="maxi-btn" data-action="size" data-value="${ratio}" aria-label="${label}" aria-pressed="${width === Math.round(available * ratio)}" data-tip="${label}">${short}</button>`).join('')}
      <button type="button" class="maxi-btn" data-action="original" aria-label="Original size" aria-pressed="${!width}" data-tip="Original size">${icon('resetSize')}</button>
      <span class="maxi-sep"></span>
      <button type="button" class="maxi-btn is-danger" data-action="remove" aria-label="Remove image" data-tip="Remove">${icon('trash')}</button>`;
  }

  update(view) {
    const { selection } = view.state;
    const isImage = selection instanceof NodeSelection && selection.node.type.name === 'image';
    if (!isImage || this.editor.isReadOnly() || (!view.hasFocus() && !this.popover.element.contains(document.activeElement))) {
      if (this.popover.isOpen && !this.popover.element.contains(document.activeElement)) this.popover.hide();
      if (!isImage) this.mode = 'buttons';
      return;
    }
    if (this.pos !== selection.from) this.mode = 'buttons';
    this.pos = selection.from;
    if (this.mode === 'alt' && this.popover.isOpen) return;
    this._render(selection.node);
    this._place();
  }
}

/**
 * @param {MaxiEditor} editor
 * @returns {Plugin}
 */
export function imageControls(editor) {
  const toolbar = new ImageToolbar(editor);
  return new Plugin({
    key: imageControlsKey,
    view: () => {
      toolbar.attach();
      return {
        update: (view) => toolbar.update(view),
        destroy: () => toolbar.detach()
      };
    },
    props: {
      nodeViews: {
        image: (node, view, getPos) => new ImageView(node, view, getPos, editor)
      },
      handleDOMEvents: {
        focus: (view) => { toolbar.update(view); return false; },
        blur: (view, event) => {
          const next = event.relatedTarget;
          if (!next || !toolbar.popover.element.contains(next)) toolbar.popover.hide();
          return false;
        }
      }
    }
  });
}
