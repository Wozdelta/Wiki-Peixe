import { createRequire } from 'module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const require = createRequire(import.meta.url);

function nodeApiPlugin() {
    return {
        name: 'node-api-backend',
        configureServer(server) {
            const apiApp = require('./api/index.js');
            server.middlewares.use(apiApp);
        },
    };
}

export default defineConfig({
    plugins: [react(), tailwindcss(), nodeApiPlugin()],
    server: {
        host: '127.0.0.1',
        port: 5173,
    },
    build: {
        outDir: 'dist',
    },
});
