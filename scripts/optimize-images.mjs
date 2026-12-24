// Reduz as fotos do bucket "fish-images": PNG grande -> WebP 512 px com cache de 1 ano.
// Guarda uma cópia de cada original em --backup <pasta> antes de mexer.
// Uso:
//   node scripts/optimize-images.mjs --backup <pasta>            (simulação: não muda nada)
//   node scripts/optimize-images.mjs --backup <pasta> --apply    (converte, atualiza fish_images e remove o PNG antigo)
// Precisa do pacote "sharp" (npm i sharp) e do .env com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const backupDir = args[args.indexOf('--backup') + 1];
const sharpFrom = args.includes('--sharp-from') ? args[args.indexOf('--sharp-from') + 1] : root;
if (!args.includes('--backup') || !backupDir) throw new Error('Informe --backup <pasta> para guardar os originais.');
const sharp = createRequire(join(sharpFrom, 'package.json'))('sharp');

const MAX = 512;
const QUALITY = 85;
const BUCKET = 'fish-images';
const env = Object.fromEntries(
    readFileSync(join(root, '.env'), 'utf8')
        .split(/\r?\n/)
        .filter(l => /^\s*[A-Z_]+=/.test(l))
        .map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')])
);
const URL_ = env.SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const enc = p => p.split('/').map(encodeURIComponent).join('/');

async function rest(path, opts = {}) {
    const r = await fetch(`${URL_}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
    if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json().catch(() => null);
}

const rows = await rest('fish_images?select=area_id,slot,storage_path,mime_type,size_bytes&order=area_id,slot');
mkdirSync(backupDir, { recursive: true });
let before = 0;
let after = 0;
let done = 0;
for (const row of rows) {
    const path = row.storage_path;
    if (!path || /\.webp$/i.test(path)) continue;
    const backupFile = join(backupDir, path.replace(/\//g, '__'));
    let buf;
    if (existsSync(backupFile)) buf = readFileSync(backupFile);
    else {
        const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${enc(path)}`, { headers: H });
        if (!r.ok) {
            console.log(`pulei ${path}: download HTTP ${r.status}`);
            continue;
        }
        buf = Buffer.from(await r.arrayBuffer());
        writeFileSync(backupFile, buf);
    }
    const out = await sharp(buf).resize(MAX, MAX, { fit: 'inside', withoutEnlargement: true }).webp({ quality: QUALITY, alphaQuality: 90, effort: 6 }).toBuffer();
    before += buf.length;
    after += out.length;
    const newPath = path.replace(/\.[a-z0-9]+$/i, '') + '.webp';
    if (APPLY) {
        const up = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${enc(newPath)}`, {
            method: 'POST',
            headers: { ...H, 'Content-Type': 'image/webp', 'x-upsert': 'true', 'cache-control': 'max-age=31536000' },
            body: out,
        });
        if (!up.ok) throw new Error(`upload ${newPath}: HTTP ${up.status} ${await up.text()}`);
        await rest(`fish_images?area_id=eq.${row.area_id}&slot=eq.${encodeURIComponent(row.slot)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' },
            body: JSON.stringify({
                storage_path: newPath,
                mime_type: 'image/webp',
                image_url: `${URL_}/storage/v1/object/public/${BUCKET}/${enc(newPath)}?v=${Date.now()}`,
                size_bytes: out.length,
                updated_at: new Date().toISOString(),
            }),
        });
        // só remove o PNG depois que o WebP subiu e a tabela já aponta para ele
        const del = await fetch(`${URL_}/storage/v1/object/${BUCKET}`, {
            method: 'DELETE',
            headers: { ...H, 'Content-Type': 'application/json' },
            body: JSON.stringify({ prefixes: [path] }),
        });
        if (!del.ok) console.log(`aviso: não removi ${path} (HTTP ${del.status})`);
    }
    done++;
}
const mb = n => (n / 1048576).toFixed(1);
console.log(
    `${APPLY ? 'Convertidas' : 'Simulação'}: ${done} fotos | antes ${mb(before)} MB -> depois ${mb(after)} MB (${before ? Math.round((1 - after / before) * 100) : 0}% menor). Originais em ${backupDir}`
);
