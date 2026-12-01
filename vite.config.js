import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  base: '/Selecta/',
  server: {
    proxy: {
      '^/Selecta/local/import\\.php$': {
        target: 'http://127.0.0.1:8787',
        bypass(req) {
          if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return false;
        },
        rewrite: () => '/import.php',
      },
    },
  },
});
