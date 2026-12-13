import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MaxiEditor } from 'maxi-editor/react';
import 'maxi-editor/style.css';

function App() {
  const [body, setBody] = useState('<p>Hello from React</p>');
  const [shown, setShown] = useState(true);
  const [dark, setDark] = useState(false);
  const editor = useRef(null);
  return (
    <form method="get" action="">
      <h1>React</h1>
      {shown && (
        <MaxiEditor
          ref={editor}
          value={body}
          onChange={setBody}
          name="body"
          ariaLabel="Body"
          theme={dark ? 'dark' : 'light'}
          placeholder="Write…"
        />
      )}
      <button type="button" id="set" onClick={() => setBody('<p>Set from <strong>outside</strong></p>')}>Set</button>
      <button type="button" id="toggle" onClick={() => setShown(s => !s)}>Toggle</button>
      <button type="button" id="dark" onClick={() => setDark(d => !d)}>Dark</button>
      <button type="button" id="focus" onClick={() => editor.current.focus()}>Focus</button>
      <output id="value">{body}</output>
    </form>
  );
}

createRoot(document.getElementById('app')).render(<StrictMode><App /></StrictMode>);
