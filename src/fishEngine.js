import { createElement, useEffect, useRef } from 'react';
import initialCatalog from '../shared/catalog.json';

export const RARITIES = [
    'Comum', 'Incomum', 'Raro', 'Épico', 'Lendário', 'Mítico', 'Exótico', 'Divino',
    'Celestial', 'Imortal', 'Etéreo', 'Transcendente', 'Arcano', 'Ancestral', 'Cósmico', 'Onipotente'
];

export const THEMES = ['Real', 'Inventado', 'Pré-histórico', 'Dinossauro/Réptil', 'Mitologia'];
export const STORAGE_KEY = 'roblox_fish_catalog_v4';
export const INITIAL_DATA = initialCatalog;

export const RARITY_GLOW = {
    'Comum': null,
    'Incomum': '#4ade80',
    'Raro': '#3b82f6',
    'Épico': '#a855f7',
    'Lendário': '#f59e0b',
    'Mítico': '#f43f5e',
    'Exótico': '#14b8a6',
    'Divino': '#fde047',
    'Celestial': '#38bdf8',
    'Imortal': '#ef4444',
    'Etéreo': '#67e8f9',
    'Transcendente': '#ffffff',
    'Arcano': '#c084fc',
    'Ancestral': '#d97706',
    'Cósmico': '#e879f9',
    'Onipotente': '#fef08a',
};

export const RARITY_EN = {
    'Comum': 'Common',
    'Incomum': 'Uncommon',
    'Raro': 'Rare',
    'Épico': 'Epic',
    'Lendário': 'Legendary',
    'Mítico': 'Mythical',
    'Exótico': 'Exotic',
    'Divino': 'Divine',
    'Celestial': 'Celestial',
    'Imortal': 'Immortal',
    'Etéreo': 'Ethereal',
    'Transcendente': 'Transcendent',
    'Arcano': 'Arcane',
    'Ancestral': 'Ancient',
    'Cósmico': 'Cosmic',
    'Onipotente': 'Omnipotent',
};

export const RARITY_TEXT_COLORS = {
    'Comum': '#1e293b',
    'Incomum': '#15803d',
    'Raro': '#1d4ed8',
    'Épico': '#7e22ce',
    'Lendário': '#b45309',
    'Mítico': '#be123c',
    'Exótico': '#0f766e',
    'Divino': '#a16207',
    'Celestial': '#0369a1',
    'Imortal': '#b91c1c',
    'Etéreo': '#0e7490',
    'Transcendente': '#475569',
    'Arcano': '#6d28d9',
    'Ancestral': '#9a3412',
    'Cósmico': '#a21caf',
    'Onipotente': '#854d0e',
};

export const AREA_THEMES = [
    ['#86efac', '#34d399', '#e5c07b', '#f43f5e'], // 01 Shallow Waters (mint + sand + starfish)
    ['#bae6fd', '#60a5fa', '#e7c68b', '#78350f'], // 02 Coastal Shore (sky + sand + pier posts)
    ['#fecdd3', '#fb7185', '#f5d0fe', '#f43f5e'], // 03 Coral Reefs (coral pink)
    ['#a7f3d0', '#10b981', '#65a30d', '#3f6212'], // 04 Mangrove
    ['#cbd5e1', '#64748b', '#92400e', '#38bdf8'], // 05 Sunken Shipwreck
    ['#fde68a', '#f59e0b', '#78350f', '#fbbf24'], // 06 Golden Cove
    ['#e0f2fe', '#38bdf8', '#f8fafc', '#0284c7'], // 07 Frozen Glacier
    ['#ddd6fe', '#8b5cf6', '#4c1d95', '#22d3ee'], // 08 Bioluminescent Trench
    ['#fed7aa', '#f97316', '#451a03', '#ef4444'], // 09 Volcanic Vent
    ['#a5f3fc', '#06b6d4', '#cffafe', '#0f766e'], // 10 Crystal Cavern
    ['#fde047', '#eab308', '#ca8a04', '#fef08a'], // 11 Sunken Temple
    ['#c7d2fe', '#6366f1', '#312e81', '#38bdf8'], // 12 Twilight Reef
    ['#fbcfe8', '#ec4899', '#831843', '#fde047'], // 13 Candy Lagoon
    ['#94a3b8', '#334155', '#1e293b', '#f97316'], // 14 Abyssal Zone
    ['#99f6e4', '#14b8a6', '#134e4a', '#67e8f9'], // 15 Emerald Rift
    ['#fecaca', '#ef4444', '#7f1d1d', '#fbbf24'], // 16 Blood Tide
    ['#e9d5ff', '#a855f7', '#581c87', '#f0abfc'], // 17 Arcane Whirlpool
    ['#fef08a', '#facc15', '#713f12', '#38bdf8'], // 18 Solar Oasis
    ['#bae6fd', '#0ea5e9', '#f8fafc', '#fde047'], // 19 Skyfall Sea
    ['#fca5a5', '#dc2626', '#18181b', '#f97316'], // 20 Infernal Caldera
    ['#c4b5fd', '#7c3aed', '#1e1b4b', '#e879f9'], // 21 Void Nebula
    ['#fef08a', '#f59e0b', '#0f172a', '#e879f9'], // 22 Architect's Horizon
];

export const SUPABASE_SQL_SCHEMA = `-- 1. Tabela principal com TODAS as informações de cada peixe
CREATE TABLE IF NOT EXISTS public.fishes (
    area_id INTEGER NOT NULL,
    slot TEXT NOT NULL,
    name_pt TEXT NOT NULL,
    name_en TEXT NOT NULL,
    rarity TEXT NOT NULL DEFAULT 'Comum',
    theme TEXT NOT NULL DEFAULT 'Real',
    description TEXT NOT NULL DEFAULT '',
    blueprint TEXT,
    translucent BOOLEAN NOT NULL DEFAULT false,
    override_archetype TEXT,
    override_color1 TEXT,
    override_color2 TEXT,
    is_custom BOOLEAN NOT NULL DEFAULT false,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (area_id, slot)
);

-- 2. Tabela de metadados e links das imagens salvas no bucket 'fish-images'
CREATE TABLE IF NOT EXISTS public.fish_images (
    area_id INTEGER NOT NULL,
    slot TEXT NOT NULL,
    fish_name TEXT NOT NULL DEFAULT '',
    mime_type TEXT NOT NULL DEFAULT 'image/png',
    storage_path TEXT,
    image_url TEXT NOT NULL DEFAULT '',
    size_bytes INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (area_id, slot)
);

ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS fish_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS mime_type TEXT NOT NULL DEFAULT 'image/png';
ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS storage_path TEXT;
ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';
ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS size_bytes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.fish_images ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- 3. Tabela auxiliar de overrides (compatibilidade)
CREATE TABLE IF NOT EXISTS public.fish_overrides (
    area_id INTEGER NOT NULL,
    slot TEXT NOT NULL,
    data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (area_id, slot)
);

CREATE INDEX IF NOT EXISTS idx_fishes_area_slot ON public.fishes (area_id, slot);
CREATE INDEX IF NOT EXISTS idx_fish_images_updated_at ON public.fish_images (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_fish_overrides_updated_at ON public.fish_overrides (updated_at DESC);

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.fishes, public.fish_images, public.fish_overrides TO anon, authenticated, service_role;

ALTER TABLE public.fishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fish_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fish_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública de peixes" ON public.fishes;
CREATE POLICY "Permitir leitura pública de peixes" ON public.fishes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir escrita de peixes" ON public.fishes;
CREATE POLICY "Permitir escrita de peixes" ON public.fishes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leitura pública de imagens" ON public.fish_images;
CREATE POLICY "Permitir leitura pública de imagens" ON public.fish_images FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir escrita de imagens" ON public.fish_images;
CREATE POLICY "Permitir escrita de imagens" ON public.fish_images FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leitura pública de overrides" ON public.fish_overrides;
CREATE POLICY "Permitir leitura pública de overrides" ON public.fish_overrides FOR SELECT USING (true);
DROP POLICY IF EXISTS "Permitir escrita de overrides" ON public.fish_overrides;
CREATE POLICY "Permitir escrita de overrides" ON public.fish_overrides FOR ALL USING (true) WITH CHECK (true);

-- 4. Bucket público no Storage para salvar todas as imagens com nome em inglês
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('fish-images', 'fish-images', true, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Leitura pública fish-images" ON storage.objects;
CREATE POLICY "Leitura pública fish-images" ON storage.objects FOR SELECT USING (bucket_id = 'fish-images');
DROP POLICY IF EXISTS "Upload fish-images" ON storage.objects;
CREATE POLICY "Upload fish-images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'fish-images');
DROP POLICY IF EXISTS "Atualizar fish-images" ON storage.objects;
CREATE POLICY "Atualizar fish-images" ON storage.objects FOR UPDATE USING (bucket_id = 'fish-images') WITH CHECK (bucket_id = 'fish-images');
DROP POLICY IF EXISTS "Remover fish-images" ON storage.objects;
CREATE POLICY "Remover fish-images" ON storage.objects FOR DELETE USING (bucket_id = 'fish-images');`;

// =========================================================================
// MOTOR DE RENDERIZAÇÃO 3D ISOMÉTRICO ROBLOX STUD LOW-POLY
// =========================================================================
export function shadeHex(hex, percent) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min(255, Math.max(0, (num >> 16) + amt));
    const G = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amt));
    const B = Math.min(255, Math.max(0, (num & 0x0000FF) + amt));
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
}

export function extractFishPalette(fish) {
    if (fish.overrideColor1 && fish.overrideColor2) {
        return [fish.overrideColor1, fish.overrideColor2, shadeHex(fish.overrideColor1, 30)];
    }
    if (fish.blueprint === 'sardine') return ['#9BB4C9', '#67D4E8', '#C7D8E6'];
    if (fish.blueprint === 'clownfish') return ['#F26419', '#FFFFFF', '#2B1D16'];
    if (fish.blueprint === 'bluetang') return ['#1D63DC', '#F5E027', '#1B2028'];
    if (fish.blueprint === 'pufferfish') return ['#EAD174', '#F4F1E6', '#FACC15'];
    if (fish.blueprint === 'lionfish') return ['#C93026', '#F5EFE6', '#5C1B16'];
    if (fish.blueprint === 'jellycube') return ['#9CE052', '#5BA829', '#CCF59E'];
    if (fish.blueprint === 'trilobite') return ['#D8B98A', '#B88754', '#EFE0C4'];
    if (fish.blueprint === 'seahorse_a1') return ['#24B8DC', '#F7FAFC', '#7BE3FA'];
    if (fish.blueprint === 'chalice_fish') return ['#F59E0B', '#DC2626', '#FEF08A'];
    if (fish.blueprint === 'livyatan') return ['#1E293B', '#F97316', '#F1F5F9'];
    if (fish.blueprint === 'nereus') return ['#0D9488', '#22D3EE', '#F8FAFC'];
    if (fish.blueprint === 'sea_pegasus') return ['#F8FAFC', '#F472B6', '#FACC15'];
    if (fish.blueprint === 'cathedral_whale') return ['#CBD5E1', '#6366F1', '#EAB308'];
    if (fish.blueprint === 'halo_plesio') return ['#06B6D4', '#FDE047', '#FEFCE8'];
    if (fish.blueprint === 'aegir') return ['#1E293B', '#38BDF8', '#D97706'];
    if (fish.blueprint === 'bahamut') return ['#3B1D6E', '#67E8F9', '#FBBF24'];

    const t = (fish.namePT + ' ' + fish.desc).toLowerCase();
    const palette = [];
    const rules = [
        [/laranja|magma|lava|âmbar/, '#f97316'],
        [/azul-royal|azul-cobalto|safira|índigo/, '#2563eb'],
        [/azul-claro|azul-clara|ciano|turquesa|azul-água|gelo|celeste/, '#38bdf8'],
        [/azul-escuro|azul-marinho|azul-noite|ardósia|petróleo/, '#1e3a8a'],
        [/azul/, '#3b82f6'],
        [/vermelho|escarlate|rubi|sangue/, '#ef4444'],
        [/verde-limão|neon|esmeralda|jade/, '#22c55e'],
        [/verde-oliva|musgo|verde-escuro|alga/, '#15803d'],
        [/verde/, '#16a34a'],
        [/amarelo|ouro|dourado|sol|creme/, '#facc15'],
        [/roxo|violeta|púrpura|lilás|magenta/, '#9333ea'],
        [/rosa|pastel|chiclete/, '#f472b6'],
        [/preto|negro|obsidiana|carvão|sombra|trevas|buraco-negro/, '#1e293b'],
        [/branco|marfim|pérola|neve|cristal|diamante|platina/, '#f8fafc'],
        [/cinza|prata|prateado|aço|metálico|titânio|pedra|fóssil|rocha/, '#94a3b8'],
        [/marrom|bronze|areia|madeira|tronco|peluda/, '#92400e'],
    ];
    for (const [regex, hex] of rules) {
        if (regex.test(t) && !palette.includes(hex)) palette.push(hex);
    }
    if (palette.length === 0) palette.push('#3b82f6', '#facc15', '#f8fafc');
    if (palette.length === 1) palette.push(shadeHex(palette[0], 25), shadeHex(palette[0], -25));
    if (palette.length === 2) palette.push('#f8fafc');
    return palette;
}

export function detectFishArchetype(fish) {
    if (fish.overrideArchetype && fish.overrideArchetype !== 'auto') return fish.overrideArchetype;
    if (fish.blueprint) return fish.blueprint;
    const s = (fish.namePT + ' ' + fish.nameEN + ' ' + fish.desc).toLowerCase();
    if (/baiacu|puffer|cubo|cofre|gelatina|buraco-negro|lâmpada/.test(s)) return 'cube';
    if (/peixe-leão|lionfish/.test(s)) return 'lionfish';
    if (/trilobita|trilobite/.test(s)) return 'trilobite';
    if (/tubarão|shark|megalodon|helicoprion|cretoxyrhina|stethacanthus|hibodo|xiphactinus|dunkleosteus/.test(s)) return 'shark';
    if (/baleia|whale|cachalote|basilosaurus|livyatan|leedsichthys/.test(s)) return 'whale';
    if (/polvo|octopus|kraken|lula|squid|cthulhu|arquimago/.test(s)) return 'octopus';
    if (/arraia|ray|jamanta/.test(s)) return 'ray';
    if (/tartaruga|turtle|arquelão|archelon|aspidochelone|kappa/.test(s)) return 'turtle';
    if (/espinossauro|spinosaurus|dinossauro|tiranossauro|rex|pliossauro|mosassauro|ictiossauro|plesiossauro|elasmossauro|notossauro|kronossauro|liopleurodon|titanossauro|sarcosuchus|deinosuchus|purussaurus|dakosaurus|metriorhynchus/.test(s)) return 'dino';
    if (/enguia|eel|serpente|dragão|dragon|leviatã|leviathan|wyrm|hydra|hidra|ouroboros|jormungandr|jörmungandr|quetzalcoatl|titanoboa|ryujin|bakunawa|tiamat|yamata/.test(s)) return 'serpent';
    if (/caranguejo|crab|eurypterus|jaekelopterus|anomalocaris|escorpião/.test(s)) return 'crab';
    if (/água-viva|jellyfish|caravela/.test(s)) return 'jellyfish';
    if (/amonite|ammonite|nautilus|concha|shell|cameroceras/.test(s)) return 'shell';
    if (/cavalo|hipocampo|hippocampus|kelpie|pégaso|pegasus|capricórnio/.test(s)) return 'seahorse';
    if (/anjo|serafim|seraph|deusa|sedna|poseidon|nereu|tritão|sereia|nereida|rusalka|golem|atlas|cronos|caos|nyx|hecate|hécate|circe|aegir|caronte|umibozu|davy/.test(s)) return 'deity';
    return 'fish';
}

function drawIsoVoxel(ctx, x, y, w, h, d, color, studs = true, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const topColor = shadeHex(color, 24);
    const sideColor = shadeHex(color, -22);
    const dx = d * 0.85;
    const dy = d * 0.55;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dx, y - dy);
    ctx.lineTo(x + w + dx, y - dy);
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + dx, y - dy);
    ctx.lineTo(x + w + dx, y + h - dy);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x, y, w, h);

    if (studs) {
        const step = 10;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
        for (let sx = x + 3.5; sx <= x + w - 6.5; sx += step) {
            for (let sy = y + 3.5; sy <= y + h - 6.5; sy += step) {
                ctx.fillRect(sx, sy, 4.5, 4.5);
                ctx.strokeRect(sx, sy, 4.5, 4.5);
            }
        }
        if (d >= 6) {
            ctx.fillStyle = shadeHex(color, 36);
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
            for (let sx = x + 4; sx <= x + w - 6; sx += step) {
                const topX = sx + dx * 0.42;
                const topY = y - dy * 0.55;
                ctx.fillRect(topX, topY - 1.5, 4.8, 3.2);
                ctx.strokeRect(topX, topY - 1.5, 4.8, 3.2);
            }
        }
    }
    ctx.restore();
}

function drawSquareRobloxEye(ctx, x, y, size = 15) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, size, size);
    const pupil = Math.round(size * 0.62);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + 1.5, y + (size - pupil) / 2, pupil, pupil);
    const glint = Math.max(2.5, Math.round(size * 0.24));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 2.5, y + (size - pupil) / 2 + 1.5, glint, glint);
    ctx.restore();
}

function drawFierceRobloxEye(ctx, x, y, size = 14, glowColor = '#f97316') {
    ctx.save();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x - 1, y - 1, size + 2, size * 0.78 + 2);
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 8;
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x + size, y + size * 0.28);
    ctx.lineTo(x + size * 0.85, y + size * 0.74);
    ctx.lineTo(x + size * 0.12, y + size * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + size * 0.34, y + size * 0.26, Math.max(2.5, size * 0.24), Math.max(2.5, size * 0.26));
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 1);
    ctx.lineTo(x + size + 2, y + size * 0.24);
    ctx.lineTo(x + size + 2, y + size * 0.06);
    ctx.lineTo(x - 2, y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function hashFishSeed(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = ((h << 5) - h) + str.charCodeAt(i);
        h |= 0;
    }
    return Math.abs(h);
}

function renderBlueprint(ctx, type, fish) {
    const [c1, c2, c3] = extractFishPalette(fish);
    if (type === 'sardine') {
        drawIsoVoxel(ctx, 114, 52, 16, 18, 6, c1, false);
        drawIsoVoxel(ctx, 114, 78, 16, 18, 6, c1, false);
        drawIsoVoxel(ctx, 64, 42, 22, 14, 6, c3, false);
        drawIsoVoxel(ctx, 22, 56, 94, 34, 16, c1, true);
        drawIsoVoxel(ctx, 14, 64, 8, 16, 14, c3, false);
        drawIsoVoxel(ctx, 44, 72, 66, 7, 17, c2, false);
        ctx.fillStyle = '#1e3a8a';
        for (let p = 0; p < 4; p++) ctx.fillRect(52 + p * 12, 65, 5, 5);
        drawIsoVoxel(ctx, 56, 78, 22, 14, 19, c3, true);
        drawSquareRobloxEye(ctx, 27, 61, 13);
        return true;
    }
    if (type === 'clownfish') {
        drawIsoVoxel(ctx, 110, 52, 20, 42, 7, c1, true);
        drawIsoVoxel(ctx, 54, 34, 32, 16, 8, c1, true);
        drawIsoVoxel(ctx, 26, 48, 86, 48, 18, c1, true);
        [44, 70, 96].forEach((bx, idx) => {
            const bw = idx === 2 ? 10 : 12;
            drawIsoVoxel(ctx, bx - 2, 48, bw + 4, 48, 19, c3, false);
            drawIsoVoxel(ctx, bx, 48, bw, 48, 19, c2, false);
        });
        drawIsoVoxel(ctx, 18, 68, 8, 14, 14, c1, false);
        drawIsoVoxel(ctx, 58, 76, 20, 16, 21, c1, true);
        drawSquareRobloxEye(ctx, 30, 56, 13);
        return true;
    }
    if (type === 'bluetang') {
        drawIsoVoxel(ctx, 112, 52, 20, 42, 7, c2, false);
        drawIsoVoxel(ctx, 48, 36, 46, 12, 8, c1, true);
        drawIsoVoxel(ctx, 52, 94, 42, 10, 8, c1, true);
        drawIsoVoxel(ctx, 24, 46, 90, 50, 18, c1, true);
        drawIsoVoxel(ctx, 46, 54, 52, 14, 19, c3, false);
        drawIsoVoxel(ctx, 64, 68, 36, 12, 19, c3, false);
        drawIsoVoxel(ctx, 52, 74, 22, 16, 21, c2, true);
        drawSquareRobloxEye(ctx, 30, 56, 13);
        return true;
    }
    if (type === 'pufferfish') {
        drawIsoVoxel(ctx, 66, 26, 10, 14, 8, c3, false);
        drawIsoVoxel(ctx, 44, 30, 8, 12, 8, c3, false);
        drawIsoVoxel(ctx, 90, 30, 8, 12, 8, c3, false);
        drawIsoVoxel(ctx, 112, 62, 16, 20, 8, c3, false);
        drawIsoVoxel(ctx, 34, 40, 76, 32, 24, c1, true);
        drawIsoVoxel(ctx, 34, 72, 76, 30, 24, c2, false);
        drawIsoVoxel(ctx, 24, 56, 10, 8, 12, c3, false);
        drawIsoVoxel(ctx, 110, 54, 10, 8, 12, c3, false);
        drawIsoVoxel(ctx, 54, 74, 16, 10, 25, '#d97706', false);
        drawIsoVoxel(ctx, 84, 72, 18, 14, 26, c3, true);
        drawSquareRobloxEye(ctx, 40, 52, 13);
        drawSquareRobloxEye(ctx, 68, 52, 13);
        return true;
    }
    if (type === 'lionfish') {
        for (let i = 0; i < 6; i++) {
            const col = i % 2 === 0 ? c1 : c2;
            drawIsoVoxel(ctx, 38 + i * 13, 24 + (i % 2) * 4, 6, 24, 6, col, false);
            drawIsoVoxel(ctx, 42 + i * 12, 92, 6, 22, 6, col, false);
        }
        drawIsoVoxel(ctx, 112, 48, 22, 46, 6, c2, false);
        drawIsoVoxel(ctx, 28, 46, 84, 48, 18, c2, true);
        [34, 54, 74, 94].forEach(sx => drawIsoVoxel(ctx, sx, 46, 11, 48, 19, c1, true));
        drawIsoVoxel(ctx, 56, 68, 26, 22, 21, c1, true);
        drawSquareRobloxEye(ctx, 32, 54, 13);
        return true;
    }
    if (type === 'jellycube') {
        drawIsoVoxel(ctx, 50, 54, 42, 34, 14, c2, false, 0.9);
        drawIsoVoxel(ctx, 44, 46, 10, 10, 14, c3, false, 0.95);
        drawIsoVoxel(ctx, 82, 62, 8, 8, 14, c3, false, 0.95);
        drawIsoVoxel(ctx, 34, 38, 76, 64, 24, c1, true, 0.72);
        drawIsoVoxel(ctx, 20, 66, 14, 16, 12, c3, false, 0.78);
        drawIsoVoxel(ctx, 110, 66, 16, 18, 12, c3, false, 0.78);
        ctx.fillStyle = '#14532d';
        ctx.fillRect(52, 80, 22, 5);
        ctx.fillRect(48, 76, 5, 5);
        ctx.fillRect(73, 76, 5, 5);
        drawSquareRobloxEye(ctx, 42, 52, 13);
        drawSquareRobloxEye(ctx, 70, 52, 13);
        return true;
    }
    if (type === 'trilobite') {
        drawIsoVoxel(ctx, 22, 46, 14, 5, 6, c2, false);
        drawIsoVoxel(ctx, 22, 88, 14, 5, 6, c2, false);
        for (let l = 0; l < 5; l++) {
            drawIsoVoxel(ctx, 48 + l * 13, 36, 6, 8, 6, c2, false);
            drawIsoVoxel(ctx, 48 + l * 13, 96, 6, 8, 6, c2, false);
        }
        drawIsoVoxel(ctx, 32, 44, 24, 52, 14, c1, true);
        [56, 70, 84, 98].forEach((px, idx) => {
            drawIsoVoxel(ctx, px, 46 + idx, 14, 48 - idx * 2, 13, idx % 2 === 0 ? c2 : c1, true);
        });
        drawIsoVoxel(ctx, 112, 54, 16, 32, 10, c3, true);
        drawSquareRobloxEye(ctx, 36, 48, 10);
        drawSquareRobloxEye(ctx, 36, 82, 10);
        return true;
    }
    if (type === 'seahorse_a1') {
        drawIsoVoxel(ctx, 84, 28, 12, 14, 7, c2, false);
        drawIsoVoxel(ctx, 88, 44, 14, 18, 7, c2, false);
        drawIsoVoxel(ctx, 90, 64, 12, 16, 7, c2, false);
        drawIsoVoxel(ctx, 54, 24, 30, 22, 14, c1, true);
        drawIsoVoxel(ctx, 32, 32, 22, 10, 10, c1, false);
        drawIsoVoxel(ctx, 62, 46, 20, 16, 12, c1, true);
        drawIsoVoxel(ctx, 56, 60, 30, 28, 15, c1, true);
        drawIsoVoxel(ctx, 62, 88, 22, 16, 12, c1, true);
        drawIsoVoxel(ctx, 48, 96, 20, 12, 10, c3, false);
        drawSquareRobloxEye(ctx, 58, 28, 12);
        return true;
    }
    if (type === 'chalice_fish') {
        drawIsoVoxel(ctx, 112, 54, 24, 44, 8, c1, true);
        drawIsoVoxel(ctx, 118, 60, 14, 32, 8, c3, false);
        drawIsoVoxel(ctx, 56, 34, 8, 16, 6, c1, false);
        drawIsoVoxel(ctx, 70, 28, 10, 22, 6, c3, false);
        drawIsoVoxel(ctx, 86, 34, 8, 16, 6, c1, false);
        drawIsoVoxel(ctx, 36, 50, 76, 52, 20, c1, true);
        drawIsoVoxel(ctx, 48, 56, 52, 40, 20, shadeHex(c1, 14), true);
        drawIsoVoxel(ctx, 68, 68, 14, 14, 21, c2, false);
        drawIsoVoxel(ctx, 52, 71, 9, 9, 21, '#10B981', false);
        drawIsoVoxel(ctx, 88, 71, 9, 9, 21, '#10B981', false);
        drawIsoVoxel(ctx, 18, 66, 18, 22, 14, c3, false);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        ctx.beginPath();
        ctx.moveTo(18, 70); ctx.lineTo(4, 58); ctx.lineTo(4, 96); ctx.lineTo(18, 84);
        ctx.closePath();
        ctx.fill();
        drawIsoVoxel(ctx, 64, 86, 26, 12, 12, c3, true);
        drawFierceRobloxEye(ctx, 39, 58, 14, '#fef08a');
        return true;
    }
    if (type === 'livyatan') {
        drawIsoVoxel(ctx, 120, 62, 20, 32, 10, c1, true);
        drawIsoVoxel(ctx, 78, 44, 18, 14, 8, c1, false);
        drawIsoVoxel(ctx, 18, 48, 102, 34, 22, c1, true);
        drawIsoVoxel(ctx, 56, 62, 54, 6, 22, c2, false);
        drawIsoVoxel(ctx, 22, 92, 92, 14, 20, c3, true);
        ctx.fillStyle = '#f8fafc';
        for (let t = 0; t < 6; t++) ctx.fillRect(24 + t * 9, 82, 5, 11);
        drawIsoVoxel(ctx, 68, 86, 26, 14, 14, shadeHex(c1, -12), true);
        drawFierceRobloxEye(ctx, 44, 58, 14, '#f97316');
        return true;
    }
    if (type === 'nereus') {
        drawIsoVoxel(ctx, 66, 92, 34, 22, 14, c1, true);
        drawIsoVoxel(ctx, 96, 86, 26, 22, 12, c1, true);
        drawIsoVoxel(ctx, 116, 72, 18, 28, 8, c2, false);
        drawIsoVoxel(ctx, 54, 52, 36, 40, 16, c3, true);
        drawIsoVoxel(ctx, 44, 52, 14, 16, 14, c1, true);
        drawIsoVoxel(ctx, 86, 52, 14, 16, 14, c1, true);
        drawIsoVoxel(ctx, 58, 28, 28, 24, 14, c3, true);
        drawIsoVoxel(ctx, 56, 20, 32, 8, 14, c2, false);
        drawIsoVoxel(ctx, 60, 44, 24, 26, 15, '#e0f2fe', false);
        drawIsoVoxel(ctx, 32, 30, 6, 86, 6, '#e2e8f0', false);
        drawIsoVoxel(ctx, 26, 18, 18, 18, 8, c2, false);
        drawFierceRobloxEye(ctx, 61, 34, 10, '#22d3ee');
        drawFierceRobloxEye(ctx, 74, 34, 10, '#22d3ee');
        return true;
    }
    if (type === 'sea_pegasus') {
        drawIsoVoxel(ctx, 78, 24, 46, 12, 8, c2, true);
        drawIsoVoxel(ctx, 84, 36, 42, 12, 8, shadeHex(c2, 18), true);
        drawIsoVoxel(ctx, 82, 48, 34, 11, 8, c1, true);
        drawIsoVoxel(ctx, 74, 88, 28, 18, 12, c1, true);
        drawIsoVoxel(ctx, 94, 98, 22, 16, 10, c2, false);
        drawIsoVoxel(ctx, 54, 62, 34, 28, 15, c1, true);
        drawIsoVoxel(ctx, 50, 38, 22, 26, 13, c1, true);
        drawIsoVoxel(ctx, 32, 34, 28, 16, 12, c1, true);
        drawIsoVoxel(ctx, 42, 18, 7, 16, 6, c3, false);
        drawIsoVoxel(ctx, 30, 64, 22, 9, 8, c1, false);
        drawIsoVoxel(ctx, 32, 78, 22, 9, 8, c3, false);
        drawFierceRobloxEye(ctx, 44, 38, 11, '#f472b6');
        return true;
    }
    if (type === 'cathedral_whale') {
        drawIsoVoxel(ctx, 122, 74, 18, 24, 9, c1, true);
        drawIsoVoxel(ctx, 22, 66, 100, 34, 22, c1, true);
        drawIsoVoxel(ctx, 26, 98, 92, 12, 22, c3, false);
        drawIsoVoxel(ctx, 46, 42, 54, 24, 16, '#f8fafc', true);
        drawIsoVoxel(ctx, 64, 22, 18, 22, 12, '#f8fafc', true);
        drawIsoVoxel(ctx, 50, 30, 6, 12, 6, c3, false);
        drawIsoVoxel(ctx, 70, 12, 6, 10, 6, c3, false);
        drawIsoVoxel(ctx, 90, 30, 6, 12, 6, c3, false);
        ['#ec4899', '#38bdf8', '#facc15', '#a855f7'].forEach((col, v) => {
            drawIsoVoxel(ctx, 50 + v * 12, 48, 8, 14, 17, col, false);
        });
        drawIsoVoxel(ctx, 66, 78, 24, 12, 14, c3, true);
        drawFierceRobloxEye(ctx, 36, 76, 13, '#fde047');
        return true;
    }
    if (type === 'halo_plesio') {
        ctx.strokeStyle = c2;
        ctx.lineWidth = 3;
        ctx.strokeRect(24, 16, 34, 9);
        ctx.strokeRect(34, 44, 32, 9);
        ctx.strokeRect(102, 58, 26, 9);
        drawIsoVoxel(ctx, 106, 74, 28, 14, 10, c1, true);
        drawIsoVoxel(ctx, 54, 68, 54, 26, 18, c1, true);
        drawIsoVoxel(ctx, 58, 92, 46, 9, 18, c3, false);
        drawIsoVoxel(ctx, 44, 42, 16, 32, 12, c1, true);
        drawIsoVoxel(ctx, 26, 28, 26, 15, 11, c1, true);
        drawIsoVoxel(ctx, 62, 88, 22, 18, 12, c3, true);
        drawIsoVoxel(ctx, 92, 86, 18, 15, 10, c3, true);
        drawFierceRobloxEye(ctx, 32, 32, 11, '#fde047');
        return true;
    }
    if (type === 'aegir') {
        drawIsoVoxel(ctx, 66, 94, 34, 20, 14, c1, true);
        drawIsoVoxel(ctx, 96, 86, 24, 20, 12, c3, true);
        drawIsoVoxel(ctx, 50, 50, 42, 44, 18, c1, true);
        drawIsoVoxel(ctx, 56, 56, 30, 26, 19, c3, true);
        drawIsoVoxel(ctx, 38, 48, 14, 18, 15, c3, true);
        drawIsoVoxel(ctx, 90, 48, 14, 18, 15, c3, true);
        drawIsoVoxel(ctx, 56, 24, 30, 24, 15, c1, true);
        drawIsoVoxel(ctx, 46, 16, 10, 14, 8, c3, false);
        drawIsoVoxel(ctx, 86, 16, 10, 14, 8, c3, false);
        drawIsoVoxel(ctx, 60, 44, 22, 22, 16, '#cbd5e1', false);
        drawIsoVoxel(ctx, 28, 28, 6, 86, 6, c3, false);
        drawIsoVoxel(ctx, 16, 26, 26, 20, 8, c2, false);
        drawFierceRobloxEye(ctx, 60, 32, 10, '#38bdf8');
        drawFierceRobloxEye(ctx, 73, 32, 10, '#38bdf8');
        return true;
    }
    if (type === 'bahamut') {
        drawIsoVoxel(ctx, 54, 18, 44, 14, 8, c2, true, 0.85);
        drawIsoVoxel(ctx, 68, 32, 40, 14, 8, shadeHex(c2, 20), true, 0.9);
        drawIsoVoxel(ctx, 62, 92, 36, 16, 8, c2, true, 0.85);
        drawIsoVoxel(ctx, 108, 44, 26, 16, 8, c1, true);
        drawIsoVoxel(ctx, 108, 76, 26, 16, 8, c1, true);
        drawIsoVoxel(ctx, 24, 48, 86, 40, 20, c1, true);
        drawIsoVoxel(ctx, 36, 36, 18, 12, 8, c3, false);
        ctx.fillStyle = '#fef08a';
        [[46, 60], [64, 56], [80, 66], [94, 58], [58, 74], [76, 78]].forEach(([sx, sy]) => ctx.fillRect(sx, sy, 4, 4));
        ctx.strokeStyle = c3;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(48, 42, 42, 52);
        drawFierceRobloxEye(ctx, 32, 56, 14, '#fef08a');
        return true;
    }
    return false;
}

export function renderProceduralFish(canvas, fish) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(W / 150, H / 140);

    const type = detectFishArchetype(fish);
    const [c1, c2, c3] = extractFishPalette(fish);
    const glow = RARITY_GLOW[fish.rarity];
    const fierce = !['Comum', 'Incomum', 'Raro'].includes(fish.rarity);
    const seed = hashFishSeed(fish.namePT + fish.nameEN);
    const alpha = fish.translucent || fish.rarity === 'Etéreo' ? 0.78 : 1;

    if (glow) {
        ctx.save();
        const grad = ctx.createRadialGradient(75, 70, 12, 75, 70, 64);
        grad.addColorStop(0, glow + '55');
        grad.addColorStop(0.65, glow + '18');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 150, 140);
        ctx.fillStyle = glow;
        for (let p = 0; p < 6; p++) {
            ctx.fillRect(14 + ((seed + p * 37) % 120), 14 + ((seed + p * 53) % 110), 3.5, 3.5);
        }
        ctx.restore();
    }

    if (renderBlueprint(ctx, type, fish)) {
        ctx.restore();
        return;
    }

    const drawEye = (ex, ey, sz = 13) => {
        if (fierce) drawFierceRobloxEye(ctx, ex, ey, sz, glow || '#facc15');
        else drawSquareRobloxEye(ctx, ex, ey, sz);
    };

    if (type === 'cube') {
        drawIsoVoxel(ctx, 112, 58, 16, 26, 8, c2, false, alpha);
        drawIsoVoxel(ctx, 56, 28, 28, 12, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 34, 40, 78, 62, 24, c1, true, alpha);
        drawIsoVoxel(ctx, 48, 52, 48, 38, 25, c2, false, alpha);
        drawIsoVoxel(ctx, 64, 74, 22, 14, 26, c3, true, alpha);
        drawEye(40, 52, 13);
        drawEye(68, 52, 13);
    } else if (type === 'shark') {
        drawIsoVoxel(ctx, 114, 44, 18, 24, 8, c1, true, alpha);
        drawIsoVoxel(ctx, 114, 74, 16, 18, 8, c1, true, alpha);
        drawIsoVoxel(ctx, 62, 28, 22, 22, 8, c1, true, alpha);
        drawIsoVoxel(ctx, 18, 50, 98, 28, 20, c1, true, alpha);
        drawIsoVoxel(ctx, 26, 78, 86, 12, 20, c3, false, alpha);
        ctx.fillStyle = '#ffffff';
        for (let t = 0; t < 4; t++) ctx.fillRect(22 + t * 7, 74, 4, 6);
        drawIsoVoxel(ctx, 62, 74, 24, 18, 14, c2, true, alpha);
        drawEye(34, 56, 13);
    } else if (type === 'whale') {
        drawIsoVoxel(ctx, 118, 60, 20, 28, 10, c1, true, alpha);
        drawIsoVoxel(ctx, 20, 46, 100, 38, 22, c1, true, alpha);
        drawIsoVoxel(ctx, 24, 84, 92, 14, 22, c3, false, alpha);
        drawIsoVoxel(ctx, 48, 34, 16, 12, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 72, 30, 18, 16, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 64, 78, 26, 16, 16, c2, true, alpha);
        drawEye(36, 62, 13);
    } else if (type === 'octopus') {
        for (let t = 0; t < 4; t++) {
            drawIsoVoxel(ctx, 34 + t * 20, 78, 14, 28 + (t % 2) * 8, 10, t % 2 === 0 ? c1 : c2, true, alpha);
        }
        drawIsoVoxel(ctx, 36, 30, 72, 50, 22, c1, true, alpha);
        drawIsoVoxel(ctx, 48, 22, 48, 10, 18, c2, true, alpha);
        drawEye(46, 52, 13);
        drawEye(76, 52, 13);
    } else if (type === 'ray') {
        drawIsoVoxel(ctx, 110, 68, 30, 8, 8, c2, false, alpha);
        drawIsoVoxel(ctx, 44, 34, 50, 18, 12, c2, true, alpha);
        drawIsoVoxel(ctx, 24, 52, 88, 34, 20, c1, true, alpha);
        drawIsoVoxel(ctx, 44, 86, 50, 18, 12, c2, true, alpha);
        drawEye(36, 58, 12);
        drawEye(36, 72, 12);
    } else if (type === 'turtle') {
        drawIsoVoxel(ctx, 48, 88, 20, 16, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 88, 86, 18, 14, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 42, 44, 68, 42, 22, c1, true, alpha);
        drawIsoVoxel(ctx, 52, 34, 48, 12, 18, c2, true, alpha);
        drawIsoVoxel(ctx, 20, 58, 24, 20, 14, c3, true, alpha);
        drawEye(24, 62, 11);
    } else if (type === 'dino') {
        drawIsoVoxel(ctx, 106, 62, 28, 18, 10, c1, true, alpha);
        for (let s = 0; s < 4; s++) {
            drawIsoVoxel(ctx, 52 + s * 13, 32 + (s % 2) * 4, 10, 20, 8, c2, false, alpha);
        }
        drawIsoVoxel(ctx, 46, 52, 62, 34, 18, c1, true, alpha);
        drawIsoVoxel(ctx, 36, 38, 18, 24, 14, c1, true, alpha);
        drawIsoVoxel(ctx, 18, 34, 28, 18, 14, c1, true, alpha);
        drawIsoVoxel(ctx, 56, 84, 18, 18, 12, c3, true, alpha);
        drawIsoVoxel(ctx, 86, 84, 18, 18, 12, c3, true, alpha);
        drawEye(24, 38, 11);
    } else if (type === 'serpent') {
        drawIsoVoxel(ctx, 22, 42, 32, 26, 16, c1, true, alpha);
        drawIsoVoxel(ctx, 46, 56, 28, 28, 16, c2, true, alpha);
        drawIsoVoxel(ctx, 68, 42, 28, 28, 16, c1, true, alpha);
        drawIsoVoxel(ctx, 90, 58, 26, 26, 14, c2, true, alpha);
        drawIsoVoxel(ctx, 112, 48, 22, 22, 10, c3, false, alpha);
        drawIsoVoxel(ctx, 30, 28, 10, 14, 8, c3, false, alpha);
        drawEye(26, 48, 12);
    } else if (type === 'crab') {
        drawIsoVoxel(ctx, 22, 44, 18, 16, 10, c2, true, alpha);
        drawIsoVoxel(ctx, 22, 78, 18, 16, 10, c2, true, alpha);
        for (let l = 0; l < 3; l++) {
            drawIsoVoxel(ctx, 50 + l * 18, 34, 8, 12, 8, c2, false, alpha);
            drawIsoVoxel(ctx, 50 + l * 18, 92, 8, 12, 8, c2, false, alpha);
        }
        drawIsoVoxel(ctx, 40, 44, 66, 48, 20, c1, true, alpha);
        drawIsoVoxel(ctx, 54, 54, 38, 28, 21, c3, true, alpha);
        drawEye(44, 52, 11);
        drawEye(44, 74, 11);
    } else if (type === 'jellyfish') {
        for (let t = 0; t < 4; t++) {
            drawIsoVoxel(ctx, 42 + t * 16, 74, 8, 34 + (t % 2) * 8, 8, c2, false, alpha);
        }
        drawIsoVoxel(ctx, 34, 34, 76, 40, 22, c1, true, alpha);
        drawIsoVoxel(ctx, 46, 24, 52, 12, 18, c3, true, alpha);
        drawEye(46, 50, 12);
        drawEye(74, 50, 12);
    } else if (type === 'shell') {
        drawIsoVoxel(ctx, 22, 64, 22, 10, 10, c2, false, alpha);
        drawIsoVoxel(ctx, 24, 78, 20, 10, 10, c3, false, alpha);
        drawIsoVoxel(ctx, 42, 36, 74, 64, 22, c1, true, alpha);
        drawIsoVoxel(ctx, 54, 48, 50, 42, 24, c2, true, alpha);
        drawIsoVoxel(ctx, 68, 60, 24, 20, 26, c3, false, alpha);
        drawEye(34, 52, 12);
    } else if (type === 'seahorse') {
        drawIsoVoxel(ctx, 84, 30, 14, 34, 8, c2, false, alpha);
        drawIsoVoxel(ctx, 52, 24, 32, 22, 14, c1, true, alpha);
        drawIsoVoxel(ctx, 30, 32, 22, 10, 10, c1, false, alpha);
        drawIsoVoxel(ctx, 56, 46, 28, 42, 15, c1, true, alpha);
        drawIsoVoxel(ctx, 52, 88, 26, 16, 12, c2, true, alpha);
        drawEye(56, 28, 12);
    } else if (type === 'deity') {
        drawIsoVoxel(ctx, 24, 36, 26, 42, 8, c2, true, alpha);
        drawIsoVoxel(ctx, 94, 36, 26, 42, 8, c2, true, alpha);
        drawIsoVoxel(ctx, 56, 86, 32, 24, 14, c2, true, alpha);
        drawIsoVoxel(ctx, 50, 48, 44, 38, 18, c1, true, alpha);
        drawIsoVoxel(ctx, 56, 24, 32, 24, 15, c3, true, alpha);
        drawIsoVoxel(ctx, 54, 16, 36, 8, 15, c2, false, alpha);
        drawEye(60, 32, 10);
        drawEye(74, 32, 10);
    } else {
        const tall = seed % 2 === 0;
        const bodyH = tall ? 46 : 36;
        const bodyY = tall ? 48 : 54;
        drawIsoVoxel(ctx, 112, 52, 20, 38, 8, c2, true, alpha);
        drawIsoVoxel(ctx, 56, bodyY - 14, 28, 14, 8, c2, true, alpha);
        drawIsoVoxel(ctx, 26, bodyY, 88, bodyH, 18, c1, true, alpha);
        drawIsoVoxel(ctx, 48, bodyY + Math.round(bodyH * 0.35), 56, 10, 19, c2, false, alpha);
        drawIsoVoxel(ctx, 58, bodyY + bodyH - 14, 22, 16, 20, c3, true, alpha);
        drawEye(32, bodyY + 8, 13);
    }
    ctx.restore();
}

export function FishCanvas({ fish, width = 140, height = 140, className = '' }) {
    const canvasRef = useRef(null);
    useEffect(() => {
        if (canvasRef.current && fish) renderProceduralFish(canvasRef.current, fish);
    }, [
        fish,
        fish?.namePT,
        fish?.nameEN,
        fish?.desc,
        fish?.rarity,
        fish?.blueprint,
        fish?.translucent,
        fish?.overrideArchetype,
        fish?.overrideColor1,
        fish?.overrideColor2,
    ]);
    return createElement('canvas', { ref: canvasRef, width, height, className });
}

// Mini ilha isométrica estilo Roblox Stud para cada uma das 22 áreas
export function renderAreaBiomeIcon(canvas, areaId) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(W / 120, H / 120);

    const theme = AREA_THEMES[(Number(areaId) - 1) % AREA_THEMES.length];
    const baseTop = theme[2];
    const accent = theme[3];
    const waterCol = theme[1];

    // Base d'água isométrica embaixo da ilhota
    drawIsoVoxel(ctx, 20, 72, 62, 14, 24, waterCol, false, 0.85);
    // Plataforma principal de areia/rocha com studs
    drawIsoVoxel(ctx, 26, 60, 52, 16, 20, baseTop, true, 1);

    // Detalhes únicos por bioma
    const id = Number(areaId);
    if (id === 1) {
        // Estrela do mar + coral + algas
        drawIsoVoxel(ctx, 44, 48, 16, 10, 10, '#ef4444', true);
        drawIsoVoxel(ctx, 32, 42, 8, 16, 6, '#22c55e', false);
        drawIsoVoxel(ctx, 64, 38, 10, 18, 6, '#f472b6', false);
    } else if (id === 2) {
        // Estacas de píer de madeira + corda
        drawIsoVoxel(ctx, 34, 38, 10, 22, 8, '#78350f', false);
        drawIsoVoxel(ctx, 56, 34, 10, 24, 8, '#92400e', false);
        drawIsoVoxel(ctx, 42, 52, 16, 6, 8, '#d97706', false);
    } else if (id % 3 === 0) {
        // Pilares de cristal / coral
        drawIsoVoxel(ctx, 36, 36, 10, 22, 8, accent, true);
        drawIsoVoxel(ctx, 50, 28, 12, 28, 9, theme[0], true);
        drawIsoVoxel(ctx, 64, 42, 8, 16, 7, accent, false);
    } else if (id % 3 === 1) {
        // Rocha central + gema brilhante
        drawIsoVoxel(ctx, 38, 42, 28, 16, 12, shadeHex(baseTop, -20), true);
        drawIsoVoxel(ctx, 46, 28, 14, 14, 9, accent, true);
    } else {
        // Ruína / obelisco / aura
        drawIsoVoxel(ctx, 44, 26, 16, 32, 10, accent, true);
        drawIsoVoxel(ctx, 34, 46, 10, 12, 8, theme[0], false);
        drawIsoVoxel(ctx, 60, 44, 10, 14, 8, theme[0], false);
    }

    ctx.restore();
}

export function AreaBiomeCanvas({ areaId, className = 'w-20 h-20' }) {
    const canvasRef = useRef(null);
    useEffect(() => {
        if (canvasRef.current) renderAreaBiomeIcon(canvasRef.current, areaId);
    }, [areaId]);
    return createElement('canvas', { ref: canvasRef, width: 120, height: 120, className });
}

// =========================================================================
// CLIENTE DE API (/api/* -> Express em Netlify Function + Supabase)
// =========================================================================
export const api = {
    async fetchHealth() {
        const res = await fetch('/api/health', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return { ok: false, apiMissing: true };
        return { ...(await res.json().catch(() => ({}))), status: res.status };
    },
    async fetchState(fresh = false) {
        // Sem "fresh" a resposta vem do cache do CDN (o Supabase é consultado no máximo 1x por minuto)
        const res = await fetch(fresh ? `/api/state?fresh=${Date.now()}` : '/api/state');
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return { ok: false, apiMissing: true, status: res.status };
        return { ...(await res.json().catch(() => ({}))), httpOk: res.ok, status: res.status };
    },
    async saveImageBlob(blob, areaId, slot, fishName, fishNameEN) {
        const res = await fetch(`/api/image?areaId=${encodeURIComponent(areaId)}&slot=${encodeURIComponent(slot)}`, {
            method: 'POST',
            headers: {
                'Content-Type': blob.type || 'image/png',
                'X-Fish-Name': encodeURIComponent(fishName || ''),
                'X-Fish-Name-EN': encodeURIComponent(fishNameEN || ''),
            },
            body: blob,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async saveImageUrl(imageUrl, areaId, slot, fishName, fishNameEN) {
        const res = await fetch(`/api/image?areaId=${encodeURIComponent(areaId)}&slot=${encodeURIComponent(slot)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: imageUrl, fishName: fishName || '', fishNameEN: fishNameEN || '' }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async deleteImage(areaId, slot) {
        const res = await fetch(`/api/image?areaId=${encodeURIComponent(areaId)}&slot=${encodeURIComponent(slot)}`, {
            method: 'DELETE',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async saveFish(payload) {
        const res = await fetch('/api/fish', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async deleteFish(areaId, slot) {
        const res = await fetch(`/api/fish?areaId=${encodeURIComponent(areaId)}&slot=${encodeURIComponent(slot)}`, {
            method: 'DELETE',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async saveOverride(areaId, slot, payload) {
        const res = await fetch(`/api/override?areaId=${encodeURIComponent(areaId)}&slot=${encodeURIComponent(slot)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async resetAll() {
        const res = await fetch('/api/reset', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async renameBucketToEnglish() {
        const res = await fetch('/api/rename-english', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        return data;
    },
    async dataUrlToBlob(dataUrl) {
        const res = await fetch(dataUrl);
        return await res.blob();
    },
};
