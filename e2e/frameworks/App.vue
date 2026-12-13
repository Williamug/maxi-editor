<script setup>
import { ref } from 'vue';
import { MaxiEditor } from 'maxi-editor/vue';

const body = ref('<p>Hello from Vue</p>');
const shown = ref(true);
const dark = ref(false);
const editor = ref(null);
</script>

<template>
  <form method="get" action="">
    <h1>Vue</h1>
    <MaxiEditor
      v-if="shown"
      ref="editor"
      v-model="body"
      name="body"
      aria-label="Body"
      :theme="dark ? 'dark' : 'light'"
      placeholder="Write…"
    />
    <button type="button" id="set" @click="body = '<p>Set from <strong>outside</strong></p>'">Set</button>
    <button type="button" id="toggle" @click="shown = !shown">Toggle</button>
    <button type="button" id="dark" @click="dark = !dark">Dark</button>
    <button type="button" id="focus" @click="editor.editor.focus()">Focus</button>
    <output id="value">{{ body }}</output>
  </form>
</template>
