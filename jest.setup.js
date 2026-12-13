/**
 * jsdom does not implement layout. ProseMirror measures ranges and scrolls
 * the selection into view, so provide inert implementations.
 */
const emptyRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON() {} });
const emptyRects = () => {
  const list = [];
  list.item = () => null;
  return list;
};

if (typeof Range !== 'undefined') {
  Range.prototype.getBoundingClientRect = Range.prototype.getBoundingClientRect || emptyRect;
  Range.prototype.getClientRects = Range.prototype.getClientRects || emptyRects;
}
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = Element.prototype.scrollIntoView || function () {};
}
if (typeof document !== 'undefined' && !document.elementFromPoint) {
  document.elementFromPoint = () => null;
}
