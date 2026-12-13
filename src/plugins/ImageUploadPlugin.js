/**
 * Image Upload Plugin
 *
 * Toolbar item 'insertImage' (alias 'image') opens a file picker, then a
 * preview dialog for alt text and width. Images can also be pasted or dropped
 * into the editor.
 *
 * Config (on the editor):
 *   maxImageSize       – bytes, default 5 MB
 *   allowedImageTypes  – MIME types, default jpeg/png/gif/webp
 *   maxImageWidth/Height – larger images are scaled down (default 800×600)
 *   uploadImage(file)  – optional; return a Promise of a URL to store the
 *                        image on your server instead of embedding it as data
 *
 * Commands: insertImage (opens the picker) or insertImage with
 * { src, alt, width } to insert directly.
 */

import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { Modal } from '../ui/Modal.js';
import { isValidFileType, isValidFileSize, validateNumberInRange } from '../utils/validation.js';
import { escapeHTML } from '../core/Sanitizer.js';

const imageDropKey = new PluginKey('maxiImageDrop');

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export class ImageUploadPlugin {
  static init(editor) {
    const config = {
      maxFileSize: editor.config.maxImageSize || 5 * 1024 * 1024,
      allowedTypes: editor.config.allowedImageTypes || ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxWidth: editor.config.maxImageWidth || 800,
      maxHeight: editor.config.maxImageHeight || 600,
      upload: typeof editor.config.uploadImage === 'function' ? editor.config.uploadImage : null
    };

    const validate = (file) => {
      if (!isValidFileType(file, config.allowedTypes)) {
        const types = config.allowedTypes.map(t => t.replace('image/', '').toUpperCase()).join(', ');
        editor.notify(`That file type isn't supported. Use ${types}.`, 'error');
        return false;
      }
      if (!isValidFileSize(file, config.maxFileSize)) {
        const sizeMB = (config.maxFileSize / (1024 * 1024)).toFixed(1).replace(/\.0$/, '');
        editor.notify(`Image is too large. The limit is ${sizeMB} MB.`, 'error');
        return false;
      }
      return true;
    };

    /** Scales an image down to the configured bounds (GIFs are left alone so they keep animating) */
    const shrink = async (dataURL, type) => {
      if (type === 'image/gif') return { src: dataURL };
      const img = await loadImage(dataURL);
      const { naturalWidth: w, naturalHeight: h } = img;
      if (w <= config.maxWidth && h <= config.maxHeight) return { src: dataURL, width: w };
      const ratio = Math.min(config.maxWidth / w, config.maxHeight / h);
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(w * ratio);
      canvas.height = Math.floor(h * ratio);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const outType = type === 'image/png' || type === 'image/webp' ? type : 'image/jpeg';
      return { src: canvas.toDataURL(outType, 0.9), width: canvas.width };
    };

    /** Turns a file into an image source: uploaded URL, or (resized) data URL */
    const toSource = async (file, { resize = true } = {}) => {
      if (config.upload) {
        const url = await config.upload(file);
        if (!url) throw new Error('uploadImage returned no URL');
        return { src: String(url) };
      }
      const dataURL = await readAsDataURL(file);
      return resize ? shrink(dataURL, file.type) : { src: dataURL };
    };

    const insert = (attrs, pos) => {
      if (typeof pos === 'number') {
        editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(pos))));
      }
      const ok = editor.executeCommand('setImage', attrs);
      if (!ok) editor.notify('That image could not be inserted.', 'error');
      return ok;
    };

    const insertFile = async (file, pos) => {
      if (!validate(file)) return;
      try {
        const source = await toSource(file);
        insert({ ...source, alt: file.name.replace(/\.[^/.]+$/, '') }, pos);
      } catch (error) {
        console.error('MaxiEditor: image upload failed', error);
        // An uploader can set error.userMessage, e.g. a server validation message
        editor.notify((error && error.userMessage) || 'The image could not be added. Please try again.', 'error');
      }
    };

    const showPreview = (file, dataURL) => {
      const name = file.name.replace(/\.[^/.]+$/, '');
      const modal = new Modal({
        editor,
        title: 'Insert image',
        content: `
          <div class="maxi-image-preview">
            <img src="${escapeHTML(dataURL)}" alt="">
            <div class="maxi-form-group">
              <label for="maxi-image-alt">Alt text</label>
              <input type="text" id="maxi-image-alt" class="maxi-input" placeholder="Describe the image for screen readers" value="${escapeHTML(name)}">
            </div>
            <div class="maxi-form-group">
              <label for="maxi-image-width">Width in pixels</label>
              <input type="number" id="maxi-image-width" class="maxi-input" placeholder="Auto" min="16" max="4000">
            </div>
            ${config.upload ? '' : `<label class="maxi-check"><input type="checkbox" id="maxi-image-resize" checked> Shrink to fit ${config.maxWidth}×${config.maxHeight}</label>`}
          </div>`,
        buttons: [
          { text: 'Cancel', className: 'maxi-btn-secondary', onClick: (m) => m.close() },
          {
            text: 'Insert',
            className: 'maxi-btn-primary',
            primary: true,
            onClick: async (m) => {
              const alt = m.getInputValue('#maxi-image-alt').trim();
              const width = validateNumberInRange(m.getInputValue('#maxi-image-width'), 16, 4000);
              const resizeBox = m.query('#maxi-image-resize');
              const resize = resizeBox ? resizeBox.checked : true;
              m.close();
              try {
                const source = config.upload ? await toSource(file) : (resize ? await shrink(dataURL, file.type) : { src: dataURL });
                insert({ ...source, alt, width: width || source.width || null });
              } catch (error) {
                console.error('MaxiEditor: image insert failed', error);
                editor.notify((error && error.userMessage) || 'The image could not be added. Please try again.', 'error');
              }
            }
          }
        ]
      });
      modal.show();
    };

    const openPicker = () => {
      if (editor.isReadOnly()) return;
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = config.allowedTypes.join(',');
      input.hidden = true;
      input.addEventListener('change', async () => {
        const file = input.files && input.files[0];
        input.remove();
        if (!file || !validate(file)) return;
        try {
          showPreview(file, await readAsDataURL(file));
        } catch (error) {
          editor.notify('That file could not be read.', 'error');
        }
      });
      document.body.appendChild(input);
      input.click();
    };

    const handler = (value) => {
      if (value && typeof value === 'object' && value.src) return insert(value);
      openPicker();
      return true;
    };
    editor.registerCommand('insertImage', handler);
    editor.registerCommand('image', handler);

    editor.registerSlashCommand({
      id: 'image', label: 'Image', hint: 'Upload from your computer', icon: 'image', group: 'Insert',
      keywords: ['picture', 'photo', 'upload'], command: 'insertImage'
    });

    editor.registerToolbarItem('insertImage', {
      label: 'Image',
      icon: 'image',
      group: 'insert',
      opensPopover: true,
      command: 'insertImage'
    });

    const imageFiles = (dataTransfer) => [...((dataTransfer && dataTransfer.files) || [])].filter(f => f.type.startsWith('image/'));

    editor.addProseMirrorPlugin(new Plugin({
      key: imageDropKey,
      props: {
        handlePaste(view, event) {
          const files = imageFiles(event.clipboardData);
          if (!files.length || editor.isReadOnly()) return false;
          event.preventDefault();
          files.forEach(file => insertFile(file));
          return true;
        },
        handleDrop(view, event, slice, moved) {
          if (moved) return false;
          const files = imageFiles(event.dataTransfer);
          if (!files.length || editor.isReadOnly()) return false;
          event.preventDefault();
          const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
          files.forEach(file => insertFile(file, coords ? coords.pos : undefined));
          return true;
        }
      }
    }));
  }
}

export default ImageUploadPlugin;
