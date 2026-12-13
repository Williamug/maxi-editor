/**
 * Security Tests
 * Regression tests for sanitization and HTML escaping
 */

import { Sanitizer, isSafeURL, escapeHTML } from '../core/Sanitizer.js';
import { MaxiEditor } from '../core/MaxiEditor.js';
import { Modal } from '../ui/Modal.js';

const XSS_HREFS = [
  'javascript:alert(1)',
  ' javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  'java\tscript:alert(1)',
  'java\nscript:alert(1)',
  '\u0001javascript:alert(1)',
  'vbscript:msgbox(1)',
  'data:text/html,<script>alert(1)</script>'
];

describe('isSafeURL', () => {
  it.each(XSS_HREFS)('rejects %j', (href) => {
    expect(isSafeURL(href)).toBe(false);
  });

  it.each([
    'https://example.com',
    'http://example.com/a?b=c#d',
    'mailto:someone@example.com',
    'tel:+256700000000',
    '/relative/path',
    './file.html',
    '#anchor',
    'page?x=1:2'
  ])('accepts %j', (href) => {
    expect(isSafeURL(href)).toBe(true);
  });

  it('only allows raster data images when asked', () => {
    const png = 'data:image/png;base64,iVBORw0KGgo=';
    expect(isSafeURL(png)).toBe(false);
    expect(isSafeURL(png, { allowDataImage: true })).toBe(true);
    expect(isSafeURL('data:image/svg+xml;base64,PHN2Zz4=', { allowDataImage: true })).toBe(false);
  });
});

describe.each([
  ['DOMPurify', {}],
  ['built-in fallback', { useDOMPurify: false }]
])('Sanitizer (%s)', (_name, options) => {
  const sanitizer = new Sanitizer(options);

  it.each(XSS_HREFS)('strips dangerous href %j', (href) => {
    const container = document.createElement('div');
    const anchor = document.createElement('a');
    anchor.setAttribute('href', href);
    anchor.textContent = 'x';
    container.appendChild(anchor);

    const output = document.createElement('div');
    output.innerHTML = sanitizer.sanitize(container.innerHTML);
    const href2 = output.querySelector('a') && output.querySelector('a').getAttribute('href');
    expect(href2 === null || isSafeURL(href2)).toBe(true);
  });

  it('strips the tab-encoded javascript: bypass', () => {
    const output = sanitizer.sanitize('<a href="java&#x09;script:alert(1)">x</a>');
    expect(output).not.toMatch(/script:/i);
    expect(output).toContain('x');
  });

  it('removes event handlers', () => {
    const output = sanitizer.sanitize('<img src="x" onerror="alert(1)"><p onclick="alert(1)">ok</p>');
    expect(output).not.toContain('onerror');
    expect(output).not.toContain('onclick');
    expect(output).toContain('ok');
  });

  it('removes script elements and their content', () => {
    const output = sanitizer.sanitize('<script>alert(1)</script><p>Safe</p>');
    expect(output).not.toContain('<script');
    expect(output).not.toContain('alert(1)');
    expect(output).toContain('Safe');
  });

  it('keeps allowed formatting', () => {
    const output = sanitizer.sanitize('<p><strong>Bold</strong> <a href="https://example.com">link</a></p>');
    expect(output).toContain('<strong>Bold</strong>');
    expect(output).toContain('href="https://example.com"');
  });
});

describe('Sanitizer environment', () => {
  it('uses DOMPurify by default', () => {
    expect(Sanitizer.isDOMPurifyAvailable()).toBe(true);
    expect(new Sanitizer().useDOMPurify).toBe(true);
  });
});

describe('escapeHTML', () => {
  it('escapes HTML-significant characters', () => {
    expect(escapeHTML(`"><img src=x onerror='a'>&`))
      .toBe('&quot;&gt;&lt;img src=x onerror=&#39;a&#39;&gt;&amp;');
  });

  it('handles null and non-strings', () => {
    expect(escapeHTML(null)).toBe('');
    expect(escapeHTML(undefined)).toBe('');
    expect(escapeHTML(42)).toBe('42');
  });
});

describe('Modal escaping', () => {
  afterEach(() => {
    document.querySelectorAll('.maxi-modal').forEach(el => el.remove());
  });

  it('escapes title and button text', () => {
    const modal = new Modal({
      title: '<img src=x onerror=alert(1)>',
      content: '<p>Trusted</p>',
      buttons: [{ text: '<b>Go</b>', onClick: () => {} }]
    });
    modal.show();

    expect(modal.element.querySelector('img')).toBeNull();
    expect(modal.element.querySelector('.maxi-modal-title').textContent).toBe('<img src=x onerror=alert(1)>');
    expect(modal.element.querySelector('button b')).toBeNull();
    modal.close();
  });
});

describe('Editor sanitization config', () => {
  let container;
  let editor;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    editor.destroy();
    container.remove();
  });

  it('keeps sanitization on when sanitize is explicitly undefined', () => {
    editor = new MaxiEditor(container, { sanitize: undefined, toolbar: undefined });
    expect(editor.config.sanitize).toBe(true);
    expect(editor.config.toolbar).toEqual(['bold', 'italic', 'underline']);
  });

  it('honours sanitizerOptions', () => {
    editor = new MaxiEditor(container, {
      sanitizerOptions: { allowedTags: ['p'], allowedAttributes: {} }
    });
    editor.setContent('<p><strong>x</strong></p>');
    expect(editor.getContent()).toBe('<p>x</p>');
  });

  it('allows disabling sanitization explicitly', () => {
    editor = new MaxiEditor(container, { sanitize: false });
    expect(editor.config.sanitize).toBe(false);
  });
});
