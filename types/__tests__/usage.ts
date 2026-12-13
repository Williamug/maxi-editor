// Compiled with `npm run test:types` (tsc --noEmit): checks the public types.
import MaxiEditor, {
  TablePlugin, InsertLinkPlugin, startAutoInit, initElement, presets, type MaxiEditorConfig, type MaxiEditorPlugin
} from 'maxi-editor';
import { HighlightPlugin } from 'maxi-editor/plugins';

const config: MaxiEditorConfig = {
  toolbar: ['bold', 'italic', '|', 'insertTable', 'insertLink', 'myCustomItem'],
  plugins: [TablePlugin, InsertLinkPlugin, HighlightPlugin],
  theme: 'auto',
  height: 'auto',
  bubbleMenu: ['bold', 'insertLink'],
  uploadImage: async (file: File) => `/uploads/${file.name}`,
  onChange: (editor) => console.log(editor.getContent())
};

const editor = MaxiEditor.set('#editor', config);
const html: string = editor.getContent();
editor.setContent(html, { emitChange: false });
const off = editor.on('change', (ed, { transaction }) => console.log(ed.isEmpty(), transaction.docChanged));
off();
editor.on('notify', (_ed, { message, type }) => console.log(message, type));
const words: number = editor.getStats().words;
editor.setTheme('dark');
editor.notify('Saved', 'success');
editor.history.undo();
editor.view.focus();
editor.run((state, dispatch) => {
  if (dispatch) dispatch(state.tr.insertText('x'));
  return true;
});

const Timestamp: MaxiEditorPlugin = {
  init(ed) {
    ed.registerCommand('insertTimestamp', () => true);
    ed.registerToolbarItem('insertTimestamp', { label: 'Insert time', command: 'insertTimestamp' });
    ed.registerSlashCommand({ id: 'ts', label: 'Timestamp', run: (e) => e.executeCommand('insertTimestamp') });
  }
};
new MaxiEditor(document.createElement('div'), { plugins: [Timestamp], toolbar: presets.full.toolbar });

startAutoInit();
const textarea = document.querySelector('textarea')!;
const fromMarkup = initElement(textarea, { theme: 'light' });
textarea.maxiEditor?.destroy();
textarea.addEventListener('maxi:init', (event) => event.detail.editor.focus());
console.log(words, fromMarkup);

// @ts-expect-error unknown theme
editor.setTheme('sepia');
// @ts-expect-error unknown event
editor.on('saved', () => {});
