import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { aiPlugin } from './server/aiPlugin.ts';

export default defineConfig({
  plugins: [react(), aiPlugin()],
});
