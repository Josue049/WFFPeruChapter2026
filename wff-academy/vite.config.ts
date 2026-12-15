import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El 5173 lo usa el sitio principal en desarrollo.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: {
      '/api-local': {
        target: 'http://127.0.0.1:8001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-local/, ''),
      },
    },
  },
});
