<!--
  MaxiEditor for Svelte 5.

    import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte';
    <MaxiEditor bind:value placeholder="Write…" />

  Every editor option is a prop. onChange, onFocus, onBlur and onReady are
  callbacks, `name` adds a hidden input for form posts, and `bind:editor`
  gives the MaxiEditor instance. Other attributes (class, id...) go on the
  outer element.
-->
<script>
  import { maxiEditor } from '../svelte.js';

  let {
    value = $bindable(''),
    editor = $bindable(null),
    name = undefined,
    onChange = undefined,
    onFocus = undefined,
    onBlur = undefined,
    onReady = undefined,
    class: className = undefined,
    id = undefined,
    style = undefined,
    ...options
  } = $props();

  const params = $derived({
    ...options,
    value,
    onChange: (html, instance) => {
      value = html;
      onChange?.(html, instance);
    },
    onFocus,
    onBlur,
    onReady: (instance) => {
      editor = instance;
      onReady?.(instance);
    }
  });
</script>

<div class={className} {id} {style} use:maxiEditor={params}>
  {#if name}<input type="hidden" {name} {value} />{/if}
</div>
