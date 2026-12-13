/**
 * Task list item with a clickable checkbox
 *
 * The saved HTML stays clean (<li data-checked="true"><p>…</p></li>); the
 * checkbox only exists while editing.
 */

export class TaskItemView {
  constructor(node, view, getPos) {
    this.node = node;
    this.view = view;
    this.getPos = getPos;

    this.dom = document.createElement('li');
    this.dom.className = 'maxi-task';

    const label = document.createElement('label');
    label.className = 'maxi-task-check';
    label.contentEditable = 'false';
    this.checkbox = document.createElement('input');
    this.checkbox.type = 'checkbox';
    this.checkbox.setAttribute('aria-label', 'Done');
    label.appendChild(this.checkbox);
    this.label = label;

    this.contentDOM = document.createElement('div');
    this.contentDOM.className = 'maxi-task-content';

    this.dom.append(label, this.contentDOM);

    // Toggle on mousedown so the editor selection is not moved
    this.checkbox.addEventListener('mousedown', (e) => e.preventDefault());
    this.checkbox.addEventListener('click', (e) => {
      e.preventDefault();
      this.toggle();
    });
    this.checkbox.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        this.toggle();
      }
    });

    this._render();
  }

  toggle() {
    if (!this.view.editable) return;
    const pos = this.getPos();
    if (typeof pos !== 'number') return;
    this.view.dispatch(this.view.state.tr.setNodeMarkup(pos, null, { ...this.node.attrs, checked: !this.node.attrs.checked }));
  }

  _render() {
    const checked = !!this.node.attrs.checked;
    this.dom.dataset.checked = String(checked);
    this.checkbox.checked = checked;
  }

  update(node) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    this._render();
    return true;
  }

  stopEvent(event) {
    return this.label.contains(event.target);
  }

  ignoreMutation(mutation) {
    return this.label.contains(mutation.target) || (mutation.type === 'attributes' && mutation.target === this.dom);
  }
}
