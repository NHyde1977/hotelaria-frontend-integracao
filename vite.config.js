import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const useReservations = env.VITE_USE_RESERVATIONS_API === 'true';
  return {
    plugins: [react()],
    // Em desenvolvimento, mantenha o endereço interno do gateway fora do código do navegador.
    server: env.VITE_USE_PAYMENTS_GATEWAY === 'true' || useReservations ? {
      proxy: {
        '/api-hotel': {
          target: env.HOTEL_GATEWAY_URL || 'http://127.0.0.1:3000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api-hotel/, ''),
        },
        // Somente as leituras vão diretamente ao serviço local. Mutações passam pelo gateway.
        ...(useReservations && {
          '^/api-reservas/reservas(?:/[0-9a-fA-F-]+)?(?:[?]|$)': {
            target: env.HOTEL_RESERVAS_URL || 'http://127.0.0.1:3002',
            changeOrigin: true,
            rewrite: (path) => path.replace(/^\/api-reservas/, ''),
            bypass: (request) => request.method === 'GET' ? undefined : false,
          },
        }),
      },
    } : undefined,
  };
});
