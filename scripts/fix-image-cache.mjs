// Uma vez só: regrava as fotos que já estão no bucket "fish-images" com o MESMO conteúdo,
// mudando apenas o cabeçalho para "cache-control: max-age=31536000".
// Sem isso o Supabase entrega as fotos com "private, no-cache" e o Netlify baixa o original
// a cada visita (é o que mais gasta a cota de tráfego do plano grátis).
// Não apaga nada e não muda nomes. Custa ~1 download de cada foto (≈ 28 MB no total).
// Uso: node scripts/fix-image-cache.mjs            (só mostra o que faria)
//      node scripts/fix-image-cache.mjs --aplicar  (regrava)
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
    readFileSync(new URL('../.env', import.meta.url), 'utf8')
        .split(/\r?\n/)
        .filter(l => /^\s*[A-Z0-9_]+\s*=/.test(l))
        .map(l => {
            const i = l.indexOf('=');
            return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
        })
);
const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Faltam SUPABASE_URL e a chave no .env');
const apply = process.argv.includes('--aplicar');
const H = { apikey: key, Authorization: `Bearer ${key}` };
const BUCKET = 'fish-images';

const rows = await (await fetch(`${url}/rest/v1/fish_images?select=storage_path,mime_type&storage_path=not.is.null`, { headers: H })).json();
console.log(`${rows.length} fotos no bucket.${apply ? '' : ' (simulação: use --aplicar para regravar)'}`);
let done = 0;
let skipped = 0;
for (const r of rows) {
    const path = r.storage_path.split('/').map(encodeURIComponent).join('/');
    const pub = `${url}/storage/v1/object/public/${BUCKET}/${path}`;
    const head = await fetch(pub, { method: 'HEAD' });
    if (/max-age=31536000/.test(head.headers.get('cache-control') || '')) {
        skipped++;
        continue;
    }
    if (!apply) {
        done++;
        continue;
    }
    const body = Buffer.from(await (await fetch(pub)).arrayBuffer());
    const up = await fetch(`${url}/storage/v1/object/${BUCKET}/${path}`, {
        method: 'POST',
        headers: { ...H, 'Content-Type': r.mime_type || 'image/png', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
        body,
    });
    if (!up.ok) throw new Error(`${r.storage_path}: ${up.status} ${await up.text()}`);
    done++;
    if (done % 20 === 0) console.log(`  ${done} regravadas…`);
}
console.log(apply ? `Pronto: ${done} regravadas, ${skipped} já estavam com cache.` : `Regravaria ${done} fotos (${skipped} já estão com cache).`);
