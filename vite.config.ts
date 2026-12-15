import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { chatPlugin } from './server/chatPlugin.ts';

export default defineConfig({
  plugins: [react(), chatPlugin()],
});
