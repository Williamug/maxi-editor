/**
 * HTML Sanitizer
 * Provides XSS protection for editor content using DOMPurify, with a hardened
 * allowlist-based fallback for environments where DOMPurify cannot run.
 */

import DOMPurify from 'dompurify';

/**
 * Characters browsers silently drop or ignore when parsing a URL
 * (ASCII control characters, whitespace, and C1 controls). They must be
 * removed before inspecting a URL's protocol, otherwise
 * `java&#x09;script:` would slip past a naive `startsWith` check.
 */
// eslint-disable-next-line no-control-regex
const URL_IGNORED_CHARS = /[\u0000- \u007f-\u009f]/g;

const SAFE_LINK_PROTOCOLS = ['http:', 'https:', 'mailto:', 'tel:'];
const SAFE_DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,/;

/**
 * Checks whether a URL attribute value is safe to keep.
 * Allows relative URLs and an explicit protocol allowlist.
 * @param {string} value - Raw attribute value
 * @param {Object} [options]
 * @param {boolean} [options.allowDataImage=false] - Permit base64 raster images
 * @returns {boolean}
 */
export function isSafeURL(value, { allowDataImage = false } = {}) {
  if (typeof value !== 'string') return false;

  const normalized = value.replace(URL_IGNORED_CHARS, '').toLowerCase();
  if (normalized === '') return true;

  if (allowDataImage && SAFE_DATA_IMAGE.test(normalized)) return true;

  // A protocol is whatever precedes the first ':' before any '/', '?' or '#'.
  const protocolMatch = normalized.match(/^([^/?#]*?):/);
  if (!protocolMatch) return true; // Relative URL, fragment, or query

  return SAFE_LINK_PROTOCOLS.includes(`${protocolMatch[1]}:`);
}

export class Sanitizer {
  /**
   * @param {Object} [options]
   * @param {boolean} [options.useDOMPurify=true] - Use DOMPurify when the environment supports it
   * @param {string[]} [options.allowedTags]
   * @param {Object<string, string[]>} [options.allowedAttributes]
   * @param {string[]} [options.allowedStyles]
   * @param {Object} [options.domPurifyConfig] - Extra DOMPurify configuration
   */
  constructor(options = {}) {
    this.useDOMPurify = options.useDOMPurify !== false && Sanitizer.isDOMPurifyAvailable();

    this.allowedTags = options.allowedTags || [
      'p', 'div', 'span', 'br',
      'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'mark', 'font',
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li',
      'a', 'img',
      'table', 'thead', 'tbody', 'tr', 'th', 'td',
      'blockquote', 'pre', 'code', 'hr'
    ];

    this.allowedAttributes = options.allowedAttributes || {
      'a': ['href', 'title', 'target', 'rel'],
      'img': ['src', 'alt', 'title', 'width', 'height', 'style'],
      'span': ['style'],
      'mark': ['style'],
      'font': ['color', 'face'],
      'div': ['style'],
      'p': ['style', 'data-indent'],
      'h1': ['style', 'data-indent'], 'h2': ['style', 'data-indent'], 'h3': ['style', 'data-indent'],
      'h4': ['style', 'data-indent'], 'h5': ['style', 'data-indent'], 'h6': ['style', 'data-indent'],
      'li': ['style', 'data-checked'],
      'ul': ['data-type'],
      'ol': ['start'],
      'table': ['style', 'border'],
      'td': ['colspan', 'rowspan', 'style', 'data-colwidth'],
      'th': ['colspan', 'rowspan', 'style', 'data-colwidth']
    };

    this.allowedStyles = options.allowedStyles || [
      'color', 'background-color', 'font-size', 'font-family',
      'font-weight', 'font-style', 'text-decoration', 'text-decoration-line',
      'text-align', 'margin-left', 'padding', 'border', 'border-collapse',
      'width', 'max-width', 'height'
    ];

    if (this.useDOMPurify) {
      this.domPurifyConfig = {
        ALLOWED_TAGS: this.allowedTags,
        ALLOWED_ATTR: this._getAllowedAttrs(),
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: true,
        ...options.domPurifyConfig
      };
    }
  }

  /**
   * Gets all allowed attributes from the allowedAttributes map
   * @private
   */
  _getAllowedAttrs() {
    const attrs = new Set();
    Object.values(this.allowedAttributes).forEach(attrList => {
      attrList.forEach(attr => attrs.add(attr));
    });
    return Array.from(attrs);
  }

  /**
   * Sanitizes HTML content
   * @param {string} html - HTML to sanitize
   * @returns {string} - Sanitized HTML
   */
  sanitize(html) {
    if (!html || typeof html !== 'string') {
      return '';
    }

    if (this.useDOMPurify) {
      try {
        return DOMPurify.sanitize(html, this.domPurifyConfig);
      } catch (error) {
        console.warn('DOMPurify sanitization failed, falling back to built-in sanitizer:', error);
      }
    }

    return this._customSanitize(html);
  }

  /**
   * Built-in sanitization (fallback when DOMPurify is unavailable).
   * Parses into an inert document so nothing executes during parsing.
   * @param {string} html - HTML to sanitize
   * @returns {string} - Sanitized HTML
   * @private
   */
  _customSanitize(html) {
    const doc = document.implementation.createHTMLDocument('');
    const temp = doc.createElement('div');
    temp.innerHTML = html;

    this._cleanNode(temp);

    return temp.innerHTML;
  }

  /**
   * Recursively cleans a DOM node
   * @param {Node} node - Node to clean
   * @private
   */
  _cleanNode(node) {
    const children = Array.from(node.childNodes);

    for (const child of children) {
      if (child.nodeType === 1) {
        const tagName = child.tagName.toLowerCase();

        // Drop dangerous elements together with their content
        if (['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript'].includes(tagName)) {
          node.removeChild(child);
          continue;
        }

        // Unwrap other disallowed tags but keep their (cleaned) children
        if (!this.allowedTags.includes(tagName)) {
          this._cleanNode(child);
          while (child.firstChild) {
            node.insertBefore(child.firstChild, child);
          }
          node.removeChild(child);
          continue;
        }

        this._cleanAttributes(child);
        this._cleanNode(child);
      } else if (child.nodeType !== 3) {
        // Remove comments, processing instructions, etc.
        node.removeChild(child);
      }
    }
  }

  /**
   * Cleans attributes of an element
   * @param {HTMLElement} element - Element to clean
   * @private
   */
  _cleanAttributes(element) {
    const tagName = element.tagName.toLowerCase();
    const allowedAttrs = this.allowedAttributes[tagName] || [];

    for (const attr of Array.from(element.attributes)) {
      const attrName = attr.name.toLowerCase();

      if (attrName.startsWith('on') || !allowedAttrs.includes(attrName)) {
        element.removeAttribute(attr.name);
        continue;
      }

      if (attrName === 'href' && !isSafeURL(attr.value)) {
        element.removeAttribute(attr.name);
        continue;
      }

      if (attrName === 'src' && !isSafeURL(attr.value, { allowDataImage: true })) {
        element.removeAttribute(attr.name);
        continue;
      }

      if (attrName === 'style') {
        this._cleanStyleAttribute(element);
      }
    }
  }

  /**
   * Keeps only allowlisted CSS properties without url()/expression() values
   * @param {HTMLElement} element - Element with style attribute
   * @private
   */
  _cleanStyleAttribute(element) {
    const style = element.style;
    const cleanedStyles = {};

    for (let i = 0; i < style.length; i++) {
      const prop = style[i];
      const value = style.getPropertyValue(prop);
      if (this.allowedStyles.includes(prop) && !/url\(|expression\(/i.test(value)) {
        cleanedStyles[prop] = value;
      }
    }

    element.removeAttribute('style');

    for (const [prop, value] of Object.entries(cleanedStyles)) {
      element.style.setProperty(prop, value);
    }
  }

  /**
   * Escapes text for safe use inside an HTML attribute or text node
   * @param {string} text - Text to escape
   * @returns {string} - Escaped text
   */
  sanitizeAttribute(text) {
    return escapeHTML(text);
  }

  /**
   * Checks if DOMPurify can run in this environment
   * @returns {boolean}
   */
  static isDOMPurifyAvailable() {
    return !!(DOMPurify && DOMPurify.isSupported);
  }
}

/**
 * Escapes the five HTML-significant characters
 * @param {*} text - Value to escape (coerced to string)
 * @returns {string}
 */
export function escapeHTML(text) {
  if (text === null || text === undefined) return '';
  return String(text).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}
