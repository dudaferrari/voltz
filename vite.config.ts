import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    // `npm run demo`: troca o cliente Supabase por um de mentira, com dados de exemplo no navegador
    alias:
      mode === 'demo'
        ? [{ find: /^(\.\.\/)+lib\/supabase$/, replacement: fileURLToPath(new URL('./src/demo/supabaseDemo.ts', import.meta.url)) }]
        : [],
  },
}));
