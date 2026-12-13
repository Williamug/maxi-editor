<script>
  import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte';
  import { maxiEditor } from 'maxi-editor/svelte';

  let body = $state('<p>Hello from Svelte</p>');
  let notes = $state('<p>Notes</p>');
  let shown = $state(true);
  let dark = $state(false);
  let editor = $state(null);
</script>

<form method="get" action="">
  <h1>Svelte</h1>
  {#if shown}
    <MaxiEditor bind:value={body} bind:editor name="body" ariaLabel="Body" theme={dark ? 'dark' : 'light'} placeholder="Write…" />
  {/if}
  <button type="button" id="set" onclick={() => (body = '<p>Set from <strong>outside</strong></p>')}>Set</button>
  <button type="button" id="toggle" onclick={() => (shown = !shown)}>Toggle</button>
  <button type="button" id="dark" onclick={() => (dark = !dark)}>Dark</button>
  <button type="button" id="focus" onclick={() => editor.focus()}>Focus</button>
  <output id="value">{body}</output>

  <h2>Action</h2>
  <div id="action" use:maxiEditor={{ value: notes, onChange: (html) => (notes = html), preset: 'minimal', ariaLabel: 'Notes' }}></div>
  <output id="notes">{notes}</output>
</form>
