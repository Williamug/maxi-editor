/**
 * Livewire image uploads (Livewire 3 and 4)
 *
 * Images pasted, dropped or chosen in the editor are uploaded with Livewire's
 * own file uploads, then stored by the WithMaxiEditorUploads PHP trait (from
 * the maxi-editor Composer package), which returns the image's URL.
 *
 * The Blade component turns this on when the Livewire component uses the
 * trait. Without the component, add `data-maxi-uploads` to the textarea.
 */

/** Livewire's JavaScript object for the component that contains element */
function wireFor(element) {
  const Livewire = typeof window !== 'undefined' ? window.Livewire : null;
  const root = element.closest('[wire\\:id]');
  if (!Livewire || !root) return null;
  return Livewire.find(root.getAttribute('wire:id')) || null;
}

let counter = 0;

/**
 * @param {HTMLElement} element - The editor's textarea (inside a Livewire component)
 * @returns {Function|null} uploadImage(file) → Promise<url>, or null outside Livewire
 */
export function livewireImageUploader(element) {
  // Livewire may start after the editor, so check that it's there at upload time
  const root = element.closest('[wire\\:id]');
  if (!root) return null;

  return (file) => new Promise((resolve, reject) => {
    const wire = wireFor(element);
    if (!wire) {
      reject(new Error('Livewire is not available for this editor'));
      return;
    }
    const key = `u${Date.now().toString(36)}${(counter++).toString(36)}`;
    const upload = wire.$upload || wire.upload;
    const call = (method, ...args) => (wire.$call ? wire.$call(method, ...args) : wire.call(method, ...args));

    upload.call(wire, `maxiEditorUploads.${key}`, file,
      async () => {
        try {
          const result = await call('maxiEditorStoreUpload', key);
          if (result && result.url) resolve(result.url);
          else {
            const error = new Error((result && result.error) || 'The image could not be saved');
            if (result && result.error) error.userMessage = result.error;
            reject(error);
          }
        } catch (error) {
          reject(error);
        }
      },
      () => reject(new Error('The image could not be uploaded'))
    );
  });
}
