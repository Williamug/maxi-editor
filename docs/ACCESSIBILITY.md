# Accessibility

MaxiEditor aims to meet **WCAG 2.1 Level AA**. This page describes what the editor does, how it is tested, what you are responsible for as an integrator, and the known gaps.

## How it is tested

Every change runs `npm run test:e2e` in CI, which includes `e2e/a11y.spec.js`:

- **Automated audit** with [axe-core](https://github.com/dequelabs/axe-core) against the WCAG 2.0/2.1 A and AA rules, in both light and dark themes, for:
  - the editor with rich sample content;
  - the text style menu, colour picker and floating toolbar;
  - the link editor and link preview;
  - the slash menu;
  - the table grid, table actions menu and image toolbar;
  - the image dialog.
- **Keyboard-only checks**: the toolbar is a single tab stop with arrow-key navigation, Tab moves on to the content, and the image dialog traps and returns focus.
- **Screen-reader announcements**: the text of the live region after formatting shortcuts.
- **User preferences**: reduced motion turns animations off; forced colours (Windows High Contrast) keep pressed buttons visible.

Automated tools find roughly a third to a half of real accessibility problems. Testing with real screen readers is still worthwhile; reports are welcome as issues.

## Keyboard

Everything is available from the keyboard. The full list is in [KEYBOARD_SHORTCUTS.md](./KEYBOARD_SHORTCUTS.md).

| Where | Keys |
| --- | --- |
| Toolbar | One `Tab` stop. `←` `→` move between buttons, `Home` / `End` jump to the ends, `Enter` / `Space` activate, `↓` opens a button's menu. Disabled buttons are skipped. |
| Menus | `↑` `↓` move, `Enter` chooses, `Escape` closes and returns focus to the button that opened it. |
| Content | `Tab` / `Shift+Tab` only nest lists and move between table cells. Anywhere else they leave the editor, so keyboard users are never trapped. |
| Slash menu | Focus stays in the text. `↑` `↓` choose, `Enter` or `Tab` insert, `Escape` closes. |
| Floating toolbar | Appears for keyboard selections (`Shift+Arrow`) as well as mouse selections. `Escape` hides it. |
| Dialogs | Focus moves into the dialog, `Tab` cycles inside it, and `Escape` closes it and returns focus. |
| Task lists | Checkboxes can be focused and toggled with `Space` or `Enter`. |

## Screen readers

- The content area has `role="textbox"`, `aria-multiline="true"` and an accessible name from the `ariaLabel` option (default: "Rich text editor").
- The toolbar has `role="toolbar"` and a label. Every button has an `aria-label`, and its tooltip shows the shortcut. Toggle buttons expose `aria-pressed`, menu buttons expose `aria-haspopup` and `aria-expanded`, and unavailable buttons are `disabled`.
- Menus use `role="menu"`, `menuitem` and `menuitemradio` with `aria-checked`. Popovers that hold forms are labelled.
- **Announcements** go through a polite live region inside the editor:
  - formatting shortcuts report the result ("Bold on", "Italic off");
  - the slash menu reads the highlighted entry ("Heading 1, 2 of 10") and "No results";
  - notifications such as rejected images are also announced.
- While the slash menu is open, the content area carries `aria-controls` and `aria-activedescendant` pointing at the highlighted entry.
- Images show a warning dot on the **Alt** button of the image toolbar while alt text is missing. The insert-image dialog asks for alt text first.

You can announce your own messages, for example after saving:

```js
editor.announce('Draft saved');
```

## Visual

- Text and interactive elements meet AA contrast in both themes, including pressed buttons, checked menu items, destructive actions and the status bar. Dark mode uses lighter accent and danger colours for text and focus rings.
- Focus is always visible: a 2px outline on toolbar buttons, menu items, swatches, checkboxes and form controls.
- The editor sets its own colours for code blocks, headings and links, so host-page styles for `pre`, `code` or `h1` cannot make content unreadable.
- `prefers-reduced-motion: reduce` turns off all transitions and animations.
- `forced-colors: active` (Windows High Contrast) outlines states that are otherwise shown only by background colour, and keeps colour swatches and checkboxes visible.
- Content reflows. At narrow widths, toolbar items move into a **More** menu instead of overflowing.

## Your responsibilities as an integrator

- **Label the editor.** Pass `ariaLabel` (for example `'Comment'` or `'Article body'`) when the page has more than one editor or the default is unclear.
- **Custom accent colours.** Check contrast if you change `accentColor`. White text on the accent (primary buttons) needs 4.5:1. In dark mode the accent is lightened automatically for text, but very dark accents may still need checking.
- **Colours in content.** Text and highlight colours chosen by authors are not checked. The built-in palette works on white; some colours are hard to read on the dark theme.
- **Custom toolbar items** need a `label`, which becomes the button's accessible name and tooltip, and an `isActive` function if they toggle a state, so that `aria-pressed` and announcements work.
- **Custom slash commands** need a `label`, plus a `hint` where the label alone is ambiguous.

## Known gaps

- Screen-reader support for `aria-activedescendant` inside contenteditable varies. The live-region announcement covers this, but the experience differs between screen readers.
- Resizing an image by dragging needs a pointer. Keyboard users can use the S, M, L and original-size buttons in the image toolbar instead.
- Resizing table columns needs a pointer. There is no keyboard alternative yet.
- Automated contrast checks don't cover author-chosen colours inside the content.
