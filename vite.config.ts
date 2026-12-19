import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react')) return 'react-vendor';
          if (id.includes('node_modules/lucide-react')) return 'lucide-vendor';
          if (
            id.includes('src/data/sanshiGlossary') ||
            id.includes('jinjeon-qimen.json') ||
            id.includes('historical_cases.json') ||
            id.includes('glossary.json')
          ) {
            return 'sanshi-data';
          }
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
