import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'node:path';

const root = import.meta.dirname;

export default defineConfig({
  root,
  plugins: [vue(), svelte()],
  build: {
    outDir: resolve(root, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        react: resolve(root, 'react.html'),
        vue: resolve(root, 'vue.html'),
        svelte: resolve(root, 'svelte.html')
      }
    }
  }
});
