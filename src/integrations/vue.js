/**
 * MaxiEditor for Vue 3.
 *
 *   import { MaxiEditor } from 'maxi-editor/vue';
 *   import 'maxi-editor/style.css';
 *
 *   <MaxiEditor v-model="body" toolbar="..." placeholder="Write…" />
 *
 * Every editor option is a prop. Written with render functions, so it needs
 * no build step and works with any Vue 3 setup (Vite, Nuxt, a CDN).
 */
import { defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { EditorBinding } from './binding.js';

// Boolean options: written as bare attributes (<MaxiEditor read-only />)
const BOOLEAN_OPTIONS = [
  'statusBar', 'readOnly', 'autofocus', 'spellcheck', 'slashCommands', 'markdownShortcuts',
  'typography', 'imageResize', 'autolink', 'sanitize', 'pasteAsPlainText', 'keyboardShortcuts'
];

const OTHER_OPTIONS = [
  'preset', 'toolbar', 'plugins', 'content', 'height', 'minHeight', 'maxHeight', 'width',
  'placeholder', 'theme', 'accentColor', 'ariaLabel', 'fonts', 'headingLevels', 'bubbleMenu',
  'sanitizerOptions', 'maxHistorySize', 'customShortcuts', 'colorPalette', 'maxImageSize',
  'allowedImageTypes', 'maxImageWidth', 'maxImageHeight', 'uploadImage', 'onSelectionChange'
];

const optionProps = {};
// default: undefined keeps "not given" apart from false (Vue would cast it to false)
BOOLEAN_OPTIONS.forEach(name => { optionProps[name] = { type: Boolean, default: undefined }; });
OTHER_OPTIONS.forEach(name => { optionProps[name] = { type: null, default: undefined }; });
optionProps.bubbleMenu = { type: [Boolean, Array], default: undefined };

export const MaxiEditor = defineComponent({
  name: 'MaxiEditor',
  props: {
    modelValue: { type: String, default: undefined },
    /** Any other editor option, or options as one object */
    options: { type: Object, default: undefined },
    /** Adds a hidden input with this name, for ordinary form posts */
    name: { type: String, default: undefined },
    ...optionProps
  },
  emits: ['update:modelValue', 'change', 'focus', 'blur', 'ready'],

  setup(props, { emit, expose }) {
    const host = ref(null);
    const input = ref(null);
    const editor = shallowRef(null);
    let binding = null;

    const currentOptions = () => {
      const options = { ...(props.options || {}) };
      [...BOOLEAN_OPTIONS, ...OTHER_OPTIONS].forEach(name => {
        if (props[name] !== undefined) options[name] = props[name];
      });
      return options;
    };

    onMounted(() => {
      binding = new EditorBinding(host.value, currentOptions(), props.modelValue || '', {
        change: (html, instance) => {
          if (input.value) input.value.value = html;
          emit('update:modelValue', html);
          emit('change', html, instance);
        },
        focus: instance => emit('focus', instance),
        blur: instance => emit('blur', instance)
      });
      editor.value = binding.editor;
      emit('ready', binding.editor);
    });

    watch(() => props.modelValue, value => {
      if (!binding) return;
      binding.setValue(value);
      if (input.value && binding.editor) input.value.value = binding.editor.getContent();
    });

    watch(currentOptions, options => { if (binding) binding.update(options); });

    onBeforeUnmount(() => {
      if (binding) binding.destroy();
      binding = null;
      editor.value = null;
    });

    // Template refs to the component get .editor (the MaxiEditor instance)
    expose({ editor });

    return () => h('div', { ref: host },
      props.name ? h('input', { type: 'hidden', name: props.name, ref: input, value: props.modelValue || '' }) : null
    );
  }
});

export default MaxiEditor;
