
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createServiceProxy } from './src/config/serviceRoutes.js';

const noCacheHtmlPlugin = {
  name: 'no-cache-spa-html',
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const pathname = new URL(request.url || '/', 'http://localhost').pathname;
      if (pathname === '/' || pathname.endsWith('.html') || !/\.[a-z\d]+$/i.test(pathname)) {
        response.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        response.setHeader('Pragma', 'no-cache');
        response.setHeader('Expires', '0');
      }
      next();
    });
  },
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '', '');
  const BACKEND_URL = (env.VITE_API_BASE_URL || 'http://localhost:58082').replace(/\/+$/, '');
  return {
  plugins: [react(), noCacheHtmlPlugin],

  server: {
    host: '0.0.0.0',
    port: 55174,
    strictPort: true,

    proxy: {
      ...createServiceProxy(BACKEND_URL),
      '/uploads/banners': { target: env.VITE_CATALOG_MEDIA_URL || 'http://localhost:58089', changeOrigin: true },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 55174,
    strictPort: true,
    proxy: {
      ...createServiceProxy(BACKEND_URL),
      '/uploads/banners': { target: env.VITE_CATALOG_MEDIA_URL || 'http://localhost:58089', changeOrigin: true },
    },
  },
  };
});
