import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],

    server: {
      proxy: {
        '/api-hotel': {
          target: env.HOTEL_GATEWAY_URL || 'http://127.0.0.1:3005',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api-hotel/, ''),
        },
      },
    },
  };
});