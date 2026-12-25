import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: '127.0.0.1', // Spotify logins need this address. localhost works too.
    // The browser only talks to Vite, so the API needs no CORS setup.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
