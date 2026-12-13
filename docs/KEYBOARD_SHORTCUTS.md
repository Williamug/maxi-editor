# Keyboard shortcuts

`Mod` is **⌘ Cmd** on macOS and **Ctrl** on Windows and Linux. Tooltips in the toolbar show each shortcut in your platform's notation.

A shortcut only works when its command is available: for example `Mod+K` needs `InsertLinkPlugin`.

## Text

| Shortcut | Action |
| --- | --- |
| `Mod+B` | Bold |
| `Mod+I` | Italic |
| `Mod+U` | Underline |
| `Mod+Shift+X` | Strikethrough |
| `Mod+E` | Inline code |
| `Mod+K` | Add or edit a link (`InsertLinkPlugin`) |

## Blocks

| Shortcut | Action |
| --- | --- |
| `Mod+Alt+0` | Normal text |
| `Mod+Alt+1` … `Mod+Alt+3` | Heading 1–3 |
| `Mod+Alt+C` | Code block |
| `Mod+Shift+B` | Quote |
| `Mod+Shift+7` | Numbered list |
| `Mod+Shift+8` | Bulleted list |
| `Mod+Shift+9` | Task list |
| `Mod+]` / `Mod+[` | Increase / decrease indent |
| `Mod+Shift+L` / `E` / `R` / `J` | Align left / center / right / justify |

## Markdown shortcuts

Type these at the start of a line (block) or around text (inline). Press Backspace straight away to undo the conversion. Turn them off with `markdownShortcuts: false`.

| Type | Result |
| --- | --- |
| `# ` … `###### ` | Heading 1–6 (limited by `headingLevels`) |
| `> ` | Quote |
| `- `, `* ` or `+ ` | Bulleted list |
| `1. ` | Numbered list (starts at the number typed) |
| `[ ] ` / `[x] ` | Task list item, unchecked / checked |
| ```` ``` ```` | Code block |
| `---` | Divider |
| `**bold**` or `__bold__` | **bold** |
| `*italic*` or `_italic_` | *italic* |
| `` `code` `` | `code` |
| `~~strike~~` | ~~strike~~ |
| `--` / `...` | — / … (`typography: false` turns these off) |

## Slash commands

Type `/` at the start of a line or after a space to open the insert menu. Keep typing to filter, use `↑`/`↓` to choose, and `Enter` or `Tab` to insert. `Escape` closes the menu.

## Editing

| Shortcut | Action |
| --- | --- |
| `Mod+Z` | Undo |
| `Mod+Shift+Z` or `Mod+Y` | Redo |
| `Shift+Enter` | Line break inside a paragraph |
| `Tab` / `Shift+Tab` | In a list: nest / un-nest the item. In a table: next / previous cell |
| `Escape` | Close a menu, popover or the floating toolbar; leave full screen |

Outside lists and tables, `Tab` is not captured, so keyboard users can always move focus out of the editor.

## Toolbar and menus

| Key | Action |
| --- | --- |
| `Tab` | Move focus to the toolbar (one tab stop) and on to the next control |
| `←` / `→`, `Home` / `End` | Move between toolbar buttons |
| `↓`, `Enter` or `Space` | Open a dropdown |
| `↑` / `↓` | Move between menu items |
| `Enter` / `Space` | Choose the item |
| `Escape` | Close and return focus to the button |

## Custom shortcuts

Add shortcuts with `customShortcuts` (at creation) or `editor.addShortcut()` (any time). Both ProseMirror syntax (`Mod-Shift-t`) and the v2 syntax (`Ctrl+Shift+T`) are accepted:

```js
const editor = MaxiEditor.set('#editor', {
  customShortcuts: {
    'Mod-Shift-t': 'insertTable',
    'Ctrl+Alt+H': 'highlight'
  }
});

editor.addShortcut('Mod-Shift-s', (editor) => {
  console.log(editor.getContent());
  return true; // handled: the browser's default action is prevented
});
```

Set `keyboardShortcuts: false` to turn off the built-in shortcuts (custom ones still work).

`editor.keyboardHandler.getShortcuts()` lists the active shortcuts, which is useful for building a help dialog.
