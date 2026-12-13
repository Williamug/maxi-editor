'use client';

/**
 * MaxiEditor for React (18 and 19).
 *
 *   import { MaxiEditor } from 'maxi-editor/react';
 *   import 'maxi-editor/style.css';
 *
 *   const [body, setBody] = useState('<p>Hello</p>');
 *   <MaxiEditor value={body} onChange={setBody} />
 *
 * Any editor option can be passed as a prop (toolbar, placeholder, theme,
 * uploadImage...). Written without JSX, so it needs no build step.
 */
import { createElement, forwardRef, useEffect, useRef } from 'react';
import { EditorBinding } from './binding.js';

function setRef(ref, value) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * @type {import('react').ForwardRefExoticComponent<any>}
 */
export const MaxiEditor = forwardRef(function MaxiEditor(props, ref) {
  const {
    value, defaultValue, onChange, onFocus, onBlur, onReady,
    name, id, className, style,
    ...options
  } = props;

  const host = useRef(null);
  const input = useRef(null);
  const binding = useRef(null);

  // The latest callbacks, without recreating the editor when they change
  const handlers = useRef({});
  handlers.current.change = (html, editor) => {
    if (input.current) input.current.value = html;
    if (onChange) onChange(html, editor);
  };
  handlers.current.focus = onFocus;
  handlers.current.blur = onBlur;

  useEffect(() => {
    const initial = value !== undefined && value !== null ? value : (defaultValue || '');
    const created = new EditorBinding(host.current, options, initial, {
      change: (...args) => handlers.current.change(...args),
      focus: (...args) => handlers.current.focus && handlers.current.focus(...args),
      blur: (...args) => handlers.current.blur && handlers.current.blur(...args)
    });
    binding.current = created;
    setRef(ref, created.editor);
    if (onReady) onReady(created.editor);
    return () => {
      setRef(ref, null);
      created.destroy();
      binding.current = null;
    };
    // The editor is created once; later changes go through setValue and update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!binding.current) return;
    binding.current.setValue(value);
    if (input.current && binding.current.editor) input.current.value = binding.current.editor.getContent();
  }, [value]);

  useEffect(() => {
    if (binding.current) binding.current.update(options);
  });

  const initial = value !== undefined && value !== null ? value : (defaultValue || '');
  return createElement('div', { ref: host, id, className, style },
    name ? createElement('input', { type: 'hidden', name, ref: input, defaultValue: initial }) : null
  );
});

MaxiEditor.displayName = 'MaxiEditor';

export default MaxiEditor;
