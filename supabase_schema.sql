-- ============================================================================
-- CATÁLOGO ROBLOX STUDIO (PEIXES) - SUPABASE SQL EDITOR
-- Cole este código inteiro no SQL Editor do Supabase e clique em "Run".
-- Pode rodar quantas vezes quiser: cria o que falta e NÃO apaga nem sobrescreve edições.
-- Seções 1-6: peixes, imagens e bucket | 7: tabelas wiki_* | 8: dados iniciais do site
-- ============================================================================

-- 1. Tabela principal com TODAS as informações de cada peixe (nome, raridade, tema, guia 3D, etc.)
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

CREATE INDEX IF NOT EXISTS idx_fishes_area_slot
    ON public.fishes (area_id, slot);

CREATE INDEX IF NOT EXISTS idx_fish_images_updated_at
    ON public.fish_images (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_fish_overrides_updated_at
    ON public.fish_overrides (updated_at DESC);

-- Permissões de API
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.fishes, public.fish_images, public.fish_overrides TO anon, authenticated, service_role;

-- 4. Habilitar Row Level Security (RLS) e políticas das tabelas
ALTER TABLE public.fishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fish_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fish_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública de peixes" ON public.fishes;
CREATE POLICY "Permitir leitura pública de peixes"
    ON public.fishes FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Permitir escrita de peixes" ON public.fishes;
CREATE POLICY "Permitir escrita de peixes"
    ON public.fishes FOR ALL
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leitura pública de imagens" ON public.fish_images;
CREATE POLICY "Permitir leitura pública de imagens"
    ON public.fish_images FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Permitir escrita de imagens" ON public.fish_images;
CREATE POLICY "Permitir escrita de imagens"
    ON public.fish_images FOR ALL
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir leitura pública de overrides" ON public.fish_overrides;
CREATE POLICY "Permitir leitura pública de overrides"
    ON public.fish_overrides FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Permitir escrita de overrides" ON public.fish_overrides;
CREATE POLICY "Permitir escrita de overrides"
    ON public.fish_overrides FOR ALL
    USING (true)
    WITH CHECK (true);

-- 5. Bucket público no Supabase Storage para salvar todas as imagens com nome em inglês
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'fish-images',
    'fish-images',
    true,
    10485760,
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
    public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 6. Políticas do Storage para leitura, upload, sobrescrita (upsert) e remoção no bucket 'fish-images'
DROP POLICY IF EXISTS "Leitura pública fish-images" ON storage.objects;
CREATE POLICY "Leitura pública fish-images"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'fish-images');

DROP POLICY IF EXISTS "Upload fish-images" ON storage.objects;
CREATE POLICY "Upload fish-images"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'fish-images');

DROP POLICY IF EXISTS "Atualizar fish-images" ON storage.objects;
CREATE POLICY "Atualizar fish-images"
    ON storage.objects FOR UPDATE
    USING (bucket_id = 'fish-images')
    WITH CHECK (bucket_id = 'fish-images');

DROP POLICY IF EXISTS "Remover fish-images" ON storage.objects;
CREATE POLICY "Remover fish-images"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'fish-images');

-- <gerado:tabelas-wiki>
-- ============================================================================
-- 7. DADOS EDITÁVEIS DO SITE (Wiki Pesca RNG)
-- Todas as informações das páginas ficam nestas tabelas e são editadas pelo botão "Editar".
-- Inclui "Páginas e menu" (wiki_pages: abas novas, ordem, ícone, onde aparecem) e
-- "Configurações do site" (wiki_site_settings: nome, textos do Início, rodapé, título da aba).
-- Gerado por scripts/gen-schema.mjs a partir de shared/siteSchema.json. Não edite à mão.
-- ============================================================================

-- Varas (rods)
CREATE TABLE IF NOT EXISTS public.wiki_rods (
    number INTEGER NOT NULL DEFAULT 0,
    key TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    rarity TEXT NOT NULL DEFAULT '',
    currency TEXT NOT NULL DEFAULT '',
    price_exact TEXT NOT NULL DEFAULT '0',
    price_display TEXT NOT NULL DEFAULT '',
    mut_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    obtain TEXT NOT NULL DEFAULT '',
    asset_id TEXT NOT NULL DEFAULT '',
    fx_color TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS number INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS rarity TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS price_exact TEXT NOT NULL DEFAULT '0';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS price_display TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS mut_pct DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS obtain TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS asset_id TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS fx_color TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rods ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_rods_sort ON public.wiki_rods (sort_order);
GRANT ALL ON TABLE public.wiki_rods TO anon, authenticated, service_role;
ALTER TABLE public.wiki_rods ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_rods" ON public.wiki_rods;
CREATE POLICY "Leitura pública wiki_rods" ON public.wiki_rods FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_rods" ON public.wiki_rods;
CREATE POLICY "Escrita wiki_rods" ON public.wiki_rods FOR ALL USING (true) WITH CHECK (true);

-- Iscas (baits)
CREATE TABLE IF NOT EXISTS public.wiki_baits (
    id INTEGER PRIMARY KEY,
    key TEXT NOT NULL DEFAULT '',
    label TEXT NOT NULL DEFAULT '',
    name_pt TEXT NOT NULL DEFAULT '',
    rarity TEXT NOT NULL DEFAULT '',
    weight DOUBLE PRECISION NOT NULL DEFAULT 0,
    depth DOUBLE PRECISION NOT NULL DEFAULT 0,
    price_exact TEXT NOT NULL DEFAULT '0',
    asset_id TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS key TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS name_pt TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS rarity TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS depth DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS price_exact TEXT NOT NULL DEFAULT '0';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS asset_id TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_baits ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_baits_sort ON public.wiki_baits (sort_order);
GRANT ALL ON TABLE public.wiki_baits TO anon, authenticated, service_role;
ALTER TABLE public.wiki_baits ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_baits" ON public.wiki_baits;
CREATE POLICY "Leitura pública wiki_baits" ON public.wiki_baits FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_baits" ON public.wiki_baits;
CREATE POLICY "Escrita wiki_baits" ON public.wiki_baits FOR ALL USING (true) WITH CHECK (true);

-- Mutações (mutations)
CREATE TABLE IF NOT EXISTS public.wiki_mutations (
    id INTEGER NOT NULL DEFAULT 0,
    key TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    weight DOUBLE PRECISION NOT NULL DEFAULT 0,
    multiplier DOUBLE PRECISION NOT NULL DEFAULT 0,
    palette JSONB NOT NULL DEFAULT '[]'::jsonb,
    seasonal BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS multiplier DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS palette JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS seasonal BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_mutations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_mutations_sort ON public.wiki_mutations (sort_order);
GRANT ALL ON TABLE public.wiki_mutations TO anon, authenticated, service_role;
ALTER TABLE public.wiki_mutations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_mutations" ON public.wiki_mutations;
CREATE POLICY "Leitura pública wiki_mutations" ON public.wiki_mutations FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_mutations" ON public.wiki_mutations;
CREATE POLICY "Escrita wiki_mutations" ON public.wiki_mutations FOR ALL USING (true) WITH CHECK (true);

-- Tamanhos (sizeMutations)
CREATE TABLE IF NOT EXISTS public.wiki_size_mutations (
    name TEXT PRIMARY KEY,
    tickets DOUBLE PRECISION NOT NULL DEFAULT 0,
    scale DOUBLE PRECISION NOT NULL DEFAULT 0,
    bonus DOUBLE PRECISION NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_size_mutations ADD COLUMN IF NOT EXISTS tickets DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_size_mutations ADD COLUMN IF NOT EXISTS scale DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_size_mutations ADD COLUMN IF NOT EXISTS bonus DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_size_mutations ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_size_mutations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_size_mutations_sort ON public.wiki_size_mutations (sort_order);
GRANT ALL ON TABLE public.wiki_size_mutations TO anon, authenticated, service_role;
ALTER TABLE public.wiki_size_mutations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_size_mutations" ON public.wiki_size_mutations;
CREATE POLICY "Leitura pública wiki_size_mutations" ON public.wiki_size_mutations FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_size_mutations" ON public.wiki_size_mutations;
CREATE POLICY "Escrita wiki_size_mutations" ON public.wiki_size_mutations FOR ALL USING (true) WITH CHECK (true);

-- Raridades (rarities)
CREATE TABLE IF NOT EXISTS public.wiki_rarities (
    rank INTEGER NOT NULL DEFAULT 0,
    name TEXT PRIMARY KEY,
    pt TEXT NOT NULL DEFAULT '',
    economy DOUBLE PRECISION NOT NULL DEFAULT 0,
    color TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS rank INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS pt TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS economy DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS color TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_rarities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_rarities_sort ON public.wiki_rarities (sort_order);
GRANT ALL ON TABLE public.wiki_rarities TO anon, authenticated, service_role;
ALTER TABLE public.wiki_rarities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_rarities" ON public.wiki_rarities;
CREATE POLICY "Leitura pública wiki_rarities" ON public.wiki_rarities FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_rarities" ON public.wiki_rarities;
CREATE POLICY "Escrita wiki_rarities" ON public.wiki_rarities FOR ALL USING (true) WITH CHECK (true);

-- Áreas do Index (indexAreas)
CREATE TABLE IF NOT EXISTS public.wiki_index_areas (
    area_order INTEGER PRIMARY KEY,
    area_key TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL DEFAULT '',
    name_pt TEXT NOT NULL DEFAULT '',
    subtitle TEXT NOT NULL DEFAULT '',
    color TEXT NOT NULL DEFAULT '',
    asset_id TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS area_key TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS name_pt TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS subtitle TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS color TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS asset_id TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_index_areas ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_index_areas_sort ON public.wiki_index_areas (sort_order);
GRANT ALL ON TABLE public.wiki_index_areas TO anon, authenticated, service_role;
ALTER TABLE public.wiki_index_areas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_index_areas" ON public.wiki_index_areas;
CREATE POLICY "Leitura pública wiki_index_areas" ON public.wiki_index_areas FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_index_areas" ON public.wiki_index_areas;
CREATE POLICY "Escrita wiki_index_areas" ON public.wiki_index_areas FOR ALL USING (true) WITH CHECK (true);

-- Zonas de Pesca (progressionZones)
CREATE TABLE IF NOT EXISTS public.wiki_progression_zones (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    min_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    max_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    rank_floor INTEGER NOT NULL DEFAULT 0,
    rank_ceil INTEGER NOT NULL DEFAULT 0,
    enabled BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS min_pct DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS max_pct DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS rank_floor INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS rank_ceil INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_progression_zones ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_progression_zones_sort ON public.wiki_progression_zones (sort_order);
GRANT ALL ON TABLE public.wiki_progression_zones TO anon, authenticated, service_role;
ALTER TABLE public.wiki_progression_zones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_progression_zones" ON public.wiki_progression_zones;
CREATE POLICY "Leitura pública wiki_progression_zones" ON public.wiki_progression_zones FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_progression_zones" ON public.wiki_progression_zones;
CREATE POLICY "Escrita wiki_progression_zones" ON public.wiki_progression_zones FOR ALL USING (true) WITH CHECK (true);

-- Peixes Ativos (Roblox) (activeFish)
CREATE TABLE IF NOT EXISTS public.wiki_active_fish (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    key TEXT NOT NULL DEFAULT '',
    rarity TEXT NOT NULL DEFAULT '',
    weight DOUBLE PRECISION NOT NULL DEFAULT 0,
    profile TEXT NOT NULL DEFAULT '',
    speed DOUBLE PRECISION NOT NULL DEFAULT 0,
    hz DOUBLE PRECISION NOT NULL DEFAULT 0,
    min_size DOUBLE PRECISION NOT NULL DEFAULT 0,
    max_size DOUBLE PRECISION NOT NULL DEFAULT 0,
    rate DOUBLE PRECISION NOT NULL DEFAULT 0,
    sell_base DOUBLE PRECISION NOT NULL DEFAULT 0,
    kg DOUBLE PRECISION NOT NULL DEFAULT 0,
    regions JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS key TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS rarity TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS profile TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS speed DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS hz DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS min_size DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS max_size DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS rate DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS sell_base DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS kg DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS regions JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_active_fish ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_active_fish_sort ON public.wiki_active_fish (sort_order);
GRANT ALL ON TABLE public.wiki_active_fish TO anon, authenticated, service_role;
ALTER TABLE public.wiki_active_fish ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_active_fish" ON public.wiki_active_fish;
CREATE POLICY "Leitura pública wiki_active_fish" ON public.wiki_active_fish FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_active_fish" ON public.wiki_active_fish;
CREATE POLICY "Escrita wiki_active_fish" ON public.wiki_active_fish FOR ALL USING (true) WITH CHECK (true);

-- Halteres (dumbbells)
CREATE TABLE IF NOT EXISTS public.wiki_dumbbells (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    model_name TEXT NOT NULL DEFAULT '',
    price_exact TEXT NOT NULL DEFAULT '0',
    xp_per_rep TEXT NOT NULL DEFAULT '0',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS model_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS price_exact TEXT NOT NULL DEFAULT '0';
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS xp_per_rep TEXT NOT NULL DEFAULT '0';
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_dumbbells ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_dumbbells_sort ON public.wiki_dumbbells (sort_order);
GRANT ALL ON TABLE public.wiki_dumbbells TO anon, authenticated, service_role;
ALTER TABLE public.wiki_dumbbells ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_dumbbells" ON public.wiki_dumbbells;
CREATE POLICY "Leitura pública wiki_dumbbells" ON public.wiki_dumbbells FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_dumbbells" ON public.wiki_dumbbells;
CREATE POLICY "Escrita wiki_dumbbells" ON public.wiki_dumbbells FOR ALL USING (true) WITH CHECK (true);

-- Estatísticas do Projeto (projectStats)
CREATE TABLE IF NOT EXISTS public.wiki_project_stats (
    key TEXT PRIMARY KEY,
    label TEXT NOT NULL DEFAULT '',
    value TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_project_stats ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_project_stats ADD COLUMN IF NOT EXISTS value TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_project_stats ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_project_stats ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_project_stats_sort ON public.wiki_project_stats (sort_order);
GRANT ALL ON TABLE public.wiki_project_stats TO anon, authenticated, service_role;
ALTER TABLE public.wiki_project_stats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_project_stats" ON public.wiki_project_stats;
CREATE POLICY "Leitura pública wiki_project_stats" ON public.wiki_project_stats FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_project_stats" ON public.wiki_project_stats;
CREATE POLICY "Escrita wiki_project_stats" ON public.wiki_project_stats FOR ALL USING (true) WITH CHECK (true);

-- Documentos (Markdown) (documents)
CREATE TABLE IF NOT EXISTS public.wiki_documents (
    key TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_documents ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_documents ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_documents ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_documents_sort ON public.wiki_documents (sort_order);
GRANT ALL ON TABLE public.wiki_documents TO anon, authenticated, service_role;
ALTER TABLE public.wiki_documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_documents" ON public.wiki_documents;
CREATE POLICY "Leitura pública wiki_documents" ON public.wiki_documents FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_documents" ON public.wiki_documents;
CREATE POLICY "Escrita wiki_documents" ON public.wiki_documents FOR ALL USING (true) WITH CHECK (true);

-- Páginas e menu (pages)
CREATE TABLE IF NOT EXISTS public.wiki_pages (
    key TEXT PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT '',
    route TEXT NOT NULL DEFAULT '',
    label TEXT NOT NULL DEFAULT '',
    menu_label TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    icon TEXT NOT NULL DEFAULT '',
    nav_group TEXT NOT NULL DEFAULT '',
    show_in_mobile BOOLEAN NOT NULL DEFAULT false,
    content TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS route TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS menu_label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS icon TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS nav_group TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS show_in_mobile BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_pages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_pages_sort ON public.wiki_pages (sort_order);
GRANT ALL ON TABLE public.wiki_pages TO anon, authenticated, service_role;
ALTER TABLE public.wiki_pages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_pages" ON public.wiki_pages;
CREATE POLICY "Leitura pública wiki_pages" ON public.wiki_pages FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_pages" ON public.wiki_pages;
CREATE POLICY "Escrita wiki_pages" ON public.wiki_pages FOR ALL USING (true) WITH CHECK (true);

-- Configurações do site (settings)
CREATE TABLE IF NOT EXISTS public.wiki_site_settings (
    key TEXT PRIMARY KEY,
    label TEXT NOT NULL DEFAULT '',
    value TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.wiki_site_settings ADD COLUMN IF NOT EXISTS label TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_site_settings ADD COLUMN IF NOT EXISTS value TEXT NOT NULL DEFAULT '';
ALTER TABLE public.wiki_site_settings ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.wiki_site_settings ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_wiki_site_settings_sort ON public.wiki_site_settings (sort_order);
GRANT ALL ON TABLE public.wiki_site_settings TO anon, authenticated, service_role;
ALTER TABLE public.wiki_site_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Leitura pública wiki_site_settings" ON public.wiki_site_settings;
CREATE POLICY "Leitura pública wiki_site_settings" ON public.wiki_site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Escrita wiki_site_settings" ON public.wiki_site_settings;
CREATE POLICY "Escrita wiki_site_settings" ON public.wiki_site_settings FOR ALL USING (true) WITH CHECK (true);
-- </gerado:tabelas-wiki>

-- ============================================================================
-- 8. DADOS INICIAIS — todas as informações que já existem no site
-- ON CONFLICT DO NOTHING: rodar de novo NÃO sobrescreve o que você já editou.
-- ============================================================================

-- Peixes (176) das 22 áreas
INSERT INTO public.fishes (area_id, slot, name_pt, name_en, rarity, theme, description, blueprint, translucent, is_custom) VALUES
    (1, '01', 'Sardinha', 'Sardine', 'Comum', 'Real', 'Corpo fino e alongado em blocos cinza-prateado (#9BB4C9 / #C7D8E6) com studs no topo, lábios salientes azul-gelo, faixa lateral ciano (#67D4E8) com 4 pixels azul-escuro acima, barbatana dorsal, nadadeira lateral com studs, cauda bifurcada em V e olho quadrado.', 'sardine', false, false),
    (1, '02', 'Peixe-Palhaço', 'Clownfish', 'Comum', 'Real', 'Corpo gordinho laranja vibrante (#F26419) com studs plásticos, três faixas verticais brancas contornadas de marrom-escuro (#2B1D16), lábios laranja, barbatanas dorsal, peitoral e caudal com borda escura e olho quadrado.', 'clownfish', false, false),
    (1, '03', 'Cirurgião-Patela', 'Blue Tang', 'Comum', 'Real', 'Corpo oval alto azul-royal intenso (#1D63DC) coberto de studs, marcação lateral preta em degraus (#1B2028), cauda em V e barbatana peitoral amarelo-neon (#F5E027) com borda preta e olho quadrado.', 'bluetang', false, false),
    (1, '04', 'Baiacu', 'Pufferfish', 'Comum', 'Real', 'Cubo gordinho chanfrado com studs, topo amarelo-creme (#EAD174) e barriga branco-gelo (#F4F1E6), espinhos piramidais nas faces, boca quadrada saliente, nadadeiras laterais amarelas e dois olhos quadrados.', 'pufferfish', false, false),
    (1, '05', 'Peixe-Leão', 'Lionfish', 'Comum', 'Real', 'Corpo arredondado com listras verticais alternadas em vermelho-rubi (#C93026) e branco-creme (#F5EFE6), espinhos radiais pontiagudos vermelhos e brancos em leque nas barbatanas e olho quadrado.', 'lionfish', false, false),
    (1, '06', 'Peixe-Gelatina', 'Jelly-Cube Fish', 'Comum', 'Inventado', 'Cubo translúcido verde-limão (#9CE052) com studs no topo, núcleo interno verde-escuro e bolhas flutuantes, sorriso recortado em voxel, nadadeiras menta translúcidas e dois olhos quadrados.', 'jellycube', true, false),
    (1, '07', 'Trilobita-Bebê', 'Baby Trilobite', 'Comum', 'Pré-histórico', 'Artrópode fóssil largo em placas segmentadas alternando bege-areia (#D8B98A) e marrom-caramelo (#B88754) com studs, escudo frontal com duas antenas, olhos quadrados nos cantos, 6 pares de perninhas e cauda em leque.', 'trilobite', false, false),
    (1, '08', 'Mini-Hipocampo', 'Mini Hippocampus', 'Incomum', 'Mitologia', 'Cavalo-marinho vertical em S azul-turquesa (#24B8DC) com textura de studs, cabeça equina em blocos, focinho tubular longo, crina branca escalonada (#F7FAFC), nadadeiras translúcidas e cauda enrolada.', 'seahorse_a1', false, false),
    (2, '01', 'Peixe-Concha', 'Shellfin', 'Comum', 'Inventado', 'Peixinho rosa-pastel em blocos com duas conchas brancas estriadas protegendo o dorso, studs visíveis e olhos quadrados.', NULL, false, false),
    (2, '02', 'Caranguejo-Fóssil', 'Fossil Crab', 'Comum', 'Pré-histórico', 'Carapaça larga cor de areia e pedra antiga com studs no topo, duas garras quadradas frontais e patas articuladas.', NULL, false, false),
    (2, '03', 'Peixe-Moeda', 'Coinfish', 'Comum', 'Inventado', 'Disco fino dourado metálico com relevo de estrela em studs no centro, nadadeiras curtas e olhos quadrados.', NULL, false, false),
    (2, '04', 'Notossauro-Jovem', 'Young Nothosaurus', 'Comum', 'Dinossauro/Réptil', 'Réptil marinho esguio verde-oliva com pescoço longo em blocos, quatro patas com membranas e studs dorsais.', NULL, false, false),
    (2, '05', 'Selkie-Foca', 'Seal Selkie', 'Comum', 'Mitologia', 'Foca encantada branco-prateada em blocos arredondados low-poly, colar de conchas azuis e olhos quadrados brilhantes.', NULL, false, false),
    (2, '06', 'Peixe-Bússola', 'Compass Fish', 'Incomum', 'Inventado', 'Corpo circular de bronze polido com mostrador branco, agulha vermelha giratória no topo e studs laterais.', NULL, false, false),
    (2, '07', 'Placodonte', 'Placodus', 'Incomum', 'Dinossauro/Réptil', 'Réptil pré-histórico robusto marrom-escuro com carapaça pesada de studs, cauda curta e dentes frontais retos em bloco.', NULL, false, false),
    (2, '08', 'Kappa-Costeiro', 'Coastal Kappa', 'Incomum', 'Mitologia', 'Criatura anfíbia verde-esmeralda com casco de tartaruga nas costas, prato de água ciano brilhante no topo da cabeça e olhos quadrados.', NULL, false, false),
    (3, '01', 'Peixe-Cristal-Rosa', 'Pink Crystal Fish', 'Comum', 'Inventado', 'Peixe pequeno facetado em blocos semitransparentes rosa-chiclete com studs cristalinos e brilho suave.', NULL, false, false),
    (3, '02', 'Amonite-Colorido', 'Rainbow Ammonite', 'Comum', 'Pré-histórico', 'Concha espiralada pré-histórica em degraus voxel com listras neon em laranja, azul e amarelo e tentáculos curtos.', NULL, false, false),
    (3, '03', 'Peixe-Arco-Íris-Mítico', 'Mythic Rainbowfish', 'Comum', 'Inventado', 'Corpo oval multicolorido em faixas de studs vibrantes que emite pequenas partículas brilhantes ao nadar.', NULL, false, false),
    (3, '04', 'Tartaruga-Coral-Viva', 'Living Coral Turtle', 'Incomum', 'Inventado', 'Tartaruga marinha turquesa carregando um jardim de corais rosa e roxos em blocos no casco com studs.', NULL, false, false),
    (3, '05', 'Tanistrófeo', 'Tanystropheus', 'Incomum', 'Dinossauro/Réptil', 'Réptil triássico verde-jade com pescoço absurdamente longo e fino em blocos sequenciais e olhos quadrados.', NULL, false, false),
    (3, '06', 'Nereida-dos-Recifes', 'Reef Nereid', 'Incomum', 'Mitologia', 'Espírito marinho azul-água com cauda escamada em studs brilhantes e cabelos de algas floridas.', NULL, false, false),
    (3, '07', 'Celacanto-Dourado', 'Golden Coelacanth', 'Incomum', 'Pré-histórico', 'Peixe fóssil-vivo blindado em escamas azul-escuro e ouro antigo com nadadeiras lobadas em blocos.', NULL, false, false),
    (3, '08', 'Dragão-de-Coral', 'Coral Wyrm', 'Raro', 'Inventado', 'Serpente marinha elegante feita de galhos de coral vermelho, laranja e branco com studs e aura tropical.', NULL, false, false),
    (4, '01', 'Peixe-Folha-Mágica', 'Magic Leaf-Fish', 'Comum', 'Inventado', 'Peixe achatado verde-esmeralda com nervuras neon luminosas em blocos que imita uma folha flutuante.', NULL, false, false),
    (4, '02', 'Hibodo', 'Hybodus', 'Incomum', 'Pré-histórico', 'Tubarão pré-histórico cinza-esverdeado com dois espinhos pontiagudos na frente das barbatanas dorsais.', NULL, false, false),
    (4, '03', 'Cavalo-Kelpie', 'Kelpie Steed', 'Incomum', 'Mitologia', 'Cavalo aquático verde-escuro coberto por crina de algas em blocos e olhos quadrados amarelo-brilhante.', NULL, false, false),
    (4, '04', 'Polvo-Musgo', 'Moss Octopus', 'Incomum', 'Inventado', 'Polvo verde-musgo texturizado com studs naturais, pequenos brotos luminosos na cabeça e 8 tentáculos.', NULL, false, false),
    (4, '05', 'Mixossauro', 'Mixosaurus', 'Incomum', 'Dinossauro/Réptil', 'Pequeno ictiossauro ágil listrado de verde-escuro e creme com focinho fino e barbatana dorsal em bloco.', NULL, false, false),
    (4, '06', 'Bunyip-dos-Pântanos', 'Swamp Bunyip', 'Raro', 'Mitologia', 'Criatura mitológica robusta marrom-escura com presas curvas brancas, dorso de studs e olhos brilhantes.', NULL, false, false),
    (4, '07', 'Peixe-Árvore', 'Treefin', 'Raro', 'Inventado', 'Peixe com tronco de madeira em blocos, studs na casca e galhos frondosos verde-claro no lugar das nadadeiras.', NULL, false, false),
    (4, '08', 'Sarcosuchus-Jovem', 'Young Sarcosuchus', 'Raro', 'Dinossauro/Réptil', 'Crocodilo gigante pré-histórico verde-oliva blindado com placas de studs no dorso e focinho longo.', NULL, false, false),
    (5, '01', 'Peixe-Turbina', 'Turbine Fish', 'Incomum', 'Inventado', 'Peixe prateado aerodinâmico com hélices douradas giratórias nas laterais e na cauda e studs metálicos.', NULL, false, false),
    (5, '02', 'Arquelão', 'Archelon', 'Incomum', 'Pré-histórico', 'Tartaruga marinha pré-histórica gigante com casco segmentado em couro escuro, studs e nadadeiras longas.', NULL, false, false),
    (5, '03', 'Sereia-Cantora', 'Singing Siren', 'Incomum', 'Mitologia', 'Criatura marinha com cauda escamada turquesa em blocos e notas musicais brilhantes flutuando ao redor.', NULL, false, false),
    (5, '04', 'Ictiossauro', 'Ichthyosaurus', 'Raro', 'Dinossauro/Réptil', 'Réptil marinho parecido com golfinho em azul-ardósia com olhos grandes quadrados e bico longo.', NULL, false, false),
    (5, '05', 'Onchopristis', 'Onchopristis', 'Raro', 'Pré-histórico', 'Peixe-serra gigante do Cretáceo marrom-cinza com focinho longo cheio de dentes farpados em blocos.', NULL, false, false),
    (5, '06', 'Tritão-Guerreiro', 'Triton Warrior', 'Raro', 'Mitologia', 'Guardião marinho azul-cobalto com armadura de studs segurando um tridente de ouro em blocos.', NULL, false, false),
    (5, '07', 'Arraia-Espelho', 'Mirror Ray', 'Raro', 'Inventado', 'Arraia lisa altamente reflexiva branco-prateada com bordas azul-neon e cauda longa em blocos.', NULL, false, false),
    (5, '08', 'Espinossauro-Costeiro', 'Coastal Spinosaurus', 'Épico', 'Dinossauro/Réptil', 'Dinossauro semi-aquático verde-petróleo com vela dorsal gigantesca listrada em laranja, studs e focinho longo.', NULL, false, false),
    (6, '01', 'Peixe-Vela-Cera', 'Wax-Candle Fish', 'Incomum', 'Inventado', 'Peixe branco-marfim derretido em degraus voxel com um pavio aceso em chama azul no topo da cabeça.', NULL, false, false),
    (6, '02', 'Dolichorhynchops', 'Dolichorhynchops', 'Raro', 'Dinossauro/Réptil', 'Pliossauro rápido azul-escuro de pescoço curto, bico fino e quatro nadadeiras longas em blocos.', NULL, false, false),
    (6, '03', 'Ningyo', 'Ningyo', 'Raro', 'Mitologia', 'Carpa mística dourada e vermelha do folclore japonês com escamas de studs e aura brilhante.', NULL, false, false),
    (6, '04', 'Lula-Relógio', 'Clockwork Squid', 'Raro', 'Inventado', 'Lula feita de latão e vidro transparente mostrando engrenagens douradas girando dentro do manto.', NULL, false, false),
    (6, '05', 'Enchodus', 'Enchodus', 'Raro', 'Pré-histórico', 'Peixe pré-histórico prateado conhecido como arenque dente-de-sabre com presas frontais em blocos.', NULL, false, false),
    (6, '06', 'Rusalka-das-Águas', 'Water Rusalka', 'Épico', 'Mitologia', 'Espírito aquático translúcido azul-pálido com véus flutuantes em blocos e olhos brilhantes.', NULL, false, false),
    (6, '07', 'Oftalmossauro', 'Ophthalmosaurus', 'Épico', 'Dinossauro/Réptil', 'Réptil marinho azul-profundo com olhos quadrados gigantescos cercados por anéis ósseos.', NULL, false, false),
    (6, '08', 'Peixe-Prisma-Lunar', 'Lunar Prism Fish', 'Épico', 'Inventado', 'Peixe geométrico de cristal branco que refrata raios azul-celeste e violeta com studs brilhantes.', NULL, false, false),
    (7, '01', 'Peixe-Torpedo-Neon', 'Neon Torpedo Fish', 'Raro', 'Inventado', 'Peixe metálico escuro aerodinâmico com faixas de energia ciano pulsante da cabeça à cauda.', NULL, false, false),
    (7, '02', 'Xiphactinus', 'Xiphactinus', 'Raro', 'Pré-histórico', 'Peixe predador gigante do Cretáceo azul-aço com mandíbula voltada para cima e dentes enormes.', NULL, false, false),
    (7, '03', 'Capricórnio-Marinho', 'Sea-Capricorn', 'Raro', 'Mitologia', 'Criatura mística branca e dourada com metade dianteira de cabra com chifres e cauda de peixe.', NULL, false, false),
    (7, '04', 'Elasmossauro', 'Elasmosaurus', 'Épico', 'Dinossauro/Réptil', 'Plesiossauro azul-marinho com um pescoço absurdamente longo composto por dezenas de blocos com studs.', NULL, false, false),
    (7, '05', 'Baleia-Nuvem', 'Cloud Whale', 'Épico', 'Inventado', 'Baleia branca fofa feita de nuvens em blocos fofos com pequenos raios dourados na barriga.', NULL, false, false),
    (7, '06', 'Proteu-das-Ondas', 'Proteus of the Waves', 'Épico', 'Mitologia', 'Divindade marinha anciã de barba branca fluida e manto feito de água viva azul-ciano.', NULL, false, false),
    (7, '07', 'Cretoxyrhina', 'Cretoxyrhina', 'Épico', 'Pré-histórico', 'Tubarão-Ginsu pré-histórico cinza-metálico robusto com barbatanas pontudas e dentes em lâmina.', NULL, false, false),
    (7, '08', 'Cila-dos-Mares', 'Scylla of the Seas', 'Lendário', 'Mitologia', 'Monstro marinho mitológico azul-escuro com seis pescoços serpentinos e tentáculos na base.', NULL, false, false),
    (8, '01', 'Peixe-Lâmpada', 'Lightbulb Fish', 'Raro', 'Inventado', 'Peixe pequeno com corpo de vidro rosqueado e filamento laranja neon brilhando no centro.', NULL, false, false),
    (8, '02', 'Stethacanthus', 'Stethacanthus', 'Épico', 'Pré-histórico', 'Tubarão primitivo marrom-escuro com uma estranha barbatana dorsal em formato de bigorna com studs.', NULL, false, false),
    (8, '03', 'Vodyanoy', 'Vodyanoy', 'Épico', 'Mitologia', 'Espírito eslavo das profundezas verde-escuro com barba longa de musgo e olhos brilhantes.', NULL, false, false),
    (8, '04', 'Água-Viva-Plasma', 'Plasma Jellyfish', 'Épico', 'Inventado', 'Domo transparente roxo-elétrico cheio de raios rosa e ciano estalando por dentro.', NULL, false, false),
    (8, '05', 'Metriorhynchus', 'Metriorhynchus', 'Épico', 'Dinossauro/Réptil', 'Crocodilo marinho pré-histórico azul-acinzentado com nadadeiras e cauda de peixe.', NULL, false, false),
    (8, '06', 'Caríbdis', 'Charybdis', 'Lendário', 'Mitologia', 'Criatura colossal em formato de redemoinho vivo azul-escuro com boca gigante cheia de dentes no centro.', NULL, false, false),
    (8, '07', 'Shonisaurus', 'Shonisaurus', 'Lendário', 'Dinossauro/Réptil', 'Ictiossauro gigantesco azul-petróleo de corpo profundo, studs dorsais e nadadeiras estreitas.', NULL, false, false),
    (8, '08', 'Polvo-Neon-Cibernético', 'Cyber-Neon Octopus', 'Lendário', 'Inventado', 'Polvo preto-fosco com circuitos luminosos magenta e ciano pulsando pelos 8 tentáculos.', NULL, false, false),
    (9, '01', 'Peixe-Safira-Viva', 'Living Sapphire Fish', 'Épico', 'Inventado', 'Peixe esculpido em gemas de safira azul-profundo translúcida que solta brilhos a cada movimento.', NULL, false, false),
    (9, '02', 'Eurypterus', 'Eurypterus', 'Épico', 'Pré-histórico', 'Escorpião-marinho pré-histórico azul-ardósia com cauda em espigão e patas remadoras em blocos.', NULL, false, false),
    (9, '03', 'Ondina-Azul', 'Blue Undine', 'Épico', 'Mitologia', 'Elemental pura da água feita de blocos translúcidos azul-cobalto e espuma branca brilhante.', NULL, false, false),
    (9, '04', 'Leedsichthys', 'Leedsichthys', 'Lendário', 'Pré-histórico', 'O maior peixe ósseo da história, colosso azul-acinzentado com boca filtradora enorme e studs.', NULL, false, false),
    (9, '05', 'Makara', 'Makara', 'Lendário', 'Mitologia', 'Criatura mitológica hindu azul e ouro com cabeça de crocodilo, tromba curva e cauda ornamentada.', NULL, false, false),
    (9, '06', 'Baleia-Cristal-Azul', 'Blue Crystal Whale', 'Lendário', 'Inventado', 'Baleia imensa azul-índigo com o dorso coberto por grandes cristais de quartzo azul brilhante.', NULL, false, false),
    (9, '07', 'Tilossauro', 'Tylosaurus', 'Lendário', 'Dinossauro/Réptil', 'Mosassauro gigante azul-escuro com focinho alongado, studs dorsais e fileira dupla de dentes.', NULL, false, false),
    (9, '08', 'Ryujin-Azul', 'Azure Ryujin', 'Mítico', 'Mitologia', 'Dragão-rei dos mares oriental azul-safira e prata segurando uma pérola luminosa ciano.', NULL, false, false),
    (10, '01', 'Peixe-Gaiola', 'Lantern-Cage Fish', 'Épico', 'Inventado', 'Costelas ósseas externas em blocos formando uma gaiola ao redor de uma chama azul flutuante.', NULL, false, false),
    (10, '02', 'Basilosaurus', 'Basilosaurus', 'Lendário', 'Pré-histórico', 'Baleia pré-histórica serpentina cinza-escura de corpo muito longo, studs e mandíbula dentada.', NULL, false, false),
    (10, '03', 'Umibozu', 'Umibozu', 'Lendário', 'Mitologia', 'Gigante sombrio do folclore japonês com cabeça lisa negra e dois olhos brancos brilhantes.', NULL, false, false),
    (10, '04', 'Caranguejo-Cofre-Forte', 'Vault Crab', 'Lendário', 'Inventado', 'Caranguejo blindado em aço escuro com uma porta de cofre e volante dourado giratório nas costas.', NULL, false, false),
    (10, '05', 'Dakosaurus', 'Dakosaurus', 'Lendário', 'Dinossauro/Réptil', 'Crocodilo marinho pré-histórico de cabeça curta e alta, chamado de Godzilla dos mares.', NULL, false, false),
    (10, '06', 'Cipactli', 'Cipactli', 'Mítico', 'Mitologia', 'Monstro marinho asteca primordial meio crocodilo e meio peixe com bocas nas articulações.', NULL, false, false),
    (10, '07', 'Pliossauro-Predador', 'Predator Pliosaurus', 'Mítico', 'Dinossauro/Réptil', 'Réptil marinho colossal de pescoço curto, cabeça gigantesca e quatro nadadeiras poderosas.', NULL, false, false),
    (10, '08', 'Leviatã-Mecânico', 'Clockwork Leviathan', 'Mítico', 'Inventado', 'Serpente marinha colosal feita de placas de bronze com studs, vapor e núcleo de energia azul.', NULL, false, false),
    (11, '01', 'Peixe-Cogumelo', 'Mushroom Angler', 'Lendário', 'Inventado', 'Peixe abissal escuro com um chapéu de cogumelo bioluminescente roxo brilhando nas costas.', NULL, false, false),
    (11, '02', 'Anomalocaris', 'Anomalocaris', 'Lendário', 'Pré-histórico', 'Predador cambriano segmentado roxo-avermelhado com abas laterais e dois apêndices frontais.', NULL, false, false),
    (11, '03', 'Aspidochelone', 'Aspidochelone', 'Lendário', 'Mitologia', 'Tartaruga mitológica gigante cujo casco parece uma ilha rochosa com árvores antigas em blocos.', NULL, false, false),
    (11, '04', 'Cameroceras', 'Cameroceras', 'Mítico', 'Pré-histórico', 'Cefalópode pré-histórico gigante com uma concha cônica reta de vários metros em degraus voxel.', NULL, false, false),
    (11, '05', 'Bakunawa', 'Bakunawa', 'Mítico', 'Mitologia', 'Dragão-serpente filipino comedor de luas com barbatanas em asas e escamas prateadas com studs.', NULL, false, false),
    (11, '06', 'Tartaruga-Ilha-Mágica', 'Magic Island Turtle', 'Mítico', 'Inventado', 'Tartaruga abissal carregando ruínas brilhantes e cristais flutuantes ciano sobre o casco.', NULL, false, false),
    (11, '07', 'Titanoboa-Aquática', 'Aquatic Titanoboa', 'Mítico', 'Pré-histórico', 'Serpente pré-histórica colossal verde-escura adaptada para deslizar no fundo do abismo.', NULL, false, false),
    (11, '08', 'Deinosuchus-Abissal', 'Abyssal Deinosuchus', 'Exótico', 'Dinossauro/Réptil', 'Crocodilo gigante do Cretáceo com placas blindadas negras, studs e olhos brilhando em âmbar.', NULL, false, false),
    (12, '01', 'Peixe-Broca', 'Drillfin', 'Lendário', 'Inventado', 'Peixe blindado cinza-metálico com uma broca giratória dourada no lugar do focinho.', NULL, false, false),
    (12, '02', 'Jaekelopterus', 'Jaekelopterus', 'Mítico', 'Pré-histórico', 'O maior escorpião-marinho já existido, blindado em quitina negra com garras serrilhadas.', NULL, false, false),
    (12, '03', 'Górgona-Marinha', 'Sea Gorgon', 'Mítico', 'Mitologia', 'Criatura serpentina blindada com dezenas de enguias neon verdes no lugar dos cabelos.', NULL, false, false),
    (12, '04', 'Dragão-Obsidiana', 'Obsidian Sea-Dragon', 'Mítico', 'Inventado', 'Dragão marinho feito de vidro vulcânico negro com veios de lava laranja brilhante.', NULL, false, false),
    (12, '05', 'Purussaurus', 'Purussaurus', 'Mítico', 'Pré-histórico', 'Jacaré pré-histórico colossal de crânio largo e mandíbula esmagadora em blocos escuros.', NULL, false, false),
    (12, '06', 'Hidra-de-Lerna', 'Lernaean Hydra', 'Exótico', 'Mitologia', 'Monstro aquático de cinco cabeças serpentinas verde-escuras com olhos vermelhos brilhantes.', NULL, false, false),
    (12, '07', 'Espinossauro-Vulcânico', 'Volcanic Spinosaurus', 'Exótico', 'Dinossauro/Réptil', 'Espinossauro negro com a vela dorsal transformada em cristas de magma incandescente.', NULL, false, false),
    (12, '08', 'Golem-Abissal-de-Magma', 'Magma Abyssal Golem', 'Exótico', 'Inventado', 'Colosso marinho feito de rocha basáltica rachada com studs e núcleos de fogo azul.', NULL, false, false),
    (13, '01', 'Peixe-Buraco-Negro', 'Blackhole Fish', 'Mítico', 'Inventado', 'Esfera negra absoluta cercada por um disco de acreção roxo e branco girando em blocos.', NULL, false, false),
    (13, '02', 'Rhizodus', 'Rhizodus', 'Mítico', 'Pré-histórico', 'Peixe predador pré-histórico negro-acinzentado com dentes gigantescos brancos em blocos.', NULL, false, false),
    (13, '03', 'Ketos-Sombrio', 'Shadow Cetus', 'Mítico', 'Mitologia', 'Monstro marinho da mitologia grega feito de sombras densas e ossos brancos expostos.', NULL, false, false),
    (13, '04', 'Dunkleosteus-Sombrio', 'Shadow Dunkleosteus', 'Exótico', 'Pré-histórico', 'Peixe blindado pré-histórico com placas cranianas negras, studs e lâminas bucais violeta.', NULL, false, false),
    (13, '05', 'Espectro-de-Davy-Jones', 'Davy Jones Wraith', 'Exótico', 'Mitologia', 'Capitão fantasma abissal verde-espectral com barba de tentáculos e chapéu rúnico.', NULL, false, false),
    (13, '06', 'Tubarão-Eclipsado', 'Eclipsed Shark', 'Exótico', 'Inventado', 'Tubarão negro-veludo com contorno brilhante dourado e olhos quadrados brancos vazios.', NULL, false, false),
    (13, '07', 'Mosassauro-das-Sombras', 'Shadow Mosasaurus', 'Exótico', 'Dinossauro/Réptil', 'Mosassauro colosal feito de fumaça negra sólida com escamas roxo-neon e studs.', NULL, false, false),
    (13, '08', 'Sedna-Divina', 'Divine Sedna', 'Divino', 'Mitologia', 'Deusa inuit dos mares envolta em manto branco-gelo, coroa de ouro e aura azulada.', NULL, false, false),
    (14, '01', 'Peixe-Cálice-Dourado', 'Golden Chalice Fish', 'Exótico', 'Inventado', 'Corpo em formato de cálice real esculpido em ouro imperial (#F59E0B) com studs, incrustações de rubi carmesim (#DC2626), coroa dorsal pontiaguda e boca radiante.', 'chalice_fish', false, false),
    (14, '02', 'Livyatan-Melvillei', 'Livyatan Melvillei', 'Exótico', 'Pré-histórico', 'Cachalote colossal de carapaça negro-ardósia (#1E293B) e ventre marfim com studs, cicatrizes de âmbar incandescente e mandíbula armada com presas gigantes.', 'livyatan', false, false),
    (14, '03', 'Nereu-Sagrado', 'Sacred Nereus', 'Exótico', 'Mitologia', 'Sábio ancião dos mares em armadura de pérola e verde-mar (#0D9488) com studs, barba longa de espuma, cauda serpentina e cetro de cristal ciano.', 'nereus', false, false),
    (14, '04', 'Pégaso-Marinho', 'Sea Pegasus', 'Divino', 'Mitologia', 'Corcel aquático branco-pérola empinado com chifre dourado, cascos erguidos, cauda enrolada de hipocampo e grandes asas emplumadas em degradê rosa-magenta (#F472B6).', 'sea_pegasus', false, false),
    (14, '05', 'Baleia-Catedral', 'Cathedral Whale', 'Divino', 'Inventado', 'Leviatã de mármore alabastro (#E2E8F0) e latão carregando uma catedral gótica no dorso com torres douradas, arcobotantes e vitrais multicoloridos luminosos.', 'cathedral_whale', false, false),
    (14, '06', 'Plesiossauro-Aureolado', 'Haloed Plesiosaurus', 'Divino', 'Dinossauro/Réptil', 'Plesiossauro esguio azul-turquesa (#06B6D4) e marfim com pescoço longo em S, quatro nadadeiras largas e três auréolas solares giratórias.', 'halo_plesio', false, false),
    (14, '07', 'Aegir-Soberano', 'Sovereign Aegir', 'Divino', 'Mitologia', 'Titã nórdico das tempestades em armadura pesada ferro-escuro (#0F172A) e bronze rúnico, elmo com chifres, barba trançada e machado-âncora elétrico.', 'aegir', false, false),
    (14, '08', 'Bahamut-Celestial', 'Celestial Bahamut', 'Celestial', 'Mitologia', 'Peixe-dragão cósmico índigo-violeta (#4F46E5) repleto de constelações brilhantes, quatro asas cristalinas ciano, anéis solares dourados e olhar estelar.', 'bahamut', false, false),
    (15, '01', 'Caranguejo-Sol', 'Sun-Core Crab', 'Divino', 'Inventado', 'Caranguejo dourado incandescente carregando um pequeno sol brilhante em blocos nas costas.', NULL, false, false),
    (15, '02', 'Quetzalcoatl-Marinho', 'Sea Quetzalcoatl', 'Divino', 'Mitologia', 'Serpente emplumada azul-turquesa e ouro nadando com asas de luz divina e studs.', NULL, false, false),
    (15, '03', 'Helicoprion-Dourado', 'Golden Helicoprion', 'Divino', 'Pré-histórico', 'Tubarão pré-histórico branco e ouro com sua icônica serra espiral brilhante na mandíbula.', NULL, false, false),
    (15, '04', 'Água-Viva-Supernova', 'Supernova Jellyfish', 'Celestial', 'Inventado', 'Domo estelar em rosa, azul e branco cegante soltando poeira cósmica nos tentáculos.', NULL, false, false),
    (15, '05', 'Yamata-no-Orochi', 'Yamata-no-Orochi', 'Celestial', 'Mitologia', 'Dragão-serpente de oito cabeças em prata estelar e azul-noite com olhos brilhantes.', NULL, false, false),
    (15, '06', 'Megalodon-Estelar', 'Starlight Megalodon', 'Celestial', 'Pré-histórico', 'Megalodon gigantesco feito de céu noturno azul-índigo cheio de constelações douradas.', NULL, false, false),
    (15, '07', 'Tiamat-dos-Mares', 'Tiamat of the Seas', 'Celestial', 'Mitologia', 'Dragão-deusa primordial babilônica de cinco cabeças com escamas de nebulosa e ouro.', NULL, false, false),
    (15, '08', 'Ouroboros-Imortal', 'Immortal Ouroboros', 'Imortal', 'Mitologia', 'Serpente infinita de platina e chamas azuis eternas mordendo a própria cauda em blocos.', NULL, false, false),
    (16, '01', 'Peixe-Constelação', 'Constellation Fish', 'Celestial', 'Inventado', 'Corpo transparente azul-noite onde estrelas douradas formam desenhos geométricos internos.', NULL, false, false),
    (16, '02', 'Astraeus-Marinho', 'Sea Astraeus', 'Celestial', 'Mitologia', 'Titã grego dos astros em forma de leviatã alado com asas feitas de estrelas brilhantes.', NULL, false, false),
    (16, '03', 'Ictiossauro-Astral', 'Astral Ichthyosaurus', 'Celestial', 'Dinossauro/Réptil', 'Ictiossauro prateado deixando um rastro longo de poeira estelar e auroras neon.', NULL, false, false),
    (16, '04', 'Tartaruga-Eterna-do-Tempo', 'Eternal Time Turtle', 'Imortal', 'Inventado', 'Tartaruga colosal de platina com um grande relógio astral girando no casco em blocos.', NULL, false, false),
    (16, '05', 'Jörmungandr', 'Jormungandr', 'Imortal', 'Mitologia', 'A Serpente do Mundo nórdica blindada em escamas eternas verde-jade e ouro antigo.', NULL, false, false),
    (16, '06', 'Kronossauro-Imortal', 'Immortal Kronosaurus', 'Imortal', 'Dinossauro/Réptil', 'Pliossauro gigante revestido em metal branco indestrutível e cristais ciano eternos.', NULL, false, false),
    (16, '07', 'Poseidon-Abissal', 'Abyssal Poseidon', 'Imortal', 'Mitologia', 'Rei absoluto dos oceanos com armadura de platina, coroa brilhante e tridente eterno.', NULL, false, false),
    (16, '08', 'Fantasma-de-Cthulhu', 'Phantom of Cthulhu', 'Etéreo', 'Mitologia', 'Entidade cósmica translúcida verde-espectral com asas de névoa e rosto de tentáculos.', NULL, false, false),
    (17, '01', 'Polvo-Fênix', 'Phoenix Octopus', 'Imortal', 'Inventado', 'Polvo eterno em chamas douradas e azuis subaquáticas que nunca se apagam.', NULL, false, false),
    (17, '02', 'Dagon-Imortal', 'Immortal Dagon', 'Imortal', 'Mitologia', 'Antigo deus-peixe colosal blindado em escamas de prata e olhos brilhando em turquesa.', NULL, false, false),
    (17, '03', 'Liopleurodon-de-Platina', 'Platinum Liopleurodon', 'Imortal', 'Dinossauro/Réptil', 'Predador jurássico gigante com placas de platina pura e núcleo de energia eterna.', NULL, false, false),
    (17, '04', 'Baleia-Espectral', 'Spectral Whale', 'Etéreo', 'Inventado', 'Baleia fantasmagórica azul-gelo translúcida com esqueleto espiritual brilhando dentro.', NULL, false, false),
    (17, '05', 'Caronte-das-Profundezas', 'Charon of the Depths', 'Etéreo', 'Mitologia', 'Barqueiro espectral encapuzado flutuando sobre uma gôndola de ossos e névoa ciano.', NULL, false, false),
    (17, '06', 'Espinossauro-Fantasma', 'Phantom Spinosaurus', 'Etéreo', 'Dinossauro/Réptil', 'Espinossauro feito de fumaça espiritual verde-água com vela dorsal de energia pura.', NULL, false, false),
    (17, '07', 'Níðhöggr-Abissal', 'Abyssal Nidhogg', 'Etéreo', 'Mitologia', 'Dragão nórdico espectral feito de névoa violeta e ossos luminosos translúcidos.', NULL, false, false),
    (17, '08', 'Anjo-das-Marés', 'Tide Seraph', 'Transcendente', 'Inventado', 'Ser celestial branco e ouro com seis asas de luz líquida e auréola prismática.', NULL, false, false),
    (18, '01', 'Peixe-Alma-Perdida', 'Lost Soul Fish', 'Etéreo', 'Inventado', 'Pequena chama azul-pálida translúcida em formato de peixe cercada por partículas.', NULL, false, false),
    (18, '02', 'Holandês-Voador-Submerso', 'Sunken Flying Dutchman', 'Etéreo', 'Mitologia', 'Navio-fantasma vivo em forma de leviatã espectral verde-brilhante com velas rasgadas.', NULL, false, false),
    (18, '03', 'Amonite-Espiritual', 'Spirit Ammonite', 'Etéreo', 'Pré-histórico', 'Concha espiralada feita de vidro espiritual ciano flutuando sem peso em blocos.', NULL, false, false),
    (18, '04', 'Dragão-de-Cristal-Puro', 'Pure Crystal Leviathan', 'Transcendente', 'Inventado', 'Serpente marinha feita de diamantes brancos flutuantes unidos por raios dourados.', NULL, false, false),
    (18, '05', 'Leviatã-Bíblico', 'Biblical Leviathan', 'Transcendente', 'Mitologia', 'Monstro marinho supremo branco e ouro com escamas impenetráveis e aura radiante.', NULL, false, false),
    (18, '06', 'Mosassauro-Ascendido', 'Ascended Mosasaurus', 'Transcendente', 'Dinossauro/Réptil', 'Mosassauro branco-perolado com asas de luz pura e anéis geométricos dourados.', NULL, false, false),
    (18, '07', 'Pontos-Primordial', 'Primordial Pontus', 'Transcendente', 'Mitologia', 'Personificação grega do mar profundo feita de luz azul-celeste e ouro divino.', NULL, false, false),
    (18, '08', 'Arquimago-Nautilus', 'Archmage Nautilus', 'Arcano', 'Inventado', 'Concha roxa-escura ornamentada em ouro com círculos mágicos girando ao redor.', NULL, false, false),
    (19, '01', 'Peixe-Coroa-Real', 'Royal Crownfish', 'Transcendente', 'Inventado', 'Peixe elegante branco e ouro usando uma coroa flutuante de luz pura em blocos.', NULL, false, false),
    (19, '02', 'Atlas-Submerso', 'Sunken Atlas', 'Transcendente', 'Mitologia', 'Titã marinho de mármore branco e ouro sustentando uma esfera de água luminosa.', NULL, false, false),
    (19, '03', 'Arquelão-Iluminado', 'Enlightened Archelon', 'Transcendente', 'Pré-histórico', 'Tartaruga pré-histórica branco-dourada irradiando anéis de energia celestial.', NULL, false, false),
    (19, '04', 'Kraken-Arcano', 'Arcane Kraken', 'Arcano', 'Mitologia', 'Polvo colossal púrpura-escuro com runas neon magenta gravadas em todos os tentáculos.', NULL, false, false),
    (19, '05', 'Golem-de-Atlântida', 'Atlantean Rune-Golem', 'Arcano', 'Inventado', 'Guardião antigo de pedra azulada e oricalco animado por cristais arcanos brilhantes.', NULL, false, false),
    (19, '06', 'Pliossauro-Rúnico', 'Runic Pliosaurus', 'Arcano', 'Dinossauro/Réptil', 'Pliossauro violeta-metálico coberto por selos mágicos brilhantes em ciano e rosa.', NULL, false, false),
    (19, '07', 'Circe-dos-Mares', 'Sea Circe', 'Arcano', 'Mitologia', 'Feiticeira marinha cercada por orbes arcanos roxos e manto de energia mística.', NULL, false, false),
    (19, '08', 'Rei-Tiranossauro-Marinho', 'Sea-Tyrant Rex', 'Ancestral', 'Dinossauro/Réptil', 'T-Rex aquático colosal de pedra fóssil antiga, ouro velho e chifres milenares.', NULL, false, false),
    (20, '01', 'Enguia-Cronos', 'Chronos Eel', 'Arcano', 'Inventado', 'Serpente de energia violeta com engrenagens rúnicas e ponteiros de tempo brilhantes.', NULL, false, false),
    (20, '02', 'Hécate-Abissal', 'Abyssal Hecate', 'Arcano', 'Mitologia', 'Entidade mística de três faces cercada por tochas de fogo arcano roxo subaquático.', NULL, false, false),
    (20, '03', 'Dunkleosteus-Arcano', 'Arcane Dunkleosteus', 'Arcano', 'Pré-histórico', 'Peixe blindado púrpura com placas ósseas cobertas por runas brilhantes neon.', NULL, false, false),
    (20, '04', 'Megalodon-Ancestral', 'Ancient Megalodon', 'Ancestral', 'Pré-histórico', 'O primeiro Megalodon, colosso de rocha fóssil escura e veios de âmbar brilhante.', NULL, false, false),
    (20, '05', 'Oceano-Titã', 'Titan Oceanus', 'Ancestral', 'Mitologia', 'Titã primordial das águas com armadura de pedra milenar, ouro antigo e barba de espuma.', NULL, false, false),
    (20, '06', 'Espinossauro-Imperador', 'Emperor Spinosaurus', 'Ancestral', 'Dinossauro/Réptil', 'Espinossauro titânico com vela dorsal de cristais âmbar e placas ósseas ancestrais.', NULL, false, false),
    (20, '07', 'Besta-Primeva-do-Fundo', 'Primeval Deep-Beast', 'Ancestral', 'Inventado', 'Criatura colosal de obsidiana antiga e lava dourada adormecida desde a origem do mundo.', NULL, false, false),
    (20, '08', 'Baleia-Galáxia', 'Galaxy Whale', 'Cósmico', 'Inventado', 'Baleia colosal feita de galáxias espirais, nebulosas roxas e milhares de estrelas.', NULL, false, false),
    (21, '01', 'Trilobita-Titã', 'Titan Trilobite', 'Ancestral', 'Pré-histórico', 'Trilobita gigantesco blindado em placas de pedra primordial e ouro antigo com studs.', NULL, false, false),
    (21, '02', 'Tifão-Marinho', 'Sea Typhon', 'Ancestral', 'Mitologia', 'Pai dos monstros em versão abissal com asas colossais e tempestade de lava dourada.', NULL, false, false),
    (21, '03', 'Titanossauro-Aquático', 'Aquatic Titanosaurus', 'Ancestral', 'Dinossauro/Réptil', 'Dinossauro saurópode marinho colosal de pescoço infinito com cristais fósseis nas costas.', NULL, false, false),
    (21, '04', 'Kraken-Buraco-de-Minhoca', 'Wormhole Kraken', 'Cósmico', 'Mitologia', 'Polvo cósmico com um portal dimensional girando no centro da cabeça e tentáculos estelares.', NULL, false, false),
    (21, '05', 'Mosassauro-Cósmico', 'Cosmic Mosasaurus', 'Cósmico', 'Dinossauro/Réptil', 'Mosassauro feito de espaço profundo negro com constelações brilhando nas escamas.', NULL, false, false),
    (21, '06', 'Dragão-Nebulosa-Vortex', 'Vortex Nebula Dragon', 'Cósmico', 'Inventado', 'Serpente cósmica feita de nuvens espaciais em rosa, azul e dourado brilhante.', NULL, false, false),
    (21, '07', 'Nyx-Abissal', 'Abyssal Nyx', 'Cósmico', 'Mitologia', 'Deusa primordial da noite com asas gigantescas feitas do próprio universo estrelado.', NULL, false, false),
    (21, '08', 'Cronos-Onipotente', 'Omnipotent Chronos', 'Onipotente', 'Mitologia', 'Senhor supremo do tempo em branco-dourado com anéis cósmicos e aura prismática.', NULL, false, false),
    (22, '01', 'Leviatã-Gênesis', 'Genesis Leviathan', 'Ancestral', 'Mitologia', 'Primeiro dragão marinho da criação feito de rocha primordial, ouro e água pura.', NULL, false, false),
    (22, '02', 'Apex-Predador-Zero', 'Apex Predator Zero', 'Ancestral', 'Dinossauro/Réptil', 'Híbrido pré-histórico supremo blindado em ossos antigos e cristais de âmbar vivo.', NULL, false, false),
    (22, '03', 'Jörmungandr-Cósmico', 'Cosmic Jormungandr', 'Cósmico', 'Mitologia', 'Serpente cósmica colosal feita de galáxias inteiras envoltas em poeira estelar dourada.', NULL, false, false),
    (22, '04', 'Espinossauro-Supernova', 'Supernova Spinosaurus', 'Cósmico', 'Dinossauro/Réptil', 'Espinossauro cósmico cuja vela dorsal é uma explosão estelar em azul, magenta e branco.', NULL, false, false),
    (22, '05', 'Serafim-das-Estrelas', 'Star-Sea Seraph', 'Cósmico', 'Inventado', 'Entidade espacial alada com seis asas feitas de constelações e núcleo solar brilhante.', NULL, false, false),
    (22, '06', 'Caos-Primordial', 'Primordial Chaos', 'Onipotente', 'Mitologia', 'Entidade suprema de energia branca, negra e dourada mutável com anéis divinos.', NULL, false, false),
    (22, '07', 'Ômega-Megalodon', 'Omega Megalodon', 'Onipotente', 'Pré-histórico', 'Tubarão supremo branco-divino e ouro com mandíbula de luz pura e aura arco-íris.', NULL, false, false),
    (22, '08', 'O-Arquiteto-dos-Oceanos', 'The Ocean Architect', 'Onipotente', 'Inventado', 'Criatura final do jogo: leviatã colosal branco, negro e ouro com asas galácticas, coroa solar e olhos prismáticos.', NULL, false, false)
ON CONFLICT (area_id, slot) DO NOTHING;

-- Varas (21)
INSERT INTO public.wiki_rods (number, key, name, rarity, currency, price_exact, price_display, mut_pct, obtain, asset_id, fx_color, sort_order) VALUES
    (1, 'Bamboo', 'Bamboo Rod', 'Common', 'money', '0', 'Free', 0.5, 'inicial', '94949563918962', '#96D7FF', 0),
    (2, 'Dockside', 'Dockside Rod', 'Common', 'money', '30', '$30', 0.75, '', '134498520183712', '#FF6E5A', 1),
    (3, 'Creek', 'Creek Rod', 'Common', 'money', '150', '$150', 1, '', '95602055715066', '#FFA046', 2),
    (4, 'Glasswater', 'Glasswater Rod', 'Uncommon', 'money', '4000', '$4K', 1.5, '', '85236798444501', '#64E6FF', 3),
    (5, 'Surfline', 'Surfline Rod', 'Uncommon', 'money', '20000', '$20K', 2, '', '130605501392730', '#FF9632', 4),
    (6, 'CarbonStrike', 'Carbon Strike', 'Uncommon', 'money', '200000', '$200K', 2.5, '', '90031171555277', '#FF3C3C', 5),
    (7, 'ReefRunner', 'Reef Runner', 'Rare', 'money', '1000000', '$1M', 3, '', '107740597843333', '#28DCBE', 6),
    (8, 'SaltwaterPro', 'Saltwater Pro', 'Rare', 'money', '12000000', '$12M', 4, '', '91889197248902', '#A0C8FF', 7),
    (9, 'Tidebreaker', 'Tidebreaker', 'Rare', 'money', '60000000', '$60M', 5, '', '74364023091035', '#28C8BE', 8),
    (10, 'Titan', 'Titan Offshore', 'Epic', 'money', '650000000', '$650M', 6, '', '71693404021523', '#4696FF', 9),
    (11, 'Phosphor', 'Phosphor Rod', 'Epic', 'money', '3200000000', '$3.2B', 7, '', '81302629380412', '#50FF6E', 10),
    (12, 'Blackfin', 'Blackfin Rod', 'Epic', 'money', '30000000000', '$30B', 8, '', '81458820186127', '#3C6EFF', 11),
    (13, 'Pearlwater', 'Pearlwater Rod', 'Legendary', 'money', '150000000000', '$150B', 9, '', '124404238702885', '#EBE1FF', 12),
    (14, 'Trenchmaster', 'Trenchmaster', 'Legendary', 'money', '1300000000000', '$1.3T', 10, '', '96990830274842', '#FFBE28', 13),
    (15, 'Obsidian', 'Obsidian Edge', 'Legendary', 'money', '6800000000000', '$6.8T', 12, '', '119896269277198', '#FF781E', 14),
    (16, 'GlacierFang', 'Glacier Fang', 'Mythical', 'money', '57000000000000', '$57T', 14, '', '88348264868408', '#AAEBFF', 15),
    (17, 'StormHarpoon', 'Storm Harpoon', 'Mythical', 'money', '1500000000000000', '$1.5Qa', 16, '', '77441637075904', '#46AAFF', 16),
    (18, 'KrakensGrasp', 'Kraken''s Grasp', 'Mythical', 'money', '50000000000000000', '$50Qa', 18, '', '125090321308841', '#BE3CA0', 17),
    (19, 'Horizon', 'Event Horizon', 'Exotic', 'money', '120000000000000000', '$120Qa', 21, '', '125929480908643', '#AA5AFF', 18),
    (20, 'Leviathan', 'Leviathan Spine', 'Exotic', 'money', '4000000000000000000', '$4Qi', 25, '', '81474832283461', '#28E6FF', 19),
    (21, 'NorthPole', 'North Pole Express', 'Event', 'snowflakes', '2500', '2,500 Snowflakes', 12, 'evento_de_natal', '113197752009012', '#FF4646', 20)
ON CONFLICT (key) DO NOTHING;

-- Iscas (26)
INSERT INTO public.wiki_baits (id, key, label, rarity, weight, depth, price_exact, asset_id, sort_order) VALUES
    (1, 'Minhoca', 'Worm', 'Common', 0.05, 32, '0', '117661616061220', 0),
    (2, 'Bolinha de Massa', 'Dough Ball', 'Common', 0.15, 72, '250', '105289736397909', 1),
    (3, 'Cadeado', 'Padlock', 'Uncommon', 0.5, 140, '1500', '117652329646310', 2),
    (4, 'Tijolo', 'Brick', 'Uncommon', 2, 250, '10000', '116177291495299', 3),
    (5, 'Halter', 'Dumbbell', 'Rare', 5, 400, '50000', '80981053536680', 4),
    (6, 'Bola de Boliche', 'Bowling Ball', 'Rare', 10, 600, '250000', '74768895731156', 5),
    (7, 'Mala', 'Suitcase', 'Epic', 25, 860, '1500000', '126066789667358', 6),
    (8, 'Lingote de Metal', 'Metal Ingot', 'Epic', 60, 1220, '10000000', '124650700048847', 7),
    (9, 'Bigorna', 'Anvil', 'Legendary', 150, 1620, '100000000', '96643357205205', 8),
    (10, 'Bau do Tesouro', 'Treasure Chest', 'Legendary', 500, 2000, '1000000000', '96731987808000', 9),
    (11, 'CarEngine', 'Car Engine', 'Mythical', 800, 2520, '15000000000', '139381106693795', 10),
    (12, 'ShipAnchor', 'Ship Anchor', 'Mythical', 1250, 3110, '150000000000', '124536933164945', 11),
    (13, 'StoneStatue', 'Stone Statue', 'Exotic', 1900, 3700, '2000000000000', '109635551273027', 12),
    (14, 'TRexSkull', 'T-Rex Skull', 'Exotic', 2800, 4370, '30000000000000', '121466340999060', 13),
    (15, 'AncientObelisk', 'Ancient Obelisk', 'Divine', 4100, 5040, '500000000000000', '100568019748641', 14),
    (16, 'ShippingContainer', 'Shipping Container', 'Divine', 6000, 5780, '10000000000000000', '85530218813358', 15),
    (17, 'Car', 'Car', 'Celestial', 8500, 6520, '200000000000000000', '72168937789243', 16),
    (18, 'Airplane', 'Airplane', 'Celestial', 12000, 7259, '2000000000000000000', '71335059542822', 17),
    (19, 'GiantBoulder', 'Giant Boulder', 'Immortal', 17500, 8074, '20000000000000000000', '127745629836697', 18),
    (20, 'UprightPiano', 'Upright Piano', 'Immortal', 26000, 8889, '200000000000000000000', '138140450529652', 19),
    (21, 'Pyramid', 'Pyramid', 'Ethereal', 40000, 9778, '2000000000000000000000', '71492857601205', 20),
    (22, 'Meteor', 'Meteor', 'Transcendent', 65000, 10667, '20000000000000000000000', '86351924868871', 21),
    (23, 'Planet', 'Planet', 'Arcane', 110000, 11630, '200000000000000000000000', '118791598575286', 22),
    (24, 'Star', 'Star', 'Ancient', 200000, 12593, '2000000000000000000000000', '84948392580277', 23),
    (25, 'BlackHole', 'Black Hole', 'Cosmic', 400000, 13630, '20000000000000000000000000', '128045196949997', 24),
    (26, 'Singularity', 'Singularity', 'Omnipotent', 1000000, 14815, '200000000000000000000000000', '120851158970923', 25)
ON CONFLICT (id) DO NOTHING;

-- Mutações (16)
INSERT INTO public.wiki_mutations (id, key, name, weight, multiplier, palette, seasonal, sort_order) VALUES
    (0, 'Normal', 'Normal', 0, 1, '["#CEDAE9"]'::jsonb, false, 0),
    (5, 'Golden', 'Dourada', 25000, 2, '["#AA620D","#F5B51D","#FFD954","#FFF1A4","#FFF9D6"]'::jsonb, false, 1),
    (6, 'Toxic', 'Tóxica', 12000, 3, '["#173D22","#65D72F","#A8FF21","#DCFF51","#762F91"]'::jsonb, false, 2),
    (4, 'Shadow', 'Sombria', 6500, 5, '["#10101B","#291641","#7134A5","#BD72FF"]'::jsonb, false, 3),
    (15, 'Diamond', 'Diamante', 3500, 8, '["#8FEAFF","#F4FDFF","#43BCE8","#447ACE","#C5ADFF"]'::jsonb, false, 4),
    (1, 'Frozen', 'Congelada', 1800, 12, '["#86DFFF","#308DCA","#B9F3FF","#F0FCFF","#52E8FF"]'::jsonb, false, 5),
    (2, 'Flaming', 'Flamejante', 450, 16, '["#30191A","#D82C17","#FF691D","#FFC32E","#FFF2A0"]'::jsonb, false, 6),
    (3, 'Electric', 'Elétrica', 260, 20, '["#122B65","#168FFF","#37F5FF","#FFE85C","#FFFFFF"]'::jsonb, false, 7),
    (7, 'Radioactive', 'Radioativa', 170, 24, '["#171A18","#39FF14","#8DFF3D","#E6FF36"]'::jsonb, false, 8),
    (8, 'Crystallized', 'Cristalizada', 115, 28, '["#532A89","#9F55ED","#CE92FF","#EEB2FF","#F6E5FF"]'::jsonb, false, 9),
    (9, 'Prismatic', 'Prismática', 80, 35, '["#FF4D70","#FF9E42","#FFEB55","#54F89A","#4DEFFF","#5274FF","#B45CFF"]'::jsonb, false, 10),
    (10, 'Galactic', 'Galáctica', 54, 42, '["#101638","#502A94","#B832B8","#356BFF","#FF77C8"]'::jsonb, false, 11),
    (11, 'Celestial', 'Celestial', 36, 50, '["#FFFDF1","#FFD66B","#93E7FF","#FFF0BA"]'::jsonb, false, 12),
    (12, 'Demonic', 'Demoníaca', 20, 60, '["#130E12","#6E0818","#F01929","#FF4D17","#420E46"]'::jsonb, false, 13),
    (14, 'Christmas', 'Natalina', 10, 75, '["#D92532","#16743D","#FFFDF5","#FFD44A"]'::jsonb, true, 14),
    (13, 'Cosmic', 'Cósmica', 5, 100, '["#060611","#261763","#7B36FF","#36F4FF","#E9FEFF"]'::jsonb, false, 15)
ON CONFLICT (key) DO NOTHING;

-- Tamanhos (10)
INSERT INTO public.wiki_size_mutations (name, tickets, scale, bonus, sort_order) VALUES
    ('Normal', 9900000, 1, 1, 0),
    ('Big', 60000, 1.25, 1.5, 1),
    ('Large', 25000, 1.5, 2, 2),
    ('Giant', 10000, 2, 3, 3),
    ('Huge', 3500, 2.75, 5, 4),
    ('Enormous', 1000, 3.5, 8, 5),
    ('Massive', 400, 4.5, 12, 6),
    ('Gigantic', 90, 6, 20, 7),
    ('Titanic', 9, 8, 35, 8),
    ('Colossal', 1, 12, 75, 9)
ON CONFLICT (name) DO NOTHING;

-- Raridades (16)
INSERT INTO public.wiki_rarities (rank, name, pt, economy, color, sort_order) VALUES
    (1, 'Common', 'Comum', 1, '#E5E7EB', 0),
    (2, 'Uncommon', 'Incomum', 2, '#55E86B', 1),
    (3, 'Rare', 'Raro', 4, '#3695FF', 2),
    (4, 'Epic', 'Épico', 8, '#B44DFF', 3),
    (5, 'Legendary', 'Lendário', 16, '#FFBE27', 4),
    (6, 'Mythical', 'Mítico', 32, '#FF365D', 5),
    (7, 'Exotic', 'Exótico', 65, '#FF8024', 6),
    (8, 'Divine', 'Divino', 130, '#FFF1CA', 7),
    (9, 'Celestial', 'Celestial', 275, '#62EDFF', 8),
    (10, 'Immortal', 'Imortal', 550, '#D60C31', 9),
    (11, 'Ethereal', 'Etéreo', 1100, '#DAB7FF', 10),
    (12, 'Transcendent', 'Transcendente', 2250, '#3CF6D3', 11),
    (13, 'Arcane', 'Arcano', 4500, '#7952EB', 12),
    (14, 'Ancient', 'Ancestral', 9000, '#C17A45', 13),
    (15, 'Cosmic', 'Cósmico', 20000, '#584499', 14),
    (16, 'Omnipotent', 'Onipotente', 50000, '#FF78CC', 15)
ON CONFLICT (name) DO NOTHING;

-- Áreas do Index (22)
INSERT INTO public.wiki_index_areas (area_order, area_key, name, name_pt, subtitle, color, asset_id, status, sort_order) VALUES
    (1, 'ShallowWaters', 'Shallow Waters', 'Águas Rasas', '7 Comuns + 1 Incomum • Modelos Iniciais de Recife (Curral Slots 01–08)', 'rgb(54, 238, 219)', '101429481925912', 'Implementada', 0),
    (2, 'CoastalShore', 'Coastal Shore', 'Costa Litorânea', '5 Comuns + 3 Incomuns • Fauna de Praia e Costão', 'rgb(40, 220, 235)', '71242373011991', 'Planejada', 1),
    (3, 'CoralReefs', 'Coral Reefs', 'Recifes de Coral', '3 Comuns + 4 Incomuns + 1 Raro • Cores Tropicais', 'rgb(255, 128, 108)', '115992915031966', 'Planejada', 2),
    (4, 'KelpForest', 'Kelp Forest', 'Floresta de Algas', '1 Comum + 4 Incomuns + 3 Raros • Camuflagem Submersa', 'rgb(53, 202, 121)', '131893235491639', 'Planejada', 3),
    (5, 'CoastalWaters', 'Coastal Waters', 'Águas Costeiras', '3 Incomuns + 4 Raros + 1 Épico • Predadores Velozes', 'rgb(35, 184, 229)', '71344826923908', 'Planejada', 4),
    (6, 'TwilightZone', 'Twilight Zone', 'Zona do Crepúsculo', '1 Incomum + 4 Raros + 3 Épicos • Penumbra Azul', 'rgb(104, 139, 255)', '114338066037250', 'Desativada', 5),
    (7, 'OpenOcean', 'Open Ocean', 'Mar Aberto', '3 Raros + 4 Épicos + 1 Lendário • Gigantes Pelágicos', 'rgb(22, 141, 239)', '106201337722757', 'Planejada', 6),
    (8, 'MesopelagicZone', 'Mesopelagic Zone', 'Zona Mesopelágica', '1 Raro + 4 Épicos + 3 Lendários • Bioluminescência', 'rgb(48, 111, 216)', '115898725013008', 'Planejada', 7),
    (9, 'BlueAbyss', 'Blue Abyss', 'Abismo Azul', '3 Épicos + 4 Lendários + 1 Mítico • Safira Profunda', 'rgb(37, 77, 220)', '115704067354645', 'Planejada', 8),
    (10, 'BathyalZone', 'Bathyal Zone', 'Zona Batial', '1 Épico + 4 Lendários + 3 Míticos • Pressão Extrema', 'rgb(72, 81, 184)', '122868086593765', 'Planejada', 9),
    (11, 'AbyssalPlain', 'Abyssal Plain', 'Planície Abissal', '3 Lendários + 4 Míticos + 1 Exótico • Fauna do Fundo', 'rgb(98, 72, 201)', '74211840358572', 'Planejada', 10),
    (12, 'SubmarineCanyon', 'Submarine Canyon', 'Cânion Submarino', '1 Lendário + 4 Míticos + 3 Exóticos • Rocha & Magma', 'rgb(53, 76, 150)', '125757284141219', 'Planejada', 11),
    (13, 'SeaOfDarkness', 'Sea of Darkness', 'Mar das Trevas', '3 Míticos + 4 Exóticos + 1 Divino • Sombras Vivas', 'rgb(73, 51, 118)', '98288229662896', 'Desativada', 12),
    (14, 'AbyssalZone', 'Abyssal Zone', 'Zona Abissal', '3 Exóticos + 4 Divinos + 1 Celestial • Silhuetas & Paletas Únicas', 'rgb(115, 54, 201)', '85556301873300', 'Desativada', 13),
    (15, 'OceanicTrenches', 'Oceanic Trenches', 'Fossas Oceânicas', '3 Divinos + 4 Celestiais + 1 Imortal • Fogo & Constelações', 'rgb(150, 56, 211)', '126048620984293', 'Planejada', 14),
    (16, 'DeepAbyss', 'Deep Abyss', 'Abismo Profundo', '3 Celestiais + 4 Imortais + 1 Etéreo • Entidades Eternas', 'rgb(83, 32, 170)', '124338040390532', 'Desativada', 15),
    (17, 'HadalZone', 'Hadal Zone', 'Zona Hadal', '3 Imortais + 4 Etéreos + 1 Transcendente • Energia Espiritual', 'rgb(146, 59, 184)', '74057487116248', 'Planejada', 16),
    (18, 'ForgottenTrench', 'Forgotten Trench', 'Fossa Esquecida', '3 Etéreos + 4 Transcendentes + 1 Arcano • Ascensão', 'rgb(176, 55, 152)', '117880234533305', 'Desativada', 17),
    (19, 'SunkenKingdom', 'Sunken Kingdom', 'Reino Submerso', '3 Transcendentes + 4 Arcanos + 1 Ancestral • Realeza Mística', 'rgb(232, 170, 53)', '92969388114773', 'Desativada', 18),
    (20, 'EternalAbyss', 'Eternal Abyss', 'Abismo Eterno', '3 Arcanos + 4 Ancestrais + 1 Cósmico • Eras Antigas & Cosmos', 'rgb(120, 31, 219)', '101737371161500', 'Desativada', 19),
    (21, 'PrimordialDepths', 'Primordial Depths', 'Profundezas Primordiais', '3 Ancestrais + 4 Cósmicos + 1 Onipotente • Origem do Universo', 'rgb(204, 53, 75)', '72894802689039', 'Planejada', 20),
    (22, 'UnexploredAbyss', 'Unexplored Abyss', 'Abismo Inexplorado', '2 Ancestrais + 3 Cósmicos + 3 Onipotentes • Clímax Final', 'rgb(56, 19, 95)', '89818397753441', 'Desativada', 21)
ON CONFLICT (area_order) DO NOTHING;

-- Zonas de Pesca (12)
INSERT INTO public.wiki_progression_zones (id, name, min_pct, max_pct, rank_floor, rank_ceil, enabled, sort_order) VALUES
    (1, 'Shallow Coast', 0, 2, 1, 3, true, 0),
    (2, 'Coral Waters', 2, 5, 1, 4, true, 1),
    (3, 'Open Sea', 5, 10, 2, 5, true, 2),
    (4, 'Deep Blue', 10, 18, 3, 5, true, 3),
    (5, 'Twilight Zone', 18, 28, 4, 6, false, 4),
    (6, 'Sunken Kingdom', 28, 40, 5, 7, false, 5),
    (7, 'Midnight Ocean', 40, 52, 6, 7, false, 6),
    (8, 'Ancient Depths', 52, 65, 6, 8, false, 7),
    (9, 'Forgotten Trench', 65, 77, 7, 9, false, 8),
    (10, 'Mythological Abyss', 77, 88, 8, 9, false, 9),
    (11, 'The Void', 88, 96, 9, 10, false, 10),
    (12, 'The Last Abyss', 96, 100, 10, 10, false, 11)
ON CONFLICT (id) DO NOTHING;

-- Peixes Ativos (Roblox) (5)
INSERT INTO public.wiki_active_fish (id, name, key, rarity, weight, profile, speed, hz, min_size, max_size, rate, sell_base, kg, regions, sort_order) VALUES
    (1, 'SARDINE', 'Sardine', 'Common', 40, 'Dart', 1.18, 2.95, 0.85, 1.2, 3, 78, 0.3, '[1,2]'::jsonb, 0),
    (2, 'CLOWNFISH', 'Clownfish', 'Common', 25, 'Curious', 1, 2.25, 1, 1.45, 6, 156, 0.6, '[1,2]'::jsonb, 1),
    (3, 'BLUE TANG', 'BlueTang', 'Common', 20, 'Glide', 1.05, 1.95, 1.2, 1.7, 10, 260, 0.9, '[1,2]'::jsonb, 2),
    (4, 'PUFFERFISH', 'Pufferfish', 'Common', 12.5, 'Puff', 0.87, 1.7, 1.6, 2.2, 25, 650, 1.2, '[1,2,3]'::jsonb, 3),
    (5, 'LIONFISH', 'Lionfish', 'Common', 2.5, 'Fan', 0.95, 1.62, 2.5, 3.5, 75, 1950, 1.5, '[1,2,3,4]'::jsonb, 4)
ON CONFLICT (id) DO NOTHING;

-- Halteres (80)
INSERT INTO public.wiki_dumbbells (id, name, model_name, price_exact, xp_per_rep, sort_order) VALUES
    (1, 'Dockwood Dumbbell', '01_Dockwood_Dumbbell', '0', '1', 0),
    (2, 'Brickstack Dumbbell', '02_Brickstack_Dumbbell', '25', '2', 1),
    (3, 'Rubber Hex Dumbbell', '03_Rubber_Hex_Dumbbell', '50', '4', 2),
    (4, 'Crosscut Stone Dumbbell', '04_Crosscut_Stone_Dumbbell', '100', '8', 3),
    (5, 'Barrelhead Dumbbell', '05_Barrelhead_Dumbbell', '200', '16', 4),
    (6, 'Copper Rivet Dumbbell', '06_Copper_Rivet_Dumbbell', '400', '32', 5),
    (7, 'Cinder Block Dumbbell', '07_Cinder_Block_Dumbbell', '800', '64', 6),
    (8, 'Lifebuoy Dumbbell', '08_Lifebuoy_Dumbbell', '1600', '128', 7),
    (9, 'Anchor Plate Dumbbell', '09_Anchor_Plate_Dumbbell', '38400', '256', 8),
    (10, 'Cast Iron Cog', '10_Cast_Iron_Cog', '921600', '512', 9),
    (11, 'Crate Jack Dumbbell', '11_Crate_Jack_Dumbbell', '22118400', '1024', 10),
    (12, 'Racing Tire Dumbbell', '12_Racing_Tire_Dumbbell', '530841600', '2048', 11),
    (13, 'Clampjaw Dumbbell', '13_Clampjaw_Dumbbell', '12740198400', '4096', 12),
    (14, 'Rail Spike Dumbbell', '14_Rail_Spike_Dumbbell', '305764761600', '8192', 13),
    (15, 'Rescue Beacon Dumbbell', '15_Rescue_Beacon_Dumbbell', '7338354278400', '16384', 14),
    (16, 'Forge Hammer Dumbbell', '16_Forge_Hammer_Dumbbell', '176120502681600', '32768', 15),
    (17, 'Hinged Hull Dumbbell', '17_Hinged_Hull_Dumbbell', '1056723016089600', '65536', 16),
    (18, 'Vault Lock Dumbbell', '18_Vault_Lock_Dumbbell', '6340338096537600', '131072', 17),
    (19, 'Diver Bell Dumbbell', '19_Diver_Bell_Dumbbell', '38042028579225600', '262144', 18),
    (20, 'Pumpjack Dumbbell', '20_Pumpjack_Dumbbell', '228252171475353600', '524288', 19),
    (21, 'Pearl Clamp Dumbbell', '21_Pearl_Clamp_Dumbbell', '1369513028852121600', '1048576', 20),
    (22, 'Reef Crown Dumbbell', '22_Reef_Crown_Dumbbell', '8217078173112729600', '2097152', 21),
    (23, 'Nautilus Coil Dumbbell', '23_Nautilus_Coil_Dumbbell', '49302469038676377600', '4194304', 22),
    (24, 'Tidegate Dumbbell', '24_Tidegate_Dumbbell', '295814814232058265600', '8388608', 23),
    (25, 'Shipwreck Chest Dumbbell', '25_Shipwreck_Chest_Dumbbell', '1774888885392349593600', '16777216', 24),
    (26, 'Sharkjaw Dumbbell', '26_Sharkjaw_Dumbbell', '10649333312354097561600', '33554432', 25),
    (27, 'Harbor Crane Dumbbell', '27_Harbor_Crane_Dumbbell', '63895999874124585369600', '67108864', 26),
    (28, 'Blue Current Dumbbell', '28_Blue_Current_Dumbbell', '383375999244747512217600', '134217728', 27),
    (29, 'Lobster Claw Dumbbell', '29_Lobster_Claw_Dumbbell', '2300255995468485073305600', '268435456', 28),
    (30, 'Deep Sonar Dumbbell', '30_Deep_Sonar_Dumbbell', '46005119909369701466112000', '536870912', 29),
    (31, 'Amber Fossil Dumbbell', '31_Amber_Fossil_Dumbbell', '920102398187394029322240000', '1073741824', 30),
    (32, 'Quartz Prism Dumbbell', '32_Quartz_Prism_Dumbbell', '18402047963747880586444800000', '2147483648', 31),
    (33, 'Bismuth Steps Dumbbell', '33_Bismuth_Steps_Dumbbell', '368040959274957611728896000000', '4294967296', 32),
    (34, 'Jade Guardian Dumbbell', '34_Jade_Guardian_Dumbbell', '7360819185499152234577920000000', '8589934592', 33),
    (35, 'Geode Split Dumbbell', '35_Geode_Split_Dumbbell', '147216383709983044691558400000000', '17179869184', 34),
    (36, 'Sapphire Bridge Dumbbell', '36_Sapphire_Bridge_Dumbbell', '2944327674199660893831168000000000', '34359738368', 35),
    (37, 'Garnet Shield Dumbbell', '37_Garnet_Shield_Dumbbell', '58886553483993217876623360000000000', '68719476736', 36),
    (38, 'Emerald Canopy Dumbbell', '38_Emerald_Canopy_Dumbbell', '1177731069679864357532467200000000000', '137438953472', 37),
    (39, 'Obsidian Shard Dumbbell', '39_Obsidian_Shard_Dumbbell', '23554621393597287150649344000000000000', '274877906944', 38),
    (40, 'Diamond Press Dumbbell', '40_Diamond_Press_Dumbbell', '471092427871945743012986880000000000000', '549755813888', 39),
    (41, 'Soot Furnace Dumbbell', '41_Soot_Furnace_Dumbbell', '6124201562335294659168829440000000000000', '1099511627776', 40),
    (42, 'Frost Lock Dumbbell', '42_Frost_Lock_Dumbbell', '79614620310358830569194782720000000000000', '2199023255552', 41),
    (43, 'Storm Coil Dumbbell', '43_Storm_Coil_Dumbbell', '1034990064034664797399532175360000000000000', '4398046511104', 42),
    (44, 'Magnet Fork Dumbbell', '44_Magnet_Fork_Dumbbell', '13454870832450642366193918279680000000000000', '8796093022208', 43),
    (45, 'Magma Fault Dumbbell', '45_Magma_Fault_Dumbbell', '174913320821858350760520937635840000000000000', '17592186044416', 44),
    (46, 'Glacier Saw Dumbbell', '46_Glacier_Saw_Dumbbell', '2273873170684158559886772189265920000000000000', '35184372088832', 45),
    (47, 'Lightning Cage Dumbbell', '47_Lightning_Cage_Dumbbell', '363819707309465369581883550282547200000000000000', '140737488355328', 46),
    (48, 'Sandstone Hourglass Dumbbell', '48_Sandstone_Hourglass_Dumbbell', '2546737951166257587073184851977830400000000000000', '281474976710656', 47),
    (49, 'Monsoon Drum Dumbbell', '49_Monsoon_Drum_Dumbbell', '17827165658163803109512293963844812800000000000000', '562949953421312', 48),
    (50, 'Solar Flare Dumbbell', '50_Solar_Flare_Dumbbell', '124790159607146621766586057746913689600000000000000', '1125899906842624', 49),
    (51, 'Hydraulic Ram Dumbbell', '51_Hydraulic_Ram_Dumbbell', '873531117250026352366102404228395827200000000000000', '2251799813685248', 50),
    (52, 'Turbofan Dumbbell', '52_Turbofan_Dumbbell', '6114717820750184466562716829598770790400000000000000', '4503599627370496', 51),
    (53, 'Containment Cell Dumbbell', '53_Containment_Cell_Dumbbell', '611471782075018446656271682959877079040000000000000000', '22517998136852480', 52),
    (54, 'Servo Reactor Dumbbell', '54_Servo_Reactor_Dumbbell', '79491331669752398065315318784784020275200000000000000000', '45035996273704960', 53),
    (55, 'Copper Circuit Dumbbell', '55_Copper_Circuit_Dumbbell', '317965326679009592261261275139136081100800000000000000000', '90071992547409920', 54),
    (56, 'Cryo Piston Dumbbell', '56_Cryo_Piston_Dumbbell', '1271861306716038369045045100556544324403200000000000000000', '180143985094819840', 55),
    (57, 'Plasma Foundry Dumbbell', '57_Plasma_Foundry_Dumbbell', '5087445226864153476180180402226177297612800000000000000000', '360287970189639680', 56),
    (58, 'Gravity Flywheel Dumbbell', '58_Gravity_Flywheel_Dumbbell', '20349780907456613904720721608904709190451200000000000000000', '720575940379279360', 57),
    (59, 'Arc Furnace Dumbbell', '59_Arc_Furnace_Dumbbell', '1220986854447396834283243296534282551427072000000000000000000', '2882303761517117440', 58),
    (60, 'Titan Press Dumbbell', '60_Titan_Press_Dumbbell', '134308553989213651771156762618771080656977920000000000000000000', '5764607523034234880', 59),
    (61, 'Mooncrater Dumbbell', '61_Mooncrater_Dumbbell', '1343085539892136517711567626187710806569779200000000000000000000', '11529215046068469760', 60),
    (62, 'Orbit Gyro Dumbbell', '62_Orbit_Gyro_Dumbbell', '4029256619676409553134702878563132419709337600000000000000000000', '23058430092136939520', 61),
    (63, 'Comet Wake Dumbbell', '63_Comet_Wake_Dumbbell', '16117026478705638212538811514252529678837350400000000000000000000', '46116860184273879040', 62),
    (64, 'Nebula Lantern Dumbbell', '64_Nebula_Lantern_Dumbbell', '48351079436116914637616434542757589036512051200000000000000000000', '92233720368547758080', 63),
    (65, 'Eclipse Gate Dumbbell', '65_Eclipse_Gate_Dumbbell', '290106476616701487825698607256545534219072307200000000000000000000', '184467440737095516160', 64),
    (66, 'Red Dwarf Core Dumbbell', '66_Red_Dwarf_Core_Dumbbell', '1740638859700208926954191643539273205314433843200000000000000000000', '368934881474191032320', 65),
    (67, 'Asteroid Drill Dumbbell', '67_Asteroid_Drill_Dumbbell', '10443833158201253561725149861235639231886603059200000000000000000000', '737869762948382064640', 66),
    (68, 'Star Atlas Dumbbell', '68_Star_Atlas_Dumbbell', '62662998949207521370350899167413835391319618355200000000000000000000', '1475739525896764129280', 67),
    (69, 'Pulsar Spire Dumbbell', '69_Pulsar_Spire_Dumbbell', '375977993695245128222105395004483012347917710131200000000000000000000', '2951479051793528258560', 68),
    (70, 'Black Hole Anvil Dumbbell', '70_Black_Hole_Anvil_Dumbbell', '2255867962171470769332632370026898074087506260787200000000000000000000', '5902958103587056517120', 69),
    (71, 'Abyssal Cathedral Dumbbell', '71_Abyssal_Cathedral_Dumbbell', '13535207773028824615995794220161388444525037564723200000000000000000000', '11805916207174113034240', 70),
    (72, 'Kraken Engine Dumbbell', '72_Kraken_Engine_Dumbbell', '81211246638172947695974765320968330667150225388339200000000000000000000', '23611832414348226068480', 71),
    (73, 'Leviathan Scale Dumbbell', '73_Leviathan_Scale_Dumbbell', '487267479829037686175848591925809984002901352330035200000000000000000000', '47223664828696452136960', 72),
    (74, 'Trident Throne Dumbbell', '74_Trident_Throne_Dumbbell', '2923604878974226117055091551554859904017408113980211200000000000000000000', '94447329657392904273920', 73),
    (75, 'Sunken Citadel Dumbbell', '75_Sunken_Citadel_Dumbbell', '17541629273845356702330549309329159424104448683881267200000000000000000000', '188894659314785808547840', 74),
    (76, 'Hydro Titan Dumbbell', '76_Hydro_Titan_Dumbbell', '105249775643072140213983295855974956544626692103287603200000000000000000000', '377789318629571617095680', 75),
    (77, 'World Anchor Dumbbell', '77_World_Anchor_Dumbbell', '631498653858432841283899775135849739267760152619725619200000000000000000000', '755578637259143234191360', 76),
    (78, 'Maelstrom Crown Dumbbell', '78_Maelstrom_Crown_Dumbbell', '3788991923150597047703398650815098435606560915718353715200000000000000000000', '1511157274518286468382720', 77),
    (79, 'Ocean Colossus Dumbbell', '79_Ocean_Colossus_Dumbbell', '22733951538903582286220391904890590613639365494310122291200000000000000000000', '3022314549036572936765440', 78),
    (80, 'Oceanbreaker Atlas', '80_Oceanbreaker_Atlas', '136403709233421493717322351429343543681836192965860733747200000000000000000000', '6044629098073145873530880', 79)
ON CONFLICT (id) DO NOTHING;

-- Estatísticas do Projeto (22)
INSERT INTO public.wiki_project_stats (key, label, value, sort_order) VALUES
    ('name', 'Nome do jogo', 'Pesca RNG', 0),
    ('studioName', 'Nome no Roblox Studio', 'Jogo pesca', 1),
    ('placeId', 'Place ID', '96837797991700', 2),
    ('universeId', 'Universe ID', '10784224178', 3),
    ('dataStoreName', 'DataStore', 'PescaRNG_PlayerData_v1', 4),
    ('scripts', 'Scripts', '15', 5),
    ('localScripts', 'LocalScripts', '45', 6),
    ('moduleScripts', 'ModuleScripts', '89', 7),
    ('remoteEvents', 'RemoteEvents', '18', 8),
    ('remoteFunctions', 'RemoteFunctions', '4', 9),
    ('rods', 'Varas', '21', 10),
    ('baits', 'Iscas', '26', 11),
    ('dumbbells', 'Halteres', '80', 12),
    ('activeFishSpecies', 'Espécies ativas no jogo', '5', 13),
    ('plannedWikiFish', 'Peixes planejados na Wiki', '176', 14),
    ('mutations', 'Mutações', '15', 15),
    ('sizeMutations', 'Mutações de tamanho', '10', 16),
    ('rarities', 'Raridades', '16', 17),
    ('indexAreas', 'Áreas do Index', '22', 18),
    ('fishingZones', 'Zonas de pesca', '12', 19),
    ('activeFishingZones', 'Zonas de pesca ativas', '4', 20),
    ('interfaces', 'Interfaces', '4', 21)
ON CONFLICT (key) DO NOTHING;

-- Documentos (Markdown) (1)
INSERT INTO public.wiki_documents (key, title, content, sort_order) VALUES
    ('GAME_DOCUMENTATION', 'Documentação Técnica — Pesca RNG', $md$# DOCUMENTAÇÃO COMPLETA DO PROJETO — PESCA RNG (`Jogo pesca`)

> **PlaceId:** `96837797991700` | **UniverseId:** `10784224178`  
> **DataStore Principal:** `PescaRNG_PlayerData_v1` (Schema `v1`)  
> **Estado:** Documentação gerada por inspeção direta do código-fonte e da hierarquia no Roblox Studio (somente leitura, sem modificações no jogo).

---

## Sumário

1. [Visão Geral do Jogo](#1-visao-geral-do-jogo)
2. [Dashboard de Métricas Reais](#2-dashboard-de-metricas-reais)
3. [Arquitetura Completa e Árvore do Explorer](#3-arquitetura-completa-e-arvore-do-explorer)
4. [Catálogo Individual de Scripts e Módulos](#4-catalogo-individual-de-scripts-e-modulos)
5. [Sistema de Pesca (Mecânica, Física, Fórmulas e Estados)](#5-sistema-de-pesca)
6. [Catálogo Completo de Varas (21 Varas)](#6-catalogo-completo-de-varas)
7. [Catálogo Completo de Iscas (26 Iscas + 2 Legadas)](#7-catalogo-completo-de-iscas)
8. [Catálogo Completo de Peixes (Implementados vs Planejados)](#8-catalogo-completo-de-peixes)
9. [Profundidades do Oceano (22 Áreas do Index vs 12 Zonas Reais)](#9-profundidades-do-oceano)
10. [Sistema de Mutações, Tamanhos e Raridades](#10-sistema-de-mutacoes-tamanhos-e-raridades)
11. [Sistema de Treinamento e Halteres (80 Níveis)](#11-sistema-de-treinamento-e-halteres)
12. [Sistema de Aquários e PlayerPlots](#12-sistema-de-aquarios-e-playerplots)
13. [Sistema Econômico, Lojas e Monetização](#13-sistema-economico-lojas-e-monetizacao)
14. [Inventário, Hotbar e Ciclo de Vida do Peixe](#14-inventario-hotbar-e-ciclo-de-vida-do-peixe)
15. [Interfaces e Design System (`UIComponents`)](#15-interfaces-e-design-system)
16. [Sistema de Salvamento (`DataService`)](#16-sistema-de-salvamento)
17. [Multiplayer e API Interna de Remotes](#17-multiplayer-e-api-interna-de-remotes)
18. [Animações, Efeitos Visuais e Áudio](#18-animacoes-efeitos-visuais-e-audio)
19. [Diagnóstico de Desempenho e Problemas Conhecidos](#19-diagnostico-de-desempenho-e-problemas-conhecidos)
20. [Guia de Desenvolvimento e Manutenção](#20-guia-de-desenvolvimento-e-manutencao)
21. [AI DEVELOPMENT CONTEXT](#ai-development-context)
22. [Verificação de Completude e Cobertura](#22-verificacao-de-completude-e-cobertura)

---

## 1. Visão Geral do Jogo

| Campo | Valor Verificado | Fonte |
|---|---|---|
| Nome no Roblox Studio | `Jogo pesca` | `DataModel.Name` |
| Nome Interno / Marca | **Pesca RNG** | `DataService` (`PescaRNG_PlayerData_v1`) |
| Gênero | Simulador de Pesca RNG + Treinamento de Força + Aquário Tycoon (estética Stud) | `TrainingAreaService`, `AquariumService`, `RodSystem` |
| Place ID | `96837797991700` | Studio Metadata |
| Universe ID | `10784224178` | Studio Metadata |
| Plataformas | PC, Mobile e Tablet (`UserInputService.TouchEnabled` + escala responsiva via `EscalaHUD`) | `HUDController`, `FishingMode` |

### Core Loop Real

```mermaid
flowchart LR
    A[Entrar no Jogo] --> B[DataService carrega perfil PescaRNG_PlayerData_v1]
    B --> C[AquariumService atribui Plot em Workspace.PlayerPlots]
    C --> D[Treinar na Estação de Halteres para ganhar XP, Level e Força]
    D --> E[Equipar Vara e Isca na GearShop]
    E --> F[Entrar na FishingZone e carregar Barra de Potência]
    F --> G[Arremessar: distância por Força + afundamento por Peso da Isca]
    G --> H[Sorteio RNG: Espécie + Mutação + Tamanho]
    H --> I[Revelação Cinematográfica e Registro no FishIndex]
    I --> J{Destino do Peixe}
    J -->|Vender na SellShop| K[Ganhar Money]
    J -->|Colocar no Aquário do Plot| L[Gerar Renda Passiva $/s]
    K --> M[Comprar Varas, Iscas e Halteres melhores]
    L --> M
    M --> D
```

### Classificação das Funcionalidades Principais

| Sistema | Estado | Evidência |
|---|---|---|
| Sistema de Pesca (arremesso, ondas, afundamento, captura, revelação) | **Implementada** | `RodSystem`, `CastMotion`, `FishingConfig`, `FishingMode`, `Progression` |
| Treinamento com Halteres (80 níveis + animações procedurais) | **Implementada** | `TrainingAreaService`, `TrainingConfig`, `TrainingDumbbellCatalog`, `TrainingAnimations` |
| Aquários e PlayerPlots (renda passiva por segundo) | **Implementada** | `AquariumService`, `AquariumSwim`, `AquariumPlacement` |
| Lojas de Varas (21) e Iscas (26) | **Implementada** | `RodShopService`, `BaitShopService`, `RodCatalog`, `BaitShopConfig` |
| Sistema de Mutações (15 mutações + 10 tamanhos) | **Implementada** | `MutationConfig`, `Tamanhos`, `Chances`, `MutationService` |
| FishIndex (22 áreas com dioramas PNG) | **Parcialmente implementada** | `AreaConfig` tem 22 áreas, porém `Catalog.Species` tem apenas 5 espécies ativas |
| Zonas de Profundidade (`Progression.Zones`) | **Parcialmente implementada** | 4 zonas ativas (`Shallow Coast` a `Deep Blue`), 8 zonas com `enabled = false` |
| Monetização (`ConfiguracaoHUD.Products` / Gamepasses / Grupo) | **Desativada / Placeholder** | `GroupId = 0`, `GiftId = 0`, todos os `Products.*.Id = 0` |
| Rastro de Fogo antigo no arremesso (`CastFire`) | **Desativada** | `if true then return end` na linha 52 de `CastFire` |
| Ferramentas de Dev (`BOTAO TESTE`) | **Implementada (restrita)** | `DeveloperToolsService` + `DeveloperAccess` |

---

## 2. Dashboard de Métricas Reais

Todos os números abaixo foram extraídos diretamente da árvore e dos scripts do Roblox Studio (sem estimativas):

| Indicador | Quantidade Real | Observação |
|---|---|---|
| Scripts de Servidor (`Script`) | **15** | 13 em `ServerScriptService` + 1 em `MutationServices` + 1 informativo em `ReplicatedStorage.EtiquetasJogadores` |
| Scripts de Cliente (`LocalScript`) | **45** | Inclui 34 ativos (`StarterPlayerScripts` + `StarterGui`), 6 em `ServerStorage.DeveloperTools`, 1 backup e 1 arquivado |
| Módulos (`ModuleScript`) | **89** | Distribuídos entre `ReplicatedStorage`, `ServerScriptService`, `ServerStorage` e `StarterPlayerScripts` |
| RemoteEvents do Jogo | **18** | 17 na árvore + `GerenciarVaras` criado em runtime por `DataService` |
| RemoteFunctions do Jogo | **4** | 2 na árvore (`SolicitarHUD`, `IndexGet`) + 2 criadas em runtime (`BaitShopAction`, `RodShopAction`) |
| Varas (`RodCatalog.List`) | **21** | 20 por dinheiro + 1 de evento (`NorthPole`, moeda `snowflakes`) |
| Iscas (`BaitShopConfig.List`) | **26** | + 2 entradas legadas sem `id` em `FishingConfig.BAITS` (`Basic Bait`, `Heavy Bait`) |
| Halteres (`TrainingDumbbellCatalog.List`) | **80** | Níveis `01` (`Dockwood Dumbbell`) a `80` (`Oceanbreaker Atlas`) |
| Espécies de Peixes Ativas (`Catalog.Species`) | **5** | `Sardine`, `Clownfish`, `Blue Tang`, `Pufferfish`, `Lionfish` |
| Espécies Planejadas na Wiki (`shared/catalog.json`) | **176** | 22 áreas × 8 slots catalogados no projeto web da Wiki |
| Mutações Visuais (`MutationConfig.Order`) | **15** | + estado `0: Normal` |
| Mutações de Tamanho (`Tamanhos.List`) | **10** | `Normal` até `Colossal` |
| Raridades (`Catalog.Ranks`) | **16** | `Common` até `Omnipotent` |
| Áreas do Index (`AreaConfig.List`) | **22** | `ShallowWaters` a `UnexploredAbyss` com Asset IDs reais |
| Zonas de Pesca (`Progression.Zones`) | **12** | 4 habilitadas + 8 desativadas (`enabled = false`) |

---

## 3. Arquitetura Completa e Árvore do Explorer

```text
Jogo pesca (DataModel - placeId: 96837797991700)
├── Workspace
│   ├── Map (Folder/Model com Water, FishingZone, cenário)
│   ├── Shops (Folder: GearShop, SellShop com InteractionZone.Hitbox)
│   ├── PlayerPlots (Folder: 2 modelos de plot com Water, TrainingStation, atributos Dono/Lista/Quantidade/Limite)
│   ├── OceanEditPreview (399 Parts de preview no editor, limpas em runtime por OceanPreviewCleaner)
│   ├── SpawnLocation
│   └── Camera
├── ReplicatedStorage
│   ├── Shared (16 ModuleScripts: FishingConfig, RodCatalog, TrainingConfig, DumbbellProgression, BigWholeNumber, CastMotion, BaitShopConfig, EquipmentArtwork, RodArtwork, RodIcon, FishingAudioConfig, FishingAudioController, BaitTumble, TrainingAnimations, TrainingSfx, DeveloperAccess, Janitor)
│   ├── FishingSystem (15 ModuleScripts: Catalog, Progression, Chances, Tamanhos, Discovery, DiscoveryEffects, FishMotion, FishRevealConfig, RevealHUD, RevealTimeline, RevealAudioController, RevealEnvironmentController, SizeRevealController, ProbabilityCounterController, GoldenCity + FishModels)
│   ├── MutationSystem (7 ModuleScripts: MutationConfig, MutationAssets, MutationController, MutationVFX, MutationProjection, FishShowcase, RarityAuras)
│   ├── OceanSystem (4 ModuleScripts: OceanConfig, WaveSettings, OceanRegions, OceanMath)
│   ├── FishIndex (AreaConfig, FishCatalog, IndexUpdate, IndexSeen, IndexGet)
│   ├── UIComponents (16 ModuleScripts de Design System compartilhado)
│   ├── PeixesAquario (RemoteEvents Acao, Venda + modelos de peixes)
│   ├── Remotes (11+ RemoteEvents e 2 RemoteFunctions dinâmicas)
│   ├── EtiquetasJogadores (NameTagConfig, LEIA ME)
│   └── Raiz (ConfiguracaoHUD, NumerosHUD, FishSales, FishingNotices, SoftIcons, InventoryCollection, EquipmentNotice, SellGrid, SolicitarHUD, NotificarHUD)
├── ServerScriptService
│   ├── Scripts Core: DataService, RodSystem, TrainingAreaService, TrainingUpgrade, TrainingResetTest, OceanPreviewCleaner, BaitService, BaitShopService, RodShopService, ServidorHUD, NameTagService, FishingCollisions, DeveloperToolsService
│   ├── Modules: TrainingStation, PerfisHUD, FishSelectionService, AquariumService, FishCollectionService, FishDiscoveryService, IndexService
│   ├── RodSystem/CastAnim (ModuleScript)
│   └── MutationServices/ (ExhibitRuntime, MutationService, TestCatch)
├── ServerStorage
│   ├── TrainingDumbbellCatalog (ModuleScript)
│   ├── TrainingDumbbells (Folder com os 80 modelos)
│   ├── RodModels (Folder com modelos das 21 varas + Effects VFX/VFX5/VFX6/VFX7)
│   ├── DeveloperTools/BOTAO TESTE (GUIs e LocalScripts restritos via DeveloperAccess)
│   ├── ArchivedAssets (WaterSurfaceAnimation, SellGrid_PreUIComponents)
│   └── IndicePeixes_Backup_PreUIComponents (Backup antigo)
├── StarterPlayer.StarterPlayerScripts
│   ├── Fishing/ (FishingMode, CastCinematic [+CastSpeedFX, +CastFraming], StrengthBox, CastFire)
│   ├── Rods/ (RodPhysics, RodAmbient, RodSwapClient)
│   ├── OceanSystem/ (OceanController, OceanTileRenderer, OceanFarField)
│   └── Raiz (24 LocalScripts: TrainingHUDController, CustomHotbar, ShopsClient, PlayerNameTags, AquariumPlacement, AquariumController, AquariumOwnerLabels, AquariumCounter, FishInventoryUI, HeldFishVisuals, AquariumSwim, MutationGallery, CoresInterface, ExhibitSwim, SellZoneInvisibility, PrivateCastEffects, BaitsShopClient, BaitShopUI, DesativarReset, BaitFX, GearShopClient, GearShopUI, FishIndexUI)
└── StarterGui
    ├── HUD DE TREINO (Dock + Stop)
    ├── HUD DE FORÇA (StrengthCountersUI, Strength, Money)
    ├── HUD PRINCIPAL (HUDController, PanelsController, MenuEsquerdo, Janelas, Configuracoes, MenuLoja, Aviso, MenuAquario, MochilaPeixes)
    └── FishingTopbar (Configuracoes, Backpack)
```

### Estruturas Duplicadas, Legadas ou Inutilizadas Identificadas
1. `ServerStorage.IndicePeixes_Backup_PreUIComponents`: Backup anterior à migração para `UIComponents`.
2. `ServerStorage.ArchivedAssets.SellGrid_PreUIComponents` e `WaterSurfaceAnimation`: Arquivos arquivados.
3. `StarterPlayerScripts.Fishing.CastFire`: Desativado em código (`if true then return end` na linha 52) porque duplicava o rastro de `CastCinematic`.
4. `FishingConfig.BAITS["Basic Bait"]` e `["Heavy Bait"]`: Entradas legadas sem campo `id`, não listadas em `BaitShopConfig.List`.
5. `Workspace.OceanEditPreview`: 399 partes usadas apenas em Edit mode no Studio; removidas em runtime por `OceanPreviewCleaner`.

---

## 4. Catálogo Individual de Scripts e Módulos

### 4.1 Scripts de Servidor (`ServerScriptService`)

| Script | Linhas | Sistema | Responsabilidade Principal | Dependências |
|---|---|---|---|---|
| `DataService` | 337 | Persistência | Carrega/salva perfil no DataStore `PescaRNG_PlayerData_v1` com session locking (`LOCK_TIMEOUT=120s`), autosave (`60s`), restaura vara/isca/força/dinheiro e cria `GerenciarVaras` | `FishingConfig`, `BigWholeNumber`, `BaitShopConfig`, `TrainingConfig`, `TrainingDumbbellCatalog`, `RodCatalog`, `PerfisHUD`, `AquariumService` |
| `RodSystem` | 1652 | Pesca / Varas | Monta as 21 varas com cadeia `Motor6D`, linha `Beam`, pickups no mapa, trata `CastRod` / `CastRelease`, executa voo/afundamento e dispara captura | `OceanMath`, `FishingConfig`, `RodArtwork`, `Progression`, `Chances`, `AquariumService` |
| `TrainingAreaService` | 274 | Treinamento | Loop de detecção de entrada na área (`0.15s`), trava personagem no centro, carrega animações `Curl`/`Pickup`/`Putdown`, equipa halteres nas mãos, concede XP/Level/Força | `TrainingConfig`, `BigWholeNumber`, `TrainingAnimations`, `TrainingDumbbellCatalog`, `FishingConfig`, `TrainingStation` |
| `TrainingUpgrade` | 20 | Treinamento | Escuta `UpgradeOwnTraining` com cooldown de `0.28s` e atualiza o halter exibido no chão | `TrainingStation` |
| `AquariumService` (Module) | 171 | Aquários / Plots | Atribui plot vazio (`Dono`), gerencia inventário/slots (`1..8`), venda (`SellShop`), colocação no aquário e loop central de renda passiva (`1s`) com acumulação de centavos | `Catalog`, `BigWholeNumber`, `FishSales`, `Chances`, `FishShowcase`, `TrainingStation`, `MutationService` |
| `BaitShopService` | 57 | Loja de Iscas | Cria `RemoteFunction BaitShopAction`; valida distância da `GearShop`, posse e saldo `Money` via `BigWholeNumber` para compra/equipar isca | `BigWholeNumber`, `FishingConfig`, `BaitShopConfig` |
| `RodShopService` | 102 | Loja de Varas | Cria `RemoteFunction RodShopAction`; valida distância da `GearShop`, estado livre do jogador, saldo e dispara `EquiparVaraAdquirida` (com estorno se falhar) | `BigWholeNumber`, `RodCatalog` |
| `ServidorHUD` | 148 | HUD / Recompensas | Processa `SolicitarHUD`: `JoinGroup`, `Claim` (Daily 7 dias), `RedeemCode` (`RELEASE`, `WELCOME`), `Gift` e `PromptGamePassPurchaseFinished` | `ConfiguracaoHUD`, `PerfisHUD`, `NumerosHUD` |
| `IndexService` (Module) | 86 | Index | Registra descobertas permanentes em `data.FishIndex.DiscoveredSpecies`, emite `IndexUpdate` e responde `IndexGet` / `IndexSeen` | `FishCatalog` |
| `FishCollectionService` (Module) | 27 | Coleção | Ponte entre capturas e `IndexService` (`attach`, `detach`, `isNew`, `confirm`) | `IndexService` |
| `FishingCollisions` | 53 | Multiplayer | Registra CollisionGroups `Anglers` e `Casting` para evitar colisão entre jogadores pescando | `PhysicsService` |
| `DeveloperToolsService` | 36 | Dev Tools | Clona `ServerStorage.DeveloperTools` apenas para jogadores autorizados por `DeveloperAccess.isDeveloper` | `DeveloperAccess` |

### 4.2 Principais Scripts de Cliente (`StarterPlayerScripts` & `StarterGui`)

| Script | Localização | Sistema | Responsabilidade Principal |
|---|---|---|---|
| `FishingMode` | `StarterPlayerScripts.Fishing` | Pesca | Detecta entrada na `FishingZone`, exibe barra vertical `POWER` (`Velocidade = 110%/s`, `PerfeitoMin = 92%`), captura potência no clique/toque e grava atributo `ForcaLancamento` |
| `StrengthBox` | `StarterPlayerScripts.Fishing` | Dev / Teste | Painel `STRENGTH` visível quando `ShowStrengthTestPanel == true`; mostra velocidade máxima e tier (`HEAT`, `ON FIRE`, `SONIC BOOM`) |
| `CastFire` | `StarterPlayerScripts.Fishing` | Pesca (Desativado) | Rastro de fogo antigo, desativado por `if true then return end` |
| `HUDController` | `StarterGui.HUD PRINCIPAL` | HUD | Controla escala responsiva (`DesignHeight = 760`, `0.55..1.25`), animações de botões (`HUDButton`), brilhos giratórios (`RenderStepped`) e alinhamento do `MenuEsquerdo` |

---

## 5. Sistema de Pesca

### Máquina de Estados da Pesca

```mermaid
stateDiagram-v2
    [*] --> Livre
    Livre --> NaZonaDePesca: Entra em Workspace.Map.FishingZone
    NaZonaDePesca --> CarregandoPotencia: Barra POWER oscila (0% a 100%, 110%/s)
    CarregandoPotencia --> ArremessoPerfeito: Clique com Valor >= 92%
    CarregandoPotencia --> ArremessoNormal: Clique com Valor < 92%
    ArremessoPerfeito --> EmVoo: CastRod -> CastMotion.new
    ArremessoNormal --> EmVoo: CastRod -> CastMotion.new
    EmVoo --> ImpactoNaAgua: OceanMath.SolveImpact
    ImpactoNaAgua --> Afundando: Drag da água + Peso da isca
    Afundando --> SorteioRNG: Profundidade final atingida
    SorteioRNG --> Revelacao: Espécie + Mutação + Tamanho
    Revelacao --> Livre: Envio ao Inventário/Hotbar e Index
    NaZonaDePesca --> Livre: Sai da zona ou cancela
```

### Fórmulas Matemáticas Reais (`FishingConfig` & `Progression`)

1. **Limite de Força:**
   - `MIN_STRENGTH = 0`, `MAX_STRENGTH = 16625` (`FishingConfig.MAX_STRENGTH`).
   - *(Observação técnica: `OceanConfig.MaxStrength` documenta `90867`, mas `FishingConfig` impõe `MAX_STRENGTH = 16625` via `clampStrength`.)*
2. **Alcance por % da Barra (`reachPerPower`):**
   ```luau
   local st = math.clamp(strength, 0, 16625)
   local late = math.clamp((st - 2500) / (16625 - 2500), 0, 1)
   reachPerPower = 0.3 + 0.011 * st + late^2 * (1000 - 0.3 - 0.011 * 16625)
   ```
3. **Distância de Pouso (`landingDistance`):**
   ```luau
   edge = math.max(0, waterEdgeZ - rootPos.Z)
   d = math.min(edge + 8 + power * reachPerPower(strength), 100000)
   ```
4. **Velocidade de Lançamento (`castSpeed`) e Tiers:**
   ```luau
   castSpeed = (30 + strength * 0.5) * (0.35 + 0.65 * (power / 100))
   ```
   - `speed >= 110`: **HEAT** (Tier 1)
   - `speed >= 170`: **ON FIRE** (Tier 2)
   - `speed >= 250`: **SOUND BARRIER BROKEN** (Tier 3)
5. **Multiplicador de Sorte (`luckAt`):**
   ```luau
   luck = 1 + (math.max(0, traveled - startDist) * 0.035) ^ 0.92
   ```
6. **Profundidade Final (`Progression.depth`):**
   - Interpola o perfil do fundo oceânico (`P.Bottom`) ao longo de `MaxCastDistance = 100000` studs (de `0.009 * 2000` até `PlannedDepth = 14815`) e limita pela capacidade da isca (`math.min(floorDepth, capacity)`).
7. **Velocidade de Afundamento (`FishingConfig.sinkSpeed`):**
   ```luau
   sinkSpeed(weight) = 1.5 + 3.2 * math.log10(1 + weight / 0.05)
   ```

---

## 6. Catálogo Completo de Varas

Total confirmado em `ReplicatedStorage.Shared.RodCatalog`: **21 varas**. Nenhuma vara altera a distância do arremesso hoje (`OceanConfig.MaxRodMultiplier = 1.0`). O diferencial das varas está na **chance de mutação** (`mutationChancePct`), aplicada em `Chances.mutation(rod, key)`:
`p = math.clamp(0.05 + (rod.mutationChancePct - 0.5) / 100, 0, 1)`.

| # | Key | Nome | Raridade | Preço Exato | Exibição | Mutação (%) | Asset ID (`RodArtwork`) |
|---|---|---|---|---|---|---|---|
| 1 | `Bamboo` | Bamboo Rod | Common | `0` | Free | 0.5% | `94949563918962` |
| 2 | `Dockside` | Dockside Rod | Common | `30` | $30 | 0.75% | `134498520183712` |
| 3 | `Creek` | Creek Rod | Common | `150` | $150 | 1% | `95602055715066` |
| 4 | `Glasswater` | Glasswater Rod | Uncommon | `4000` | $4K | 1.5% | `85236798444501` |
| 5 | `Surfline` | Surfline Rod | Uncommon | `20000` | $20K | 2% | `130605501392730` |
| 6 | `CarbonStrike` | Carbon Strike | Uncommon | `200000` | $200K | 2.5% | `90031171555277` |
| 7 | `ReefRunner` | Reef Runner | Rare | `1000000` | $1M | 3% | `107740597843333` |
| 8 | `SaltwaterPro` | Saltwater Pro | Rare | `12000000` | $12M | 4% | `91889197248902` |
| 9 | `Tidebreaker` | Tidebreaker | Rare | `60000000` | $60M | 5% | `74364023091035` |
| 10 | `Titan` | Titan Offshore | Epic | `650000000` | $650M | 6% | `71693404021523` |
| 11 | `Phosphor` | Phosphor Rod | Epic | `3200000000` | $3.2B | 7% | `81302629380412` |
| 12 | `Blackfin` | Blackfin Rod | Epic | `30000000000` | $30B | 8% | `81458820186127` |
| 13 | `Pearlwater` | Pearlwater Rod | Legendary | `150000000000` | $150B | 9% | `124404238702885` |
| 14 | `Trenchmaster` | Trenchmaster | Legendary | `1300000000000` | $1.3T | 10% | `96990830274842` |
| 15 | `Obsidian` | Obsidian Edge | Legendary | `6800000000000` | $6.8T | 12% | `119896269277198` |
| 16 | `GlacierFang` | Glacier Fang | Mythical | `57000000000000` | $57T | 14% | `88348264868408` |
| 17 | `StormHarpoon` | Storm Harpoon | Mythical | `1500000000000000` | $1.5Qa | 16% | `77441637075904` |
| 18 | `KrakensGrasp` | Kraken’s Grasp | Mythical | `50000000000000000` | $50Qa | 18% | `125090321308841` |
| 19 | `Horizon` | Event Horizon | Exotic | `120000000000000000` | $120Qa | 21% | `125929480908643` |
| 20 | `Leviathan` | Leviathan Spine | Exotic | `4000000000000000000` | $4Qi | 25% | `81474832283461` |
| 21 | `NorthPole` | North Pole Express | Event | `2500` (`snowflakes`) | 2,500 Snowflakes | 12% | `113197752009012` |

---

## 7. Catálogo Completo de Iscas

Total confirmado: **26 iscas** ativas em `BaitShopConfig.List` + `FishingConfig.BAITS` (+ 2 entradas legadas `Basic Bait` e `Heavy Bait` sem `id`). O peso da isca (`weight`) **não** reduz a distância do arremesso; ele define a profundidade máxima atingível (`Progression.limit(weight)`) e a velocidade de afundamento (`sinkSpeed`).

| ID | Key | Nome (EN) | Raridade | Peso (kg) | Profundidade Máx. (studs) | Preço Exato | Asset ID |
|---|---|---|---|---|---|---|---|
| 1 | `Minhoca` | Worm | Common | 0.05 | 32 | `0` | `117661616061220` |
| 2 | `Bolinha de Massa` | Dough Ball | Common | 0.15 | 72 | `250` | `105289736397909` |
| 3 | `Cadeado` | Padlock | Uncommon | 0.5 | 140 | `1500` | `117652329646310` |
| 4 | `Tijolo` | Brick | Uncommon | 2 | 250 | `10000` | `116177291495299` |
| 5 | `Halter` | Dumbbell | Rare | 5 | 400 | `50000` | `80981053536680` |
| 6 | `Bola de Boliche` | Bowling Ball | Rare | 10 | 600 | `250000` | `74768895731156` |
| 7 | `Mala` | Suitcase | Epic | 25 | 860 | `1500000` | `126066789667358` |
| 8 | `Lingote de Metal` | Metal Ingot | Epic | 60 | 1220 | `10000000` | `124650700048847` |
| 9 | `Bigorna` | Anvil | Legendary | 150 | 1620 | `100000000` | `96643357205205` |
| 10 | `Bau do Tesouro` | Treasure Chest | Legendary | 500 | 2000 | `1000000000` | `96731987808000` |
| 11 | `CarEngine` | Car Engine | Mythical | 800 | 2520 | `15000000000` | `139381106693795` |
| 12 | `ShipAnchor` | Ship Anchor | Mythical | 1250 | 3110 | `150000000000` | `124536933164945` |
| 13 | `StoneStatue` | Stone Statue | Exotic | 1900 | 3700 | `2000000000000` | `109635551273027` |
| 14 | `TRexSkull` | T-Rex Skull | Exotic | 2800 | 4370 | `30000000000000` | `121466340999060` |
| 15 | `AncientObelisk` | Ancient Obelisk | Divine | 4100 | 5040 | `500000000000000` | `100568019748641` |
| 16 | `ShippingContainer` | Shipping Container | Divine | 6000 | 5780 | `10000000000000000` | `85530218813358` |
| 17 | `Car` | Car | Celestial | 8500 | 6520 | `200000000000000000` | `72168937789243` |
| 18 | `Airplane` | Airplane | Celestial | 12000 | 7259 | `2000000000000000000` | `71335059542822` |
| 19 | `GiantBoulder` | Giant Boulder | Immortal | 17500 | 8074 | `20000000000000000000` | `127745629836697` |
| 20 | `UprightPiano` | Upright Piano | Immortal | 26000 | 8889 | `200000000000000000000` | `138140450529652` |
| 21 | `Pyramid` | Pyramid | Ethereal | 40000 | 9778 | `2000000000000000000000` | `71492857601205` |
| 22 | `Meteor` | Meteor | Transcendent | 65000 | 10667 | `20000000000000000000000` | `86351924868871` |
| 23 | `Planet` | Planet | Arcane | 110000 | 11630 | `200000000000000000000000` | `118791598575286` |
| 24 | `Star` | Star | Ancient | 200000 | 12593 | `2000000000000000000000000` | `84948392580277` |
| 25 | `BlackHole` | Black Hole | Cosmic | 400000 | 13630 | `20000000000000000000000000` | `128045196949997` |
| 26 | `Singularity` | Singularity | Omnipotent | 1000000 | 14815 | `200000000000000000000000000` | `120851158970923` |

---

## 8. Catálogo Completo de Peixes

### 8.1 Espécies Implementadas no Roblox (`FishingSystem.Catalog`)

Atualmente existem **5 espécies** ativas no código do jogo (`Soma de pesos = 100`):

| ID | Nome | Modelo | Raridade | Peso de Sorteio | Perfil / Vel. / Hz | Tam. (Min–Máx) | Renda Base (`Rate`) | Venda Base (`Rate * 26`) | Regiões (`Progression.Zones`) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `SARDINE` | `Fish_001_Sardine` | Common | 40 | Dart / 1.18 / 2.95 | 0.85–1.2 | $3/s | $78 | `{1, 2}` |
| 2 | `CLOWNFISH` | `Fish_002_Clownfish` | Common | 25 | Curious / 1.00 / 2.25 | 1.0–1.45 | $6/s | $156 | `{1, 2}` |
| 3 | `BLUE TANG` | `Fish_003_BlueTang` | Common | 20 | Glide / 1.05 / 1.95 | 1.2–1.7 | $10/s | $260 | `{1, 2}` |
| 4 | `PUFFERFISH` | `Fish_004_Pufferfish` | Common | 12.5 | Puff / 0.87 / 1.70 | 1.6–2.2 | $25/s | $650 | `{1, 2, 3}` |
| 5 | `LIONFISH` | `Fish_005_Lionfish` | Common | 2.5 | Fan / 0.95 / 1.62 | 2.5–3.5 | $75/s | $1,950 | `{1, 2, 3, 4}` |

> **Fórmula Real de Renda e Preço (`Chances.hydrate`):**  
> `totalMultiplier = rarityMultiplier * mutationMultiplier * sizeMultiplier`  
> `rate = math.round(baseIncome * totalMultiplier * 100) / 100`  
> `price = math.round((baseIncome * 26) * totalMultiplier)`

### 8.2 Catálogo Planejado na Wiki (`shared/catalog.json`)

O catálogo da Wiki web possui **176 espécies** planejadas (8 por área × 22 áreas), servindo como base visual e de planejamento para as próximas áreas do jogo. Apenas as espécies `001` a `005` possuem implementação ativa em `Catalog.Species` no Roblox Studio neste momento.

---

## 9. Profundidades do Oceano

### Divergência Identificada entre Index (`AreaConfig`) e Zonas Reais (`Progression.Zones`)

- O **Index (`FishIndex.AreaConfig`)** define **22 áreas** com dioramas PNG próprios.
- O **Sistema de Pesca (`FishingSystem.Progression.Zones`)** define **12 zonas** (frações de `MaxDepth = 2000`), das quais **4 estão ativas** (`Shallow Coast`, `Coral Waters`, `Open Sea`, `Deep Blue`) e **8 estão desativadas** (`enabled = false`).

### Tabela das 22 Áreas do Index (`AreaConfig.List`)

| Ordem | ID | Nome | Cor RGB | Asset ID do Diorama | Estado no Jogo |
|---|---|---|---|---|---|
| 1 | `ShallowWaters` | Shallow Waters | `rgb(54, 238, 219)` | `rbxassetid://101429481925912` | **Implementada** (5 espécies) |
| 2 | `CoastalShore` | Coastal Shore | `rgb(40, 220, 235)` | `rbxassetid://71242373011991` | Planejada (sem espécies no `SpeciesArea`) |
| 3 | `CoralReefs` | Coral Reefs | `rgb(255, 128, 108)` | `rbxassetid://115992915031966` | Planejada (mapeada via `ZoneArea[2]`) |
| 4 | `KelpForest` | Kelp Forest | `rgb(53, 202, 121)` | `rbxassetid://131893235491639` | Planejada |
| 5 | `CoastalWaters` | Coastal Waters | `rgb(35, 184, 229)` | `rbxassetid://71344826923908` | Planejada |
| 6 | `TwilightZone` | Twilight Zone | `rgb(104, 139, 255)` | `rbxassetid://114338066037250` | Desativada (`Zone 5` = `false`) |
| 7 | `OpenOcean` | Open Ocean | `rgb(22, 141, 239)` | `rbxassetid://106201337722757` | Planejada (`ZoneArea[3]`) |
| 8 | `MesopelagicZone` | Mesopelagic Zone | `rgb(48, 111, 216)` | `rbxassetid://115898725013008` | Planejada |
| 9 | `BlueAbyss` | Blue Abyss | `rgb(37, 77, 220)` | `rbxassetid://115704067354645` | Planejada (`ZoneArea[4]`) |
| 10 | `BathyalZone` | Bathyal Zone | `rgb(72, 81, 184)` | `rbxassetid://122868086593765` | Planejada |
| 11 | `AbyssalPlain` | Abyssal Plain | `rgb(98, 72, 201)` | `rbxassetid://74211840358572` | Planejada |
| 12 | `SubmarineCanyon` | Submarine Canyon | `rgb(53, 76, 150)` | `rbxassetid://125757284141219` | Planejada |
| 13 | `SeaOfDarkness` | Sea of Darkness | `rgb(73, 51, 118)` | `rbxassetid://98288229662896` | Desativada |
| 14 | `AbyssalZone` | Abyssal Zone | `rgb(115, 54, 201)` | `rbxassetid://85556301873300` | Desativada |
| 15 | `OceanicTrenches` | Oceanic Trenches | `rgb(150, 56, 211)` | `rbxassetid://126048620984293` | Planejada |
| 16 | `DeepAbyss` | Deep Abyss | `rgb(83, 32, 170)` | `rbxassetid://124338040390532` | Desativada |
| 17 | `HadalZone` | Hadal Zone | `rgb(146, 59, 184)` | `rbxassetid://74057487116248` | Planejada |
| 18 | `ForgottenTrench` | Forgotten Trench | `rgb(176, 55, 152)` | `rbxassetid://117880234533305` | Desativada |
| 19 | `SunkenKingdom` | Sunken Kingdom | `rgb(232, 170, 53)` | `rbxassetid://92969388114773` | Desativada |
| 20 | `EternalAbyss` | Eternal Abyss | `rgb(120, 31, 219)` | `rbxassetid://101737371161500` | Desativada |
| 21 | `PrimordialDepths` | Primordial Depths | `rgb(204, 53, 75)` | `rbxassetid://72894802689039` | Planejada |
| 22 | `UnexploredAbyss` | Unexplored Abyss | `rgb(56, 19, 95)` | `rbxassetid://89818397753441` | Desativada |

---

## 10. Sistema de Mutações, Tamanhos e Raridades

### 10.1 Mutações Visuais (`MutationConfig`)
Soma total de pesos das 15 mutações ativas: `25000 + 12000 + 6500 + 3500 + 1800 + 450 + 260 + 170 + 115 + 80 + 54 + 36 + 20 + 10 + 5 = 50000`.

| ID | Key | Nome | Peso | Multiplicador | Sazonal |
|---|---|---|---|---|---|
| 0 | `Normal` | Normal | 0 | 1× | Não |
| 5 | `Golden` | Dourada | 25000 | 2× | Não |
| 6 | `Toxic` | Tóxica | 12000 | 3× | Não |
| 4 | `Shadow` | Sombria | 6500 | 5× | Não |
| 15 | `Diamond` | Diamante | 3500 | 8× | Não |
| 1 | `Frozen` | Congelada | 1800 | 12× | Não |
| 2 | `Flaming` | Flamejante | 450 | 16× | Não |
| 3 | `Electric` | Elétrica | 260 | 20× | Não |
| 7 | `Radioactive` | Radioativa | 170 | 24× | Não |
| 8 | `Crystallized` | Cristalizada | 115 | 28× | Não |
| 9 | `Prismatic` | Prismática | 80 | 35× | Não |
| 10 | `Galactic` | Galáctica | 54 | 42× | Não |
| 11 | `Celestial` | Celestial | 36 | 50× | Não |
| 12 | `Demonic` | Demoníaca | 20 | 60× | Não |
| 14 | `Christmas` | Natalina | 10 | 75× | Sim |
| 13 | `Cosmic` | Cósmica | 5 | 100× | Não |

### 10.2 Mutações de Tamanho (`FishingSystem.Tamanhos`, total = `10,000,000` tickets)

| Nome | Tickets | Chance (`p`) | Escala | Bônus Econômico |
|---|---|---|---|---|
| `Normal` | 9,900,000 | 99.0% | 1× | 1× |
| `Big` | 60,000 | 0.6% | 1.25× | 1.5× |
| `Large` | 25,000 | 0.25% | 1.5× | 2× |
| `Giant` | 10,000 | 0.10% | 2× | 3× |
| `Huge` | 3,500 | 0.035% | 2.75× | 5× |
| `Enormous` | 1,000 | 0.01% | 3.5× | 8× |
| `Massive` | 400 | 0.004% | 4.5× | 12× |
| `Gigantic` | 90 | 0.0009% | 6× | 20× |
| `Titanic` | 9 | 0.00009% | 8× | 35× |
| `Colossal` | 1 | 0.00001% | 12× | 75× |

### 10.3 Raridades (`Catalog.Ranks` — 16 níveis)
`Common` (`1×`), `Uncommon` (`2×`), `Rare` (`4×`), `Epic` (`8×`), `Legendary` (`16×`), `Mythical` (`32×`), `Exotic` (`65×`), `Divine` (`130×`), `Celestial` (`275×`), `Immortal` (`550×`), `Ethereal` (`1,100×`), `Transcendent` (`2,250×`), `Arcane` (`4,500×`), `Ancient` (`9,000×`), `Cosmic` (`20,000×`), `Omnipotent` (`50,000×`).

---

## 11. Sistema de Treinamento e Halteres

- **Tempo por repetição (`REP_TIME`):** `0.5s` (`TrainingConfig.REP_TIME`).
- **Força ganha por nível (`STRENGTH_PER_LEVEL`):** `+5` (`TrainingConfig.STRENGTH_PER_LEVEL`).
- **XP necessário (`xpRequired`):** Níveis 1–7 fixos (`12, 25, 45, 80, 135, 215, 330`), e a partir do nível 8 cresce em razão `5/4` (`1.25×` por nível sobre base `100` arredondado por `BigWholeNumber.roundQuotient`).
- **Halteres:** **80 níveis** em `ServerStorage.TrainingDumbbellCatalog` (`01_Dockwood_Dumbbell` grátis com `1 XP/rep` até `80_Oceanbreaker_Atlas`). Preços e XP seguem `DumbbellProgression` (`DefaultXPMultiplier = 2`, saltos especiais em `[47]=4, [53]=5, [59]=4` para XP; faixas de preço `2, 24, 6, 20, 13, 7, 4, 3, 6` com saltos em `[47, 53, 54, 59, 60, 61, 63]`).

---

## 12. Sistema de Aquários e PlayerPlots

- `Workspace.PlayerPlots` possui **2 plots** configurados no mapa atual.
- Ao entrar, `AquariumService.claim` procura um plot sem atributo `Dono`, define `Dono = player.UserId`, `Lista = "[]"`, e chama `TrainingStation.assign(plot, player)`.
- **Renda Passiva:** Um loop central a cada `1s` calcula `cents = (restanteCentavos or 0) + math.round(s.total * 100 * dt)` (`dt` limitado entre `0` e `60s`), evitando perda de centavos e pagando diretamente no atributo `Money`. **Não há renda offline** quando o jogador está desconectado.
- **Proteções:** Apenas o proprietário pode colocar (`Place`), retirar (`Take`) ou vender (`Sell`) peixes do plot; peixes com `locked = true` são protegidos contra venda/armazenamento.

---

## 13. Sistema Econômico, Lojas e Monetização

- **Moeda principal:** `Money` (armazenada em **texto** via `BigWholeNumber` para suportar valores até Quintilhões sem perda de precisão IEEE-754).
- **Moeda de evento:** `snowflakes` (usada na vara `NorthPole`).
- **Fontes de renda:** Venda na `SellShop` (`26 × Rate × multiplicadores`), renda passiva do aquário (`Rate × multiplicadores`/s), códigos (`RELEASE` = 25k, `WELCOME` = 100k), Daily Reward (7 dias: 1k a 250k) e Group Reward (10k).
- **Monetização (`ConfiguracaoHUD.Products`):** 23 produtos/gamepasses estruturados (`VIP`, `Teleporter`, `x2Speed`, `x2Growth`, `x2Money`, pacotes de Cash e Speed), todos atualmente com `Id = 0` e `GiftId = 0` (aguardando configuração).

---

## 14. Inventário, Hotbar e Ciclo de Vida do Peixe

1. **Captura:** `AquariumService.catch` cria registro com `uid` (`GUID` de 36 chars), `owner`, `id`, `length`, `sizeMutation`, `mutation`, `rate`, `price`, `slot` (`1..8` na hotbar ou `stored = true` na mochila).
2. **Equipado:** `AquariumService.tool` cria uma `Tool` com atributos `Peixe = uid`, `Especie`, `Mutacao`, `Escala`, `Base`, `Comprimento`.
3. **Ações (`PeixesAquario.Acao`):** `Sync`, `Favorite`, `Lock`, `Bag`, `Slot`, `Place`, `Take`, `Sell`, `All`, `Held`, `Selected`.

---

## 15. Interfaces e Design System (`UIComponents`)

- **Módulos em `ReplicatedStorage.UIComponents`:** `Theme`, `Typography`, `StudTexture`, `Gradient`, `RarityStyle`, `Animations`, `CloseButton`, `Header`, `Window`, `ProgressBar`, `ItemCard`, `ScrollBar`, `ActionButton`, `TabButton`, `SearchBar`, `Dropdown`.
- **Tokens do `Theme`:**
  - `Window`: `Bg = #323241`, `StudTile = 75`, `StudAlpha = 0.75`, `Pad = 16`, `DesignW = 900`, `DesignH = 600`.
  - `Assets`: `Stud = rbxassetid://112234904981076`, `Plate = rbxassetid://6927295847`, `HeaderShine = rbxassetid://107162305967952`, `Trophy = rbxassetid://89033815204116`.
  - `Accents`: `Shop (#FFEB3C→#FF9614)`, `Sell (#FF5A78→#E1193C)`, `Gear (#5CFFB4→#0E9F63)`, `Craft (#5CE6FF→#0A9BE0)`, `Inventory (#5CB4FF→#1C5CD8)`, `Pets (#FF8AD0→#E0308F)`, `Index (#55EEFF→#006AFF)`, `Settings (#A8BCD6→#5C7494)`.

---

## 16. Sistema de Salvamento

- **DataStore:** `PescaRNG_PlayerData_v1` (`SCHEMA = 1`).
- **Chave:** `"Player_" .. player.UserId` (`NÃO RENOMEAR`).
- **Session Locking:** `_lock = { job = game.JobId, t = os.time() }`, expira em `120s`.
- **Fallback seguro:** Se o `DataStore` falhar, `sess.canSave = false` e nada é sobrescrito.

```json
{
  "schema": 1,
  "money": "0",
  "strength": 0,
  "trainLevel": 1,
  "trainXP": "0",
  "highestTrainDumbbell": 1,
  "trainDumbbell": 1,
  "equippedBait": "Minhoca",
  "ownedBaits": { "Minhoca": true },
  "rod": null,
  "wasHeld": false,
  "ownedRods": {},
  "hud": { "DailyDay": 1, "DailyNext": 0, "GroupClaimed": false, "Codes": {}, "Passes": {} },
  "FishIndex": { "DiscoveredSpecies": {}, "NewDiscoveries": {} },
  "aquarium": [],
  "createdAt": 1700000000,
  "savedAt": 1700000000
}
```

---

## 17. Multiplayer e API Interna de Remotes

| Nome | Tipo | Caminho | Origem → Destino | Finalidade |
|---|---|---|---|---|
| `CastRod` | RemoteEvent | `ReplicatedStorage.Remotes.CastRod` | Cliente → Servidor → Clientes | Inicia arremesso com potência e sincroniza trajetória |
| `CastRelease` | RemoteEvent | `ReplicatedStorage.Remotes.CastRelease` | Cliente → Servidor | Marca momento de soltura do anzol |
| `CastEvents` | RemoteEvent | `ReplicatedStorage.Remotes.CastEvents` | Servidor ↔ Cliente | Eventos do ciclo de arremesso |
| `RequestStopTraining` | RemoteEvent | `ReplicatedStorage.Remotes.RequestStopTraining` | Cliente → Servidor | Encerra sessão de treino (botão STOP) |
| `TrainingFeedback` | RemoteEvent | `ReplicatedStorage.Remotes.TrainingFeedback` | Servidor → Cliente | Notifica `rep` e `level` |
| `UpgradeOwnTraining` | RemoteEvent | `ReplicatedStorage.Remotes.UpgradeOwnTraining` | Cliente → Servidor | Compra/atualiza halter da estação (`0.28s` cooldown) |
| `GerenciarVaras` | RemoteEvent | `ReplicatedStorage.Remotes.GerenciarVaras` (dinâmico) | Cliente → Servidor | `Favorite` ou `Equip` vara possuída |
| `Acao` | RemoteEvent | `ReplicatedStorage.PeixesAquario.Acao` | Cliente ↔ Servidor | `Sync`, `Place`, `Take`, `Sell`, `All`, `Held`, `Selected`, `Favorite`, `Lock`, `Bag`, `Slot` |
| `Venda` | RemoteEvent | `ReplicatedStorage.PeixesAquario.Venda` | Servidor → Cliente | Confirmação visual de venda |
| `IndexUpdate` | RemoteEvent | `ReplicatedStorage.FishIndex.IndexUpdate` | Servidor → Cliente | Notifica nova espécie descoberta |
| `IndexSeen` | RemoteEvent | `ReplicatedStorage.FishIndex.IndexSeen` | Cliente → Servidor | Limpa selo `NEW` do Index |
| `IndexGet` | RemoteFunction | `ReplicatedStorage.FishIndex.IndexGet` | Cliente → Servidor | Retorna `Discovered` e `New` |
| `SolicitarHUD` | RemoteFunction | `ReplicatedStorage.SolicitarHUD` | Cliente → Servidor | `JoinGroup`, `Claim`, `RedeemCode`, `Gift` |
| `NotificarHUD` | RemoteEvent | `ReplicatedStorage.NotificarHUD` | Servidor → Cliente | Exibe `Aviso` na HUD |
| `BaitShopAction` | RemoteFunction | `ReplicatedStorage.Remotes.BaitShopAction` (dinâmico) | Cliente → Servidor | `buy` / `equip` isca |
| `RodShopAction` | RemoteFunction | `ReplicatedStorage.Remotes.RodShopAction` (dinâmico) | Cliente → Servidor | `buy` / `equip` vara |

---

## 18. Animações, Efeitos Visuais e Áudio

- **Animações de Treino (`TrainingAnimations`):** Geradas proceduralmente via `KeyframeSequence` + `AnimationClipProvider:RegisterAnimationClip` (`Curl` em loop `0.5s`, `Pickup` e `Putdown` `1.0s` com `SwapTime = 0.45s`).
- **Áudio de Arremesso (`FishingAudioConfig`):** Mixagem dinâmica em função da velocidade do anzol (`SpeedForFull = 170`), com `RodPreparation`, `CastWhoosh`, `WindLow/Medium/High`, `OceanWaves`, `AirPressure` (Tier 3) e `WaterImpact` (3 variações).
- **Áudio de Treino (`TrainingSfx`):** `XP_Pop_02` (`106470758468821`), `LevelUp_04` (`128543533992082`), `UpgradeBuy_01` (`131367114766945`).
- **Áudio de Revelação (`RevealAudioController`):** 16 clipes mapeados por mutação (`lava`, `ice`, `storm`, `deep`, `choir`, `spark`, `burst`, `water`).

---

## 19. Diagnóstico de Desempenho e Problemas Conhecidos

| Prioridade | Localização | Evidência | Impacto / Recomendação |
|---|---|---|---|
| **Médio** | `FishingConfig` vs `OceanConfig` | `FishingConfig.MAX_STRENGTH = 16625`, mas `OceanConfig.MaxStrength = 90867` (comentário desatualizado) | Alinhar comentário/documentação sem alterar fórmula de alcance |
| **Médio** | `Progression.Zones` vs `AreaConfig` | 12 zonas de pesca (4 ativas) vs 22 áreas do Index; apenas 5 espécies ativas no `Catalog` | Registrar novas espécies em `Catalog.Species` e habilitar zonas progressivamente |
| **Médio** | `HUDController.lua:144` | `RenderStepped` atualiza `shines`, `rainbows`, `rings` e `offers` todo frame | Manter apenas em elementos visíveis na tela |
| **Baixo** | `ServerStorage` & `CastFire` | Presença de `IndicePeixes_Backup_PreUIComponents`, `ArchivedAssets` e `CastFire` desativado | Manter limpo quando não precisar de rollback |
| **Baixo** | `ConfiguracaoHUD.Products` | `Id = 0`, `GiftId = 0`, `GroupId = 0` | Preencher IDs reais do Roblox antes da publicação comercial |

---

## 20. Guia de Desenvolvimento e Manutenção

- **Adicionar novo Peixe:** Registrar em `ReplicatedStorage.FishingSystem.Catalog` (`fish(...)`), adicionar peso em kg em `Chances.Kg`, modelo em `FishingSystem.FishModels` e `PeixesAquario`, e mapear área em `FishIndex.FishCatalog.SpeciesArea`.
- **Adicionar nova Vara:** Adicionar entrada em `RodCatalog`, Asset ID em `EquipmentArtwork.Rods`, configuração de guia/linha em `RodSystem.CFG` e `ORDER`, e modelo em `ServerStorage.RodModels.Rods`.
- **Adicionar nova Isca:** Adicionar em `FishingConfig.BAITS`, `Progression.Baits`, `BaitShopConfig.List` e `EquipmentArtwork.Baits`.
- **Adicionar campo salvo:** Inicializar em `DataService.defaults()`, aplicar em `applyData()` e capturar em `capture()` mantendo compatibilidade com perfis antigos.

---

## AI DEVELOPMENT CONTEXT

- **Arquitetura:** Servidor autoritativo (`ServerScriptService`) + Módulos compartilhados (`ReplicatedStorage.Shared`, `FishingSystem`, `MutationSystem`, `OceanSystem`, `UIComponents`).
- **Regra Sagrada de Dados:** NUNCA renomear chaves de DataStore (`PescaRNG_PlayerData_v1`, `Player_<UserId>`), chaves internas de varas/iscas (`Minhoca`, `Bolinha de Massa`, `Bamboo`, etc.) nem atributos em português já persistidos (`Dono`, `Especie`, `Mutacao`, `MochilaPeixes`).
- **Números Gigantes:** Toda operação de `Money`, `XP` e preços de halteres/varas/iscas usa `BigWholeNumber` (strings decimais). Nunca usar `tonumber()` para saldo ou preços altos.
- **Estado de Conteúdo:** 5 peixes ativos no Roblox vs 176 planejados na Wiki; 21 varas ativas; 26 iscas ativas; 80 halteres ativos; 15 mutações ativas.

---

## 22. Verificação de Completude e Cobertura

| Categoria | Encontrados | Documentados | Pendentes / Observação | Cobertura |
|---|---|---|---|---|
| Scripts (`Script`) | 15 | 15 | 0 | 100% (listados) / principais lidos integralmente |
| LocalScripts | 45 | 45 | Leitura linha-a-linha detalhada apenas dos fluxos principais | Listagem 100% |
| ModuleScripts | 89 | 89 | Módulos auxiliares de UI/VFX documentados por responsabilidade | Listagem 100% |
| RemoteEvents | 18 | 18 | 0 | 100% |
| RemoteFunctions | 4 | 4 | 0 | 100% |
| Varas | 21 | 21 | 0 | 100% |
| Iscas | 26 (+2 legadas) | 28 | 0 | 100% |
| Peixes (Roblox `Catalog`) | 5 | 5 | 171 planejados na Wiki (`shared/catalog.json`) | 100% |
| Halteres | 80 | 80 (regra + catálogo completo) | 0 | 100% |
| Mutações + Tamanhos | 15 + 10 | 15 + 10 | 0 | 100% |
| Profundidades (Index) | 22 | 22 | 8 zonas de `Progression.Zones` ainda desativadas | 100% |
$md$, 0)
ON CONFLICT (key) DO NOTHING;

-- <gerado:paginas-config>
-- ============================================================================
-- 9. PÁGINAS (ABAS) E CONFIGURAÇÕES DO SITE — valores iniciais
-- Só insere o que ainda não existe: as suas edições no site não são sobrescritas.
-- Para criar uma aba nova: Editar > Páginas e menu > "Nova linha" com tipo "Página personalizada".
-- ============================================================================
INSERT INTO public.wiki_pages (key, kind, route, label, menu_label, title, description, icon, nav_group, show_in_mobile, content, sort_order) VALUES
    ('fish', 'builtin', '/wiki/fish', 'Peixes', 'Peixes ({live} no jogo / {planned})', 'Peixes', 'Catálogo dos {planned} peixes da Wiki: {live} no jogo, {prep} em preparação e {plannedOnly} planejados.', 'Fish', 'main', true, '', 0),
    ('home', 'builtin', '/home', 'Início', 'Início', 'Início', 'Wiki do Pesca RNG: peixes, mutações, varas, iscas e calculadoras com os números do jogo.', 'Home', 'main', true, '', 1),
    ('mutations', 'builtin', '/wiki/mutations', 'Mutações', 'Mutações ({mutations})', 'Mutações', 'Chance real de cada uma das {mutations} mutações por vara, tamanhos e raridades.', 'Sparkles', 'menu', true, '', 2),
    ('rods', 'builtin', '/wiki/rods', 'Varas', 'Varas ({rods})', 'Varas', '{rods} varas com preço, chance mostrada e chance real de mutação.', 'Anchor', 'menu', true, '', 3),
    ('baits', 'builtin', '/wiki/baits', 'Iscas', 'Iscas ({baits})', 'Iscas', '{baits} iscas: peso, preço e até que zona cada uma desce.', 'Compass', 'menu', true, '', 4),
    ('dumbbells', 'builtin', '/wiki/dumbbells', 'Halteres', 'Halteres ({dumbbells})', 'Halteres', 'Os {dumbbells} halteres com preço exato, XP por repetição e treino.', 'Dumbbell', 'menu', true, '', 5),
    ('rarities', 'builtin', '/wiki/rarities', 'Raridades', 'Raridades ({rarities})', 'Raridades', 'As {rarities} raridades e o multiplicador de renda de cada uma.', 'Gem', 'menu', false, '', 6),
    ('depths', 'builtin', '/wiki/depths', 'Profundidades', 'Profundidades ({areas})', 'Profundidades', '{areas} áreas do Index e {zones} zonas de pesca ({activeZones} ativas e {inactiveZones} desativadas).', 'Layers', 'main', true, '', 7),
    ('calculators', 'builtin', '/wiki/calculators', 'Calculadoras', 'Calculadoras', 'Calculadoras', 'Calcule alcance, profundidade e sorte, e compare varas lado a lado.', 'Calculator', 'main', true, '', 8),
    ('developers', 'builtin', '/developers', 'Docs Técnicos', 'Docs Técnicos', 'Docs Técnicos', 'Documentação técnica do Pesca RNG: arquitetura, scripts, Remotes e DataStore.', 'Terminal', 'main', true, '', 9)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.wiki_site_settings (key, label, value, sort_order) VALUES
    ('siteName', 'Nome do site (topo)', 'Pesca RNG', 0),
    ('siteBadge', 'Selo ao lado do nome', 'WIKI', 1),
    ('titleSuffix', 'Sufixo do título da aba', 'Pesca RNG Wiki', 2),
    ('defaultDescription', 'Descrição padrão (SEO)', 'Wiki do Pesca RNG com os números reais do jogo.', 3),
    ('menuLabel', 'Nome do menu de páginas', 'Enciclopédia', 4),
    ('homeBadge', 'Início: selo do topo', 'OFFICIAL GAME WIKI & TECHNICAL DOCS', 5),
    ('homeTitle', 'Início: título', 'Explore as profundezas do oceano.', 6),
    ('homeText', 'Início: texto', 'Enciclopédia oficial e documentação técnica completa de Pesca RNG: {live} espécies no jogo, {mutations} mutações e {rods} varas. Todos os números, fórmulas e catálogos são verificados diretamente no código-fonte do jogo.', 7),
    ('footerText', 'Rodapé', 'Pesca RNG Wiki • os dados vêm do jogo e são atualizados pela equipe.', 8)
ON CONFLICT (key) DO NOTHING;
-- </gerado:paginas-config>

-- Recarrega o cache de schema do PostgREST (as novas tabelas aparecem na API na hora)
NOTIFY pgrst, 'reload schema';
