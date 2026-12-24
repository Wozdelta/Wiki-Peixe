// Conteúdo personalizável do site: abas (menu), títulos das páginas e textos gerais.
// Tudo isto é editável no "Editor de Dados" (tabelas wiki_pages e wiki_site_settings no Supabase).
// Uma linha nova em "Páginas" com tipo "custom" vira uma aba nova em /p/<key>, com conteúdo em Markdown.
import defaults from '../../shared/siteDefaults.json';
import { siteCounts } from './wikiMath';
// Valores padrão (também usados pelo scripts/gen-schema.mjs para gerar o SQL): shared/siteDefaults.json

// navGroup: 'main' = barra do topo | 'menu' = menu "Enciclopédia" | 'hidden' = fora do menu (a rota continua funcionando)
export const SITE_PAGES = defaults.pages.map(r => ({ ...r }));

export const SITE_SETTINGS = defaults.settings.map(r => ({ ...r }));

/** Troca {live}, {planned}, {rods}... pelas contagens calculadas dos dados. */
export function fillCounts(text) {
    if (!text) return '';
    const c = siteCounts();
    const vars = {
        live: c.liveFish,
        prep: c.prepFish,
        plannedOnly: c.plannedOnlyFish,
        planned: c.plannedFish,
        rods: c.rods,
        baits: c.baits,
        dumbbells: c.dumbbells,
        mutations: c.mutations,
        sizes: c.sizes,
        rarities: c.rarities,
        areas: c.areas,
        zones: c.zones,
        activeZones: c.activeZones,
        inactiveZones: c.inactiveZones,
    };
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k].toLocaleString('pt-BR') : m));
}

export function getSetting(key, fallback = '') {
    const row = SITE_SETTINGS.find(r => r.key === key);
    return row && row.value !== undefined && row.value !== null && String(row.value) !== '' ? String(row.value) : fallback;
}

export function customPageRoute(page) {
    return page.kind === 'custom' ? `/p/${page.key}` : page.route;
}

/** Página correspondente a uma rota (a mais específica ganha). */
export function pageForRoute(route) {
    if (route === '/' ) return SITE_PAGES.find(p => p.key === 'fish') || null;
    if (route.startsWith('/p/')) {
        const key = decodeURIComponent(route.slice(3).split('/')[0]);
        return SITE_PAGES.find(p => p.kind === 'custom' && p.key === key) || null;
    }
    let best = null;
    for (const p of SITE_PAGES) {
        if (p.kind === 'custom' || !p.route) continue;
        if (route === p.route || route.startsWith(`${p.route}/`)) {
            if (!best || p.route.length > best.route.length) best = p;
        }
    }
    return best;
}

export function visiblePages(group) {
    return SITE_PAGES.filter(p => (p.navGroup || 'menu') === group);
}
