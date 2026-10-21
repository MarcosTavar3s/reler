import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { validateProductionConfig } from './productionConfig.js';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    validateProductionConfig(loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'VITE_'));
  }
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 3000,
      open: false,
    },
  };
});
