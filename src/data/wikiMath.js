// Fonte única das contagens, fórmulas e formatação da Wiki.
// Nada aqui é digitado à mão: tudo sai das listas de dados (que o siteStore troca pelos dados do banco).
import catalogAreas from '../../shared/catalog.json';
import {
    ACTIVE_ROBLOX_FISH,
    BAITS_DATA,
    DUMBBELLS_DATA,
    INDEX_AREAS_DATA,
    MUTATIONS_DATA,
    PROGRESSION_ZONES,
    RARITIES_DATA,
    RODS_DATA,
    SIZE_MUTATIONS,
} from './gameDocsData';

// ---------------------------------------------------------------- formatação (padrão brasileiro)

/** Número no padrão brasileiro (1.220 / 0,5). */
export function fmtNum(value, maxFrac = 2, minFrac = 0) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return n.toLocaleString('pt-BR', { maximumFractionDigits: maxFrac, minimumFractionDigits: minFrac });
}

/** Dinheiro inteiro no padrão brasileiro: $30.880 */
export function fmtMoney(value, maxFrac = 0) {
    return `$${fmtNum(value, maxFrac)}`;
}

/**
 * Porcentagem a partir de uma fração (0.009 → "0,9%").
 * Usa 4 algarismos significativos: nenhuma chance maior que zero aparece como 0%.
 */
export function fmtPct(fraction, sig = 4) {
    const p = Number(fraction) * 100;
    if (!Number.isFinite(p)) return '—';
    if (p === 0) return '0%';
    return `${p.toLocaleString('pt-BR', { maximumSignificantDigits: sig })}%`;
}

/** "1 em 2.222" a partir de uma fração. */
export function fmtOneIn(fraction) {
    const p = Number(fraction);
    if (!(p > 0)) return '—';
    return `1 em ${Math.round(1 / p).toLocaleString('pt-BR')}`;
}

// ---------------------------------------------------------------- raridades

export function rarityInfo(name) {
    return RARITIES_DATA.find(r => r.name === name) || RARITIES_DATA.find(r => r.pt === name) || null;
}

export function rarityColor(name, fallback = '#cbd5e1') {
    return rarityInfo(name)?.color || fallback;
}

export function rarityMult(name) {
    return Number(rarityInfo(name)?.economy) || 1;
}

/** "Common a Rare" para uma faixa de ranks de raridade. */
export function rankRangeLabel(floor, ceil) {
    const a = RARITIES_DATA.find(r => Number(r.rank) === Number(floor))?.name || `Rank ${floor}`;
    const b = RARITIES_DATA.find(r => Number(r.rank) === Number(ceil))?.name || `Rank ${ceil}`;
    return a === b ? a : `${a} a ${b}`;
}

// ---------------------------------------------------------------- varas e mutações

/** Chance real de o peixe mutar com a vara: 5% + (chance da vara − 0,5%). */
export function rodRealChance(rod) {
    const pct = Number(rod?.mutPct) || 0;
    return Math.min(1, Math.max(0, 0.05 + (pct - 0.5) / 100));
}

export function mutationList() {
    return MUTATIONS_DATA.filter(m => m.key !== 'Normal' && Number(m.weight) > 0);
}

export function mutationWeightTotal() {
    return mutationList().reduce((acc, m) => acc + Number(m.weight || 0), 0);
}

/** Chance de ser esta mutação QUANDO o peixe muta (peso ÷ soma dos pesos). */
export function mutationShare(mut) {
    const total = mutationWeightTotal();
    if (!mut || mut.key === 'Normal' || !total) return 0;
    return Number(mut.weight || 0) / total;
}

/** Chance por peixe pescado com a vara (Normal = 1 − chance real da vara). */
export function mutationPerFish(mut, rod) {
    const real = rodRealChance(rod);
    if (!mut || mut.key === 'Normal') return 1 - real;
    return real * mutationShare(mut);
}

export function sizeTicketsTotal() {
    return SIZE_MUTATIONS.reduce((acc, s) => acc + Number(s.tickets || 0), 0);
}

export function sizeChance(size) {
    const total = sizeTicketsTotal();
    return total ? Number(size?.tickets || 0) / total : 0;
}

export function rodLabelWithChances(rod) {
    return `${rod.name} (mostra ${fmtPct(Number(rod.mutPct) / 100)} • real ${fmtPct(rodRealChance(rod))})`;
}

// ---------------------------------------------------------------- peixes ativos (no jogo)

export const SELL_SECONDS = 26; // venda = renda × 26

export function fishRealRate(fish) {
    return Number(fish?.rate || 0) * rarityMult(fish?.rarity);
}

export function fishRealSell(fish) {
    return Number(fish?.rate || 0) * SELL_SECONDS * rarityMult(fish?.rarity);
}

const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function activeIndex() {
    const map = new Map();
    for (const f of ACTIVE_ROBLOX_FISH) {
        if (!(Number(f.weight) > 0)) continue; // peso 0 = registrado mas não pescável
        map.set(norm(f.key), f);
        map.set(norm(f.name), f);
    }
    return map;
}

/** Peixe ativo correspondente a um peixe do catálogo (pelo nome em inglês). */
export function findActiveFish(nameEN) {
    return activeIndex().get(norm(nameEN)) || null;
}

export function zoneById(id) {
    return PROGRESSION_ZONES.find(z => Number(z.id) === Number(id)) || null;
}

export function zoneNames(regions) {
    return (regions || []).map(id => zoneById(id)?.name || `Zona ${id}`);
}

/** Faixa de profundidade da zona em studs (MaxDepth das zonas = 2.000). */
export const ZONES_MAX_DEPTH = 2000;
export function zoneStuds(zone) {
    return { from: (Number(zone.minPct) / 100) * ZONES_MAX_DEPTH, to: (Number(zone.maxPct) / 100) * ZONES_MAX_DEPTH };
}

// ---------------------------------------------------------------- catálogo (176) × jogo

export const FISH_STATUS = {
    live: { key: 'live', label: 'No jogo', color: '#34d399' },
    prep: { key: 'prep', label: 'Em preparação', color: '#fbbf24' },
    planned: { key: 'planned', label: 'Planejado', color: '#94a3b8' },
};

function areaRow(areaId) {
    return INDEX_AREAS_DATA.find(a => Number(a.order) === Number(areaId)) || null;
}

/** Situação de um peixe do catálogo. */
export function fishStatusOf(areaId, nameEN) {
    if (findActiveFish(nameEN)) return 'live';
    if (/prepar/i.test(areaRow(areaId)?.status || '')) return 'prep';
    return 'planned';
}

/** Lista de áreas do catálogo (usa a lista carregada do banco quando for passada). */
function catalogList(areas) {
    return Array.isArray(areas) && areas.length ? areas : catalogAreas;
}

export function plannedFishCount(areas) {
    return catalogList(areas).reduce((acc, a) => acc + (a.fish?.length || 0), 0);
}

export function statusCounts(areas) {
    const counts = { live: 0, prep: 0, planned: 0, total: 0 };
    for (const area of catalogList(areas)) {
        for (const f of area.fish || []) {
            counts[fishStatusOf(area.id, f.nameEN)]++;
            counts.total++;
        }
    }
    return counts;
}

/** Zona principal de uma área: a zona mais rasa mais comum entre os peixes dela no jogo. */
function areaZoneId(liveFish) {
    const freq = new Map();
    for (const f of liveFish) {
        const first = Math.min(...(f.regions || []).map(Number).filter(Number.isFinite));
        if (Number.isFinite(first)) freq.set(first, (freq.get(first) || 0) + 1);
    }
    let best = null;
    for (const [id, n] of freq) if (best === null || n > freq.get(best) || (n === freq.get(best) && id < best)) best = id;
    return best;
}

/** Situação calculada de uma área do Index. */
export function areaInfo(areaId, areas) {
    const cat = catalogList(areas).find(a => Number(a.id) === Number(areaId));
    const fish = cat?.fish || [];
    const live = fish.map(f => findActiveFish(f.nameEN)).filter(Boolean);
    const total = fish.length;
    const row = areaRow(areaId);
    let status;
    if (total > 0 && live.length === total) status = { key: 'done', label: `Implementada (${live.length} de ${total})`, color: '#34d399' };
    else if (live.length > 0) status = { key: 'partial', label: `Parcial (${live.length} de ${total})`, color: '#38bdf8' };
    else if (/prepar/i.test(row?.status || '')) status = { key: 'prep', label: 'Em preparação', color: '#fbbf24' };
    else status = { key: 'planned', label: 'Planejada', color: '#94a3b8' };
    const missing = fish.filter(f => !findActiveFish(f.nameEN)).map(f => f.nameEN);
    const zoneId = areaZoneId(live);
    return { liveCount: live.length, total, status, missing, zone: zoneId ? zoneById(zoneId) : null };
}

// ---------------------------------------------------------------- contagens globais (sempre dos dados)

export function siteCounts(areas) {
    const s = statusCounts(areas);
    return {
        liveFish: s.live,
        prepFish: s.prep,
        plannedOnlyFish: s.planned,
        plannedFish: s.total,
        activeFishRows: ACTIVE_ROBLOX_FISH.filter(f => Number(f.weight) > 0).length,
        rods: RODS_DATA.length,
        baits: BAITS_DATA.length,
        dumbbells: DUMBBELLS_DATA.length,
        mutations: mutationList().length,
        sizes: SIZE_MUTATIONS.length,
        rarities: RARITIES_DATA.length,
        areas: INDEX_AREAS_DATA.length,
        zones: PROGRESSION_ZONES.length,
        activeZones: PROGRESSION_ZONES.filter(z => z.enabled).length,
        inactiveZones: PROGRESSION_ZONES.filter(z => !z.enabled).length,
    };
}

// números grandes: mesma regra do jogo (ver bigFormat.js)
export { BIG_UNITS, compactBig, bigUnitName, exactBig } from './bigFormat';

/** Valores do PROJECT_STATS que são contagens: sempre saem das listas (nunca digitados). */
export function derivedProjectStats() {
    const c = siteCounts();
    return {
        rods: c.rods,
        baits: c.baits,
        dumbbells: c.dumbbells,
        activeFishSpecies: c.liveFish,
        plannedWikiFish: c.plannedFish,
        mutations: c.mutations,
        sizeMutations: c.sizes,
        rarities: c.rarities,
        indexAreas: c.areas,
        fishingZones: c.zones,
        activeFishingZones: c.activeZones,
    };
}

/** Chaves do PROJECT_STATS calculadas automaticamente (o editor mostra como "calculado"). */
export const DERIVED_STAT_KEYS = Object.keys({
    rods: 1, baits: 1, dumbbells: 1, activeFishSpecies: 1, plannedWikiFish: 1, mutations: 1,
    sizeMutations: 1, rarities: 1, indexAreas: 1, fishingZones: 1, activeFishingZones: 1,
});
