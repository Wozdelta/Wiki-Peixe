const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const catalogData = require('../shared/catalog.json');
const siteSchema = require('../shared/siteSchema.json');

const ROOT = path.resolve(__dirname, '..');
const BUCKET_NAME = 'fish-images';

function loadEnvFile(filePath) {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
        const idx = trimmed.indexOf('=');
        const key = trimmed.slice(0, idx).trim();
        let val = trimmed.slice(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
        }
        if (key && !(key in process.env)) {
            process.env[key] = val;
        }
    }
}

loadEnvFile(path.join(ROOT, '.env.local'));
loadEnvFile(path.join(ROOT, '.env'));

const FISH_BY_KEY = new Map();
for (const area of catalogData) {
    for (const fish of area.fish) {
        FISH_BY_KEY.set(`${area.id}:${fish.slot}`, {
            areaId: area.id,
            slot: fish.slot,
            nameEN: fish.nameEN,
            namePT: fish.namePT,
        });
    }
}

function getSupabaseConfig() {
    const url = (
        process.env.SUPABASE_URL ||
        process.env.NEXT_PUBLIC_SUPABASE_URL ||
        ''
    ).replace(/\/+$/, '');

    const key = (
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.SUPABASE_KEY ||
        process.env.SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        ''
    ).trim();

    return { url, key, configured: Boolean(url && key) };
}

function supabaseHeaders(key, extra = {}) {
    const headers = { apikey: key, ...extra };
    if (typeof key === 'string' && key.split('.').length === 3) {
        headers.Authorization = `Bearer ${key}`;
    }
    return headers;
}

async function supabaseRest(config, restPath, options = {}) {
    const res = await fetch(`${config.url}/rest/v1/${restPath}`, {
        method: options.method || 'GET',
        headers: supabaseHeaders(config.key, options.headers),
        body: options.body,
    });
    const text = await res.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }
    if (!res.ok) {
        const err = new Error(
            (data && (data.message || data.error || data.hint)) || `Supabase REST HTTP ${res.status}`
        );
        err.status = res.status;
        err.code = data && data.code;
        throw err;
    }
    return data;
}

function mimeToExtension(mimeType) {
    const clean = (mimeType || '').split(';')[0].trim().toLowerCase();
    if (clean === 'image/jpeg' || clean === 'image/jpg') return 'jpg';
    if (clean === 'image/webp') return 'webp';
    if (clean === 'image/gif') return 'gif';
    return 'png';
}

function sanitizeEnglishSlug(nameEN) {
    return String(nameEN || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
}

function getFishEnglishName(areaId, slot, preferredNameEN) {
    const clean = String(preferredNameEN || '').trim();
    if (clean) return clean;
    const entry = FISH_BY_KEY.get(`${Number(areaId)}:${String(slot)}`);
    return entry ? entry.nameEN : `slot-${slot}`;
}

function buildStoragePath(areaId, slot, mimeType, preferredNameEN) {
    const areaStr = String(Number(areaId)).padStart(2, '0');
    const slug = sanitizeEnglishSlug(getFishEnglishName(areaId, slot, preferredNameEN)) ||
        `slot-${String(slot).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    return `area-${areaStr}/${slug}.${mimeToExtension(mimeType)}`;
}

function buildPublicUrl(config, storagePath) {
    const encodedPath = storagePath.split('/').map(encodeURIComponent).join('/');
    return `${config.url}/storage/v1/object/public/${BUCKET_NAME}/${encodedPath}?v=${Date.now()}`;
}

async function uploadToStorage(config, storagePath, buffer, mimeType) {
    const encodedPath = storagePath.split('/').map(encodeURIComponent).join('/');
    const res = await fetch(`${config.url}/storage/v1/object/${BUCKET_NAME}/${encodedPath}`, {
        method: 'POST',
        headers: supabaseHeaders(config.key, {
            'Content-Type': mimeType || 'image/png',
            'x-upsert': 'true',
            // A URL pública leva ?v=<data>: cada troca de foto gera um link novo, então dá para
            // guardar em cache por 1 ano (sem isso o Netlify baixa o original do Supabase a cada visita).
            'cache-control': 'max-age=31536000',
        }),
        body: buffer,
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Erro no upload para Storage (${res.status}): ${text}`);
    }
    return buildPublicUrl(config, storagePath);
}

async function moveInStorage(config, sourceKey, destinationKey) {
    const res = await fetch(`${config.url}/storage/v1/object/move`, {
        method: 'POST',
        headers: supabaseHeaders(config.key, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ bucketId: BUCKET_NAME, sourceKey, destinationKey }),
    });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Erro ao mover ${sourceKey} -> ${destinationKey} (${res.status}): ${text}`);
    }
    return buildPublicUrl(config, destinationKey);
}

async function deleteFromStorage(config, paths) {
    const valid = (paths || []).filter(Boolean);
    if (!valid.length) return;
    const res = await fetch(`${config.url}/storage/v1/object/${BUCKET_NAME}`, {
        method: 'DELETE',
        headers: supabaseHeaders(config.key, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefixes: valid }),
    });
    if (!res.ok) {
        console.warn(`Aviso ao remover objeto do Storage (${res.status}): ${await res.text()}`);
    }
}

function decodeDataUrl(dataUrl) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i.exec(dataUrl);
    if (!match) throw new Error('Data URL de imagem inválida.');
    return { mimeType: match[1].toLowerCase(), buffer: Buffer.from(match[2], 'base64') };
}

async function downloadImageFromUrl(imageUrl) {
    let parsed;
    try {
        parsed = new URL(imageUrl);
    } catch {
        throw new Error('URL de imagem inválida.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Apenas URLs http/https são suportadas.');
    }
    const remoteRes = await fetch(imageUrl);
    if (!remoteRes.ok) throw new Error(`Falha ao baixar imagem da URL (HTTP ${remoteRes.status}).`);

    let mimeType = String(remoteRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!mimeType.startsWith('image/')) {
        const p = parsed.pathname.toLowerCase();
        if (p.endsWith('.jpg') || p.endsWith('.jpeg')) mimeType = 'image/jpeg';
        else if (p.endsWith('.webp')) mimeType = 'image/webp';
        else if (p.endsWith('.gif')) mimeType = 'image/gif';
        else if (p.endsWith('.png')) mimeType = 'image/png';
        else throw new Error('A URL informada não retornou uma imagem válida.');
    }
    const buffer = Buffer.from(await remoteRes.arrayBuffer());
    if (!buffer.length) throw new Error('A URL retornou uma imagem vazia.');
    if (buffer.length > 10 * 1024 * 1024) throw new Error('A imagem excede o limite de 10 MB do bucket.');
    return { mimeType, buffer };
}

function buildSeedRows(overrideMap = new Map()) {
    const rows = [];
    for (const area of catalogData) {
        for (const fish of area.fish) {
            const ovr = overrideMap.get(`${area.id}:${fish.slot}`) || {};
            rows.push({
                area_id: area.id,
                slot: fish.slot,
                name_pt: ovr.namePT || fish.namePT,
                name_en: ovr.nameEN || fish.nameEN,
                rarity: ovr.rarity || fish.rarity,
                theme: ovr.theme || fish.theme,
                description: ovr.desc || fish.desc || '',
                blueprint: fish.blueprint || null,
                translucent: Boolean(fish.translucent),
                override_archetype: ovr.overrideArchetype || null,
                override_color1: ovr.overrideColor1 || null,
                override_color2: ovr.overrideColor2 || null,
                is_custom: false,
                updated_at: new Date().toISOString(),
            });
        }
    }
    return rows;
}

function dbRowToFish(row) {
    return {
        areaId: Number(row.area_id),
        slot: String(row.slot),
        namePT: row.name_pt,
        nameEN: row.name_en,
        rarity: row.rarity,
        theme: row.theme,
        desc: row.description || '',
        blueprint: row.blueprint || undefined,
        translucent: Boolean(row.translucent),
        overrideArchetype: row.override_archetype || undefined,
        overrideColor1: row.override_color1 || undefined,
        overrideColor2: row.override_color2 || undefined,
        isCustom: Boolean(row.is_custom),
    };
}

async function saveBufferToBucketAndTable(config, areaId, slot, fishName, fishNameEN, buffer, mimeType) {
    let resolvedNameEN = fishNameEN;
    if (!resolvedNameEN) {
        try {
            const fishRows = await supabaseRest(
                config,
                `fishes?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slot)}&select=name_en`
            );
            if (fishRows && fishRows[0] && fishRows[0].name_en) {
                resolvedNameEN = fishRows[0].name_en;
            }
        } catch {
            /* fallback para catálogo estático */
        }
    }
    resolvedNameEN = getFishEnglishName(areaId, slot, resolvedNameEN);
    const storagePath = buildStoragePath(areaId, slot, mimeType, resolvedNameEN);

    const prevRows = await supabaseRest(
        config,
        `fish_images?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slot)}&select=storage_path`
    );
    if (prevRows && prevRows[0] && prevRows[0].storage_path && prevRows[0].storage_path !== storagePath) {
        await deleteFromStorage(config, [prevRows[0].storage_path]);
    }

    const publicUrl = await uploadToStorage(config, storagePath, buffer, mimeType);
    await supabaseRest(config, 'fish_images?on_conflict=area_id,slot', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
            area_id: areaId,
            slot,
            fish_name: resolvedNameEN || fishName || '',
            mime_type: mimeType,
            storage_path: storagePath,
            image_url: publicUrl,
            size_bytes: buffer.length,
            updated_at: new Date().toISOString(),
        }),
    });

    return {
        ok: true,
        areaId,
        slot,
        fishNameEN: resolvedNameEN,
        bucket: BUCKET_NAME,
        storagePath,
        url: publicUrl,
        inBucket: true,
        sizeBytes: buffer.length,
    };
}

const app = express();
app.use(cors());
// Leituras públicas (/api/state e /api/site-data) ficam no cache do CDN do Netlify:
// o Supabase é consultado no máximo 1 vez por minuto, não a cada visitante.
// O navegador sempre revalida (max-age=0). Quem acabou de salvar busca com ?fresh=<hora>, fora do cache.
const CDN_CACHED_GETS = new Set(['/api/state', '/api/site-data']);
app.use((req, res, next) => {
    if (req.method === 'GET' && CDN_CACHED_GETS.has(req.path) && !('fresh' in req.query)) {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        res.setHeader('Netlify-CDN-Cache-Control', 'public, durable, s-maxage=60, stale-while-revalidate=86400');
    } else {
        res.setHeader('Cache-Control', 'no-store');
    }
    next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.raw({ type: 'image/*', limit: '10mb' }));

app.get('/api/health', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) {
        return res.json({
            ok: false,
            configured: false,
            schemaReady: false,
            message: 'Variáveis SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas.',
        });
    }
    try {
        const [fishRows, imgRows] = await Promise.all([
            supabaseRest(config, 'fishes?select=area_id'),
            supabaseRest(config, 'fish_images?select=area_id'),
        ]);
        return res.json({
            ok: true,
            configured: true,
            schemaReady: true,
            provider: 'supabase',
            fishCount: Array.isArray(fishRows) ? fishRows.length : 0,
            imageCount: Array.isArray(imgRows) ? imgRows.length : 0,
        });
    } catch (err) {
        const missingTable = err.code === '42P01' || err.code === 'PGRST205';
        return res.json({
            ok: false,
            configured: true,
            schemaReady: !missingTable,
            message: missingTable
                ? 'Tabelas não encontradas no Supabase. Cole o novo supabase_schema.sql no SQL Editor.'
                : err.message,
        });
    }
});

app.get('/api/state', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) {
        return res.status(503).json({
            ok: false,
            configured: false,
            error: 'Supabase não configurado nas variáveis de ambiente.',
        });
    }
    try {
        const [fishRowsRaw, imageRows, overrideRows] = await Promise.all([
            supabaseRest(config, 'fishes?select=*&order=area_id.asc,slot.asc'),
            supabaseRest(
                config,
                'fish_images?select=area_id,slot,fish_name,mime_type,storage_path,image_url,size_bytes,updated_at'
            ),
            supabaseRest(config, 'fish_overrides?select=area_id,slot,data_json,updated_at'),
        ]);

        let fishRows = fishRowsRaw || [];

        // Na primeira execução após rodar o SQL, popula automaticamente todos os 176 peixes na tabela public.fishes
        if (fishRows.length === 0) {
            const ovrMap = new Map();
            for (const row of overrideRows || []) {
                if (row.data_json && typeof row.data_json === 'object') {
                    ovrMap.set(`${row.area_id}:${row.slot}`, row.data_json);
                }
            }
            const seedPayload = buildSeedRows(ovrMap);
            await supabaseRest(config, 'fishes?on_conflict=area_id,slot', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Prefer: 'resolution=merge-duplicates,return=minimal',
                },
                body: JSON.stringify(seedPayload),
            });
            fishRows = seedPayload;
        }

        const fishes = fishRows.map(dbRowToFish);

        const images = {};
        for (const row of imageRows || []) {
            images[`${row.area_id}:${row.slot}`] = {
                url: row.image_url,
                storagePath: row.storage_path || null,
                inBucket: Boolean(row.storage_path),
                mimeType: row.mime_type,
                sizeBytes: row.size_bytes || 0,
                updatedAt: row.updated_at,
            };
        }

        const overrides = {};
        for (const row of overrideRows || []) {
            if (row.data_json && typeof row.data_json === 'object') {
                overrides[`${row.area_id}:${row.slot}`] = row.data_json;
            }
        }
        return res.json({ ok: true, fishes, images, overrides });
    } catch (err) {
        const missingTable = err.code === '42P01' || err.code === 'PGRST205';
        return res.status(missingTable ? 503 : 500).json({
            ok: false,
            schemaReady: !missingTable,
            error: err.message,
        });
    }
});

// Salva ou cria um peixe completo na tabela public.fishes do Supabase
app.post('/api/fish', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });

    const body = req.body || {};
    const areaId = Number(body.areaId || req.query.areaId);
    const slot = String(body.slot || req.query.slot || '').trim();
    if (!areaId || !slot) {
        return res.status(400).json({ ok: false, error: 'areaId e slot são obrigatórios.' });
    }

    try {
        const row = {
            area_id: areaId,
            slot,
            name_pt: String(body.namePT || '').trim() || `Peixe #${slot}`,
            name_en: String(body.nameEN || '').trim() || `Fish_${slot}`,
            rarity: String(body.rarity || 'Comum').trim(),
            theme: String(body.theme || 'Real').trim(),
            description: String(body.desc || '').trim(),
            blueprint: body.blueprint || null,
            translucent: Boolean(body.translucent),
            override_archetype: body.overrideArchetype || null,
            override_color1: body.overrideColor1 || null,
            override_color2: body.overrideColor2 || null,
            is_custom: Boolean(body.isCustom),
            updated_at: new Date().toISOString(),
        };

        await supabaseRest(config, 'fishes?on_conflict=area_id,slot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify(row),
        });

        return res.json({ ok: true, fish: dbRowToFish(row) });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.delete('/api/fish', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const { areaId: areaIdRaw, slot } = req.query;
    if (!areaIdRaw || !slot || !/^\d+$/.test(String(areaIdRaw))) {
        return res.status(400).json({ ok: false, error: 'Parâmetros areaId e slot são obrigatórios.' });
    }
    const areaId = Number(areaIdRaw);
    const slotStr = String(slot);
    try {
        const prevRows = await supabaseRest(
            config,
            `fish_images?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slotStr)}&select=storage_path`
        );
        if (prevRows && prevRows[0] && prevRows[0].storage_path) {
            await deleteFromStorage(config, [prevRows[0].storage_path]);
        }
        await Promise.all([
            supabaseRest(config, `fish_images?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slotStr)}`, {
                method: 'DELETE',
            }),
            supabaseRest(config, `fish_overrides?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slotStr)}`, {
                method: 'DELETE',
            }),
            supabaseRest(config, `fishes?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(slotStr)}`, {
                method: 'DELETE',
            }),
        ]);
        return res.json({ ok: true, areaId, slot: slotStr });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.get('/api/image', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const { areaId, slot } = req.query;
    if (!areaId || !slot || !/^\d+$/.test(String(areaId))) {
        return res.status(400).json({ ok: false, error: 'Parâmetros areaId e slot são obrigatórios.' });
    }
    try {
        const rows = await supabaseRest(
            config,
            `fish_images?area_id=eq.${Number(areaId)}&slot=eq.${encodeURIComponent(String(slot))}&select=image_url`
        );
        if (!rows || !rows[0] || !rows[0].image_url) {
            return res.status(404).json({ ok: false, error: 'Imagem não encontrada' });
        }
        return res.redirect(302, rows[0].image_url);
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.post('/api/image', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const { areaId: areaIdRaw, slot } = req.query;
    if (!areaIdRaw || !slot || !/^\d+$/.test(String(areaIdRaw))) {
        return res.status(400).json({ ok: false, error: 'Parâmetros areaId e slot são obrigatórios.' });
    }
    const areaId = Number(areaIdRaw);
    const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const headerFishName = req.headers['x-fish-name'] ? decodeURIComponent(String(req.headers['x-fish-name'])) : '';
    const headerFishNameEN = req.headers['x-fish-name-en']
        ? decodeURIComponent(String(req.headers['x-fish-name-en']))
        : String(req.query.nameEN || '');

    try {
        if (contentType === 'application/json') {
            const payload = req.body || {};
            const imageUrl = String(payload.url || '').trim();
            if (!imageUrl) return res.status(400).json({ ok: false, error: 'URL vazia' });
            const { mimeType, buffer } = imageUrl.startsWith('data:image/')
                ? decodeDataUrl(imageUrl)
                : await downloadImageFromUrl(imageUrl);
            const result = await saveBufferToBucketAndTable(
                config,
                areaId,
                String(slot),
                String(payload.fishName || headerFishName),
                String(payload.fishNameEN || headerFishNameEN),
                buffer,
                mimeType
            );
            return res.json(result);
        }

        if (!contentType.startsWith('image/')) {
            return res.status(400).json({ ok: false, error: 'Envie uma imagem (image/*) ou JSON com url.' });
        }

        const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        if (!buffer.length) return res.status(400).json({ ok: false, error: 'Imagem vazia' });

        const result = await saveBufferToBucketAndTable(
            config,
            areaId,
            String(slot),
            headerFishName,
            headerFishNameEN,
            buffer,
            contentType
        );
        return res.json(result);
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.delete('/api/image', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const { areaId: areaIdRaw, slot } = req.query;
    if (!areaIdRaw || !slot || !/^\d+$/.test(String(areaIdRaw))) {
        return res.status(400).json({ ok: false, error: 'Parâmetros areaId e slot são obrigatórios.' });
    }
    const areaId = Number(areaIdRaw);
    try {
        const prevRows = await supabaseRest(
            config,
            `fish_images?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(String(slot))}&select=storage_path`
        );
        if (prevRows && prevRows[0] && prevRows[0].storage_path) {
            await deleteFromStorage(config, [prevRows[0].storage_path]);
        }
        await supabaseRest(
            config,
            `fish_images?area_id=eq.${areaId}&slot=eq.${encodeURIComponent(String(slot))}`,
            { method: 'DELETE' }
        );
        return res.json({ ok: true, areaId, slot: String(slot) });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.post('/api/override', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const { areaId: areaIdRaw, slot } = req.query;
    if (!areaIdRaw || !slot || !/^\d+$/.test(String(areaIdRaw))) {
        return res.status(400).json({ ok: false, error: 'Parâmetros areaId e slot são obrigatórios.' });
    }
    const areaId = Number(areaIdRaw);
    const slotStr = String(slot);
    const b = req.body || {};
    try {
        const tasks = [
            supabaseRest(config, 'fish_overrides?on_conflict=area_id,slot', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Prefer: 'resolution=merge-duplicates,return=minimal',
                },
                body: JSON.stringify({
                    area_id: areaId,
                    slot: slotStr,
                    data_json: b,
                    updated_at: new Date().toISOString(),
                }),
            }),
        ];
        if (b.namePT || b.nameEN) {
            tasks.push(
                supabaseRest(config, 'fishes?on_conflict=area_id,slot', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Prefer: 'resolution=merge-duplicates,return=minimal',
                    },
                    body: JSON.stringify({
                        area_id: areaId,
                        slot: slotStr,
                        name_pt: b.namePT,
                        name_en: b.nameEN,
                        rarity: b.rarity || 'Comum',
                        theme: b.theme || 'Real',
                        description: b.desc || '',
                        blueprint: b.blueprint || null,
                        translucent: Boolean(b.translucent),
                        override_archetype: b.overrideArchetype || null,
                        override_color1: b.overrideColor1 || null,
                        override_color2: b.overrideColor2 || null,
                        is_custom: Boolean(b.isCustom),
                        updated_at: new Date().toISOString(),
                    }),
                })
            );
        }
        await Promise.all(tasks);
        return res.json({ ok: true, areaId, slot: slotStr });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.post('/api/rename-english', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    try {
        const [fishRows, imageRows, overrideRows] = await Promise.all([
            supabaseRest(config, 'fishes?select=area_id,slot,name_en'),
            supabaseRest(
                config,
                'fish_images?select=area_id,slot,fish_name,mime_type,storage_path,image_url,size_bytes'
            ),
            supabaseRest(config, 'fish_overrides?select=area_id,slot,data_json'),
        ]);

        const fishNameMap = new Map();
        for (const f of fishRows || []) {
            if (f.name_en) fishNameMap.set(`${f.area_id}:${f.slot}`, f.name_en);
        }
        const overrideMap = new Map();
        for (const ovr of overrideRows || []) {
            overrideMap.set(`${ovr.area_id}:${ovr.slot}`, ovr.data_json || {});
        }

        let renamed = 0;
        let skipped = 0;
        const errors = [];

        for (const row of imageRows || []) {
            if (!row.storage_path) {
                skipped++;
                continue;
            }
            const ovr = overrideMap.get(`${row.area_id}:${row.slot}`);
            const preferred = fishNameMap.get(`${row.area_id}:${row.slot}`) || (ovr && ovr.nameEN);
            const nameEN = getFishEnglishName(row.area_id, row.slot, preferred);
            const targetPath = buildStoragePath(row.area_id, row.slot, row.mime_type, nameEN);
            if (row.storage_path === targetPath) {
                skipped++;
                continue;
            }
            try {
                const newPublicUrl = await moveInStorage(config, row.storage_path, targetPath);
                await supabaseRest(config, 'fish_images?on_conflict=area_id,slot', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Prefer: 'resolution=merge-duplicates,return=minimal',
                    },
                    body: JSON.stringify({
                        area_id: row.area_id,
                        slot: row.slot,
                        fish_name: nameEN,
                        mime_type: row.mime_type,
                        storage_path: targetPath,
                        image_url: newPublicUrl,
                        size_bytes: row.size_bytes || 0,
                        updated_at: new Date().toISOString(),
                    }),
                });
                renamed++;
            } catch (err) {
                errors.push(`${row.storage_path} -> ${targetPath}: ${err.message}`);
            }
        }
        return res.json({ ok: true, renamed, skipped, errors });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

app.post('/api/reset', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    try {
        const rows = await supabaseRest(config, 'fish_images?select=storage_path');
        const paths = (rows || []).map(r => r.storage_path).filter(Boolean);
        if (paths.length) await deleteFromStorage(config, paths);

        await Promise.all([
            supabaseRest(config, 'fish_images?area_id=gte.0', { method: 'DELETE' }),
            supabaseRest(config, 'fish_overrides?area_id=gte.0', { method: 'DELETE' }),
            supabaseRest(config, 'fishes?area_id=gte.0', { method: 'DELETE' }),
        ]);

        const seedPayload = buildSeedRows();
        await supabaseRest(config, 'fishes?on_conflict=area_id,slot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify(seedPayload),
        });

        return res.json({ ok: true });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

// ============================================================================
// DADOS EDITÁVEIS DO SITE (varas, iscas, mutações, áreas, halteres, docs...)
// Definição das tabelas em shared/siteSchema.json — mesmas tabelas criadas no supabase_schema.sql
// ============================================================================

function camelToSnake(name) {
    return String(name).replace(/[A-Z]/g, m => `_${m.toLowerCase()}`);
}

function fieldColumn(field) {
    return field.column || camelToSnake(field.name);
}

function coerceForDb(field, value) {
    switch (field.type) {
        case 'int': {
            const n = parseInt(value, 10);
            return Number.isFinite(n) ? n : 0;
        }
        case 'float': {
            const n = Number(value);
            return Number.isFinite(n) ? n : 0;
        }
        case 'bool':
            return value === true || value === 'true' || value === 1;
        case 'list':
            return Array.isArray(value) ? value.map(String) : [];
        case 'numlist':
            return Array.isArray(value) ? value.map(Number).filter(Number.isFinite) : [];
        case 'bignum':
            return String(value ?? '').replace(/[^0-9]/g, '') || '0';
        default:
            return value == null ? '' : String(value);
    }
}

function siteRowToDb(def, row, index) {
    const out = { sort_order: index, updated_at: new Date().toISOString() };
    for (const field of def.fields) {
        out[fieldColumn(field)] = coerceForDb(field, row[field.name]);
    }
    return out;
}

function dbRowToSite(def, row) {
    const out = {};
    for (const field of def.fields) {
        const v = row[fieldColumn(field)];
        out[field.name] = v === null || v === undefined ? (field.type === 'bignum' ? '0' : v) : v;
    }
    return out;
}

function pkFilter(def, value) {
    const pkField = def.fields.find(f => f.name === def.pk);
    return `${fieldColumn(pkField)}=eq.${encodeURIComponent(String(value))}`;
}

app.get('/api/site-data', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) {
        return res.status(503).json({ ok: false, configured: false, error: 'Supabase não configurado.' });
    }
    const datasets = {};
    const missingTables = [];
    const errors = {};
    await Promise.all(
        Object.entries(siteSchema).map(async ([key, def]) => {
            try {
                const rows = await supabaseRest(config, `${def.table}?select=*&order=sort_order.asc`);
                datasets[key] = (rows || []).map(r => dbRowToSite(def, r));
            } catch (err) {
                datasets[key] = null;
                if (err.code === '42P01' || err.code === 'PGRST205') missingTables.push(def.table);
                else errors[key] = err.message;
            }
        })
    );
    return res.json({ ok: true, datasets, missingTables, errors });
});

app.post('/api/site-data/:dataset', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const def = siteSchema[req.params.dataset];
    if (!def) return res.status(404).json({ ok: false, error: 'Dataset desconhecido.' });

    const body = req.body || {};
    const rows = Array.isArray(body.rows) ? body.rows : [];
    const deletedKeys = Array.isArray(body.deletedKeys) ? body.deletedKeys : [];
    const pkField = def.fields.find(f => f.name === def.pk);
    try {
        for (const key of deletedKeys) {
            await supabaseRest(config, `${def.table}?${pkFilter(def, key)}`, { method: 'DELETE' });
        }
        const skippedColumns = [];
        if (rows.length) {
            let payload = rows.map((r, i) => siteRowToDb(def, r, i));
            // Banco ainda sem uma coluna nova do schema (o SQL atualizado não foi rodado):
            // salva o resto e avisa, em vez de falhar o salvamento inteiro.
            for (let attempt = 0; attempt < 8; attempt++) {
                try {
                    await supabaseRest(config, `${def.table}?on_conflict=${fieldColumn(pkField)}`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Prefer: 'resolution=merge-duplicates,return=minimal',
                        },
                        body: JSON.stringify(payload),
                    });
                    break;
                } catch (err) {
                    const m = err.code === 'PGRST204' && /'([^']+)' column/.exec(err.message || '');
                    if (!m || m[1] === fieldColumn(pkField)) throw err;
                    skippedColumns.push(m[1]);
                    payload = payload.map(r => {
                        const { [m[1]]: _drop, ...rest } = r;
                        return rest;
                    });
                }
            }
        }
        return res.json({
            ok: true,
            dataset: req.params.dataset,
            saved: rows.length,
            deleted: deletedKeys.length,
            skippedColumns,
            ...(skippedColumns.length
                ? { warning: `Colunas ainda não existem no banco (rode o supabase_schema.sql): ${skippedColumns.join(', ')}` }
                : {}),
        });
    } catch (err) {
        const missingTable = err.code === '42P01' || err.code === 'PGRST205';
        return res.status(missingTable ? 503 : 500).json({
            ok: false,
            error: missingTable
                ? `Tabela ${def.table} não existe. Rode o supabase_schema.sql no SQL Editor do Supabase.`
                : err.message,
        });
    }
});

app.delete('/api/site-data/:dataset', async (req, res) => {
    const config = getSupabaseConfig();
    if (!config.configured) return res.status(503).json({ ok: false, error: 'Supabase não configurado.' });
    const def = siteSchema[req.params.dataset];
    if (!def) return res.status(404).json({ ok: false, error: 'Dataset desconhecido.' });
    const key = req.query.key;
    if (key === undefined || key === '') return res.status(400).json({ ok: false, error: 'Parâmetro key obrigatório.' });
    try {
        await supabaseRest(config, `${def.table}?${pkFilter(def, key)}`, { method: 'DELETE' });
        return res.json({ ok: true });
    } catch (err) {
        return res.status(500).json({ ok: false, error: err.message });
    }
});

if (require.main === module) {
    const port = Number(process.env.PORT || 3001);
    const distDir = path.join(ROOT, 'dist');
    if (fs.existsSync(distDir)) {
        app.use(express.static(distDir));
        app.get(/.*/, (req, res) => {
            res.sendFile(path.join(distDir, 'index.html'));
        });
    }
    app.listen(port, '127.0.0.1', () => {
        console.log(`Servidor Node rodando em http://127.0.0.1:${port}`);
    });
}

module.exports = app;
