import { createRequire } from 'module';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const require = createRequire(import.meta.url);

// Só no "vite dev": guarda em disco as fotos do bucket (node_modules/.cache/dev-img),
// para recarregar a página não baixar tudo de novo do Supabase.
function devImageCachePlugin() {
    return {
        name: 'dev-image-cache',
        configureServer(server) {
            const fs = require('fs');
            const path = require('path');
            const crypto = require('crypto');
            const dir = path.join(process.cwd(), 'node_modules', '.cache', 'dev-img');
            fs.mkdirSync(dir, { recursive: true });
            server.middlewares.use('/__dev-img', async (req, res) => {
                try {
                    const url = new URL(req.url, 'http://x').searchParams.get('url') || '';
                    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i.test(url)) {
                        res.statusCode = 400;
                        return res.end();
                    }
                    const file = path.join(dir, crypto.createHash('sha1').update(url).digest('hex'));
                    if (!fs.existsSync(file)) {
                        const r = await fetch(url);
                        if (!r.ok) {
                            res.statusCode = r.status;
                            return res.end();
                        }
                        fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
                        fs.writeFileSync(file + '.type', r.headers.get('content-type') || 'image/png');
                    }
                    res.setHeader('Content-Type', fs.readFileSync(file + '.type', 'utf8'));
                    res.setHeader('Cache-Control', 'public, max-age=31536000');
                    res.end(fs.readFileSync(file));
                } catch {
                    res.statusCode = 502;
                    res.end();
                }
            });
        },
    };
}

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
    plugins: [react(), tailwindcss(), devImageCachePlugin(), nodeApiPlugin()],
    server: {
        host: '127.0.0.1',
        port: 5173,
    },
    build: {
        outDir: 'dist',
    },
});
