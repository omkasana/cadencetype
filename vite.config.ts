import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: 'src/public',
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'shader-vendor': ['@paper-design/shaders', '@paper-design/shaders-react'],
          'motion-vendor': ['motion', 'framer-motion'],
          'icons-vendor': ['lucide-react', '@tabler/icons-react'],
        },
      },
    },
  },
});
