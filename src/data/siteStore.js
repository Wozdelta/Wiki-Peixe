// Store central dos dados editáveis do site.
// - Os arrays exportados por gameDocsData.js são as "fontes vivas": ao carregar do Supabase,
//   o conteúdo deles é substituído no lugar (mesma referência), então todas as páginas passam
//   a ler os dados do banco sem precisar mudar seus imports.
// - Cada alteração incrementa `version`; o App remonta a página atual para refletir a mudança.
import { useSyncExternalStore } from 'react';
import rawDoc from '../../GAME_DOCUMENTATION.md?raw';
import schema from '../../shared/siteSchema.json';
import {
    ACTIVE_ROBLOX_FISH,
    BAITS_DATA,
    DUMBBELLS_DATA,
    hydrateDumbbell,
    INDEX_AREAS_DATA,
    MUTATIONS_DATA,
    PROGRESSION_ZONES,
    PROJECT_STATS,
    PROJECT_STATS_LABELS,
    RARITIES_DATA,
    RODS_DATA,
    SIZE_MUTATIONS,
} from './gameDocsData';
import { derivedProjectStats } from './wikiMath';
import { SITE_PAGES, SITE_SETTINGS } from './siteContent';

export const SITE_SCHEMA = schema;
export const DATASET_KEYS = Object.keys(schema);

const PROJECT_STATS_DEFAULT = { ...PROJECT_STATS };

const PROJECT_STATS_ROWS = Object.entries(PROJECT_STATS).map(([key, value]) => ({
    key,
    label: PROJECT_STATS_LABELS[key] || key,
    value: String(value),
}));

const DOCUMENTS_DATA = [
    { key: 'GAME_DOCUMENTATION', title: 'Documentação Técnica — Pesca RNG', content: rawDoc },
];

// Referências vivas de cada dataset
const LIVE = {
    rods: RODS_DATA,
    baits: BAITS_DATA,
    mutations: MUTATIONS_DATA,
    sizeMutations: SIZE_MUTATIONS,
    rarities: RARITIES_DATA,
    indexAreas: INDEX_AREAS_DATA,
    progressionZones: PROGRESSION_ZONES,
    activeFish: ACTIVE_ROBLOX_FISH,
    dumbbells: DUMBBELLS_DATA,
    projectStats: PROJECT_STATS_ROWS,
    documents: DOCUMENTS_DATA,
    pages: SITE_PAGES,
    settings: SITE_SETTINGS,
};

// Cópia dos valores padrão (para "restaurar padrão" e para enviar ao banco)
const DEFAULTS = Object.fromEntries(Object.entries(LIVE).map(([k, arr]) => [k, arr.map(r => ({ ...r }))]));

const HYDRATORS = {
    dumbbells: hydrateDumbbell,
};

let version = 0;
// 'loading' até a primeira resposta do banco: a interface mostra cartões cinza em vez de dado antigo
let status = { state: 'loading', text: 'Carregando dados do banco…', fromDb: {}, loaded: false };
const listeners = new Set();

function emit() {
    version++;
    listeners.forEach(fn => fn());
}

function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

export function useSiteDataVersion() {
    return useSyncExternalStore(subscribe, () => version);
}

export function useSiteStatus() {
    useSyncExternalStore(subscribe, () => version);
    return status;
}

export function getDataset(key) {
    return LIVE[key] || [];
}

export function getDefaultDataset(key) {
    return (DEFAULTS[key] || []).map(r => ({ ...r }));
}

export function getDocument(key = 'GAME_DOCUMENTATION') {
    const doc = LIVE.documents.find(d => d.key === key);
    return doc ? doc.content : '';
}

function syncProjectStats() {
    for (const k of Object.keys(PROJECT_STATS)) delete PROJECT_STATS[k];
    for (const row of LIVE.projectStats) {
        const def = PROJECT_STATS_DEFAULT[row.key];
        const raw = row.value;
        if (typeof def === 'number' && raw !== '' && !Number.isNaN(Number(raw))) {
            PROJECT_STATS[row.key] = Number(raw);
        } else {
            PROJECT_STATS[row.key] = raw;
        }
    }
}

// Normaliza um valor de acordo com o tipo do campo no schema
export function coerceFieldValue(field, value) {
    switch (field.type) {
        case 'int': {
            const n = parseInt(value, 10);
            return Number.isFinite(n) ? n : 0;
        }
        case 'float': {
            const n = Number(String(value).replace(',', '.'));
            return Number.isFinite(n) ? n : 0;
        }
        case 'bool':
            return value === true || value === 'true' || value === 1 || value === '1';
        case 'list':
            if (Array.isArray(value)) return value.map(v => String(v).trim()).filter(Boolean);
            return String(value || '')
                .split(',')
                .map(v => v.trim())
                .filter(Boolean);
        case 'numlist':
            if (Array.isArray(value)) return value.map(Number).filter(n => Number.isFinite(n));
            return String(value || '')
                .split(',')
                .map(v => Number(v.trim()))
                .filter(n => Number.isFinite(n) && String(n) !== '');
        case 'bignum':
            return String(value ?? '').replace(/[^0-9]/g, '') || '0';
        default:
            return value == null ? '' : String(value);
    }
}

function normalizeRow(key, row) {
    const def = schema[key];
    const out = { ...row };
    for (const field of def.fields) {
        if (field.name in out || field.type === 'bool') {
            out[field.name] = coerceFieldValue(field, out[field.name]);
        }
        if ((field.type === 'text' || field.type === 'longtext') && out[field.name] === '') {
            // Mantém campos opcionais vazios como undefined (ex.: rods.obtain)
            if (field.name === 'obtain') delete out[field.name];
        }
    }
    return HYDRATORS[key] ? HYDRATORS[key](out) : out;
}

function replaceLive(key, rows) {
    const arr = LIVE[key];
    const next = rows.map(r => normalizeRow(key, r));
    arr.length = 0;
    arr.push(...next);
    if (key === 'projectStats') syncProjectStats();
    applyDerivedStats();
}

// Contagens nunca são digitadas à mão: sempre recalculadas a partir das listas de dados.
function applyDerivedStats() {
    Object.assign(PROJECT_STATS, derivedProjectStats());
}
applyDerivedStats();

// Converte a linha para o formato enviado ao backend (somente campos do schema)
function serializeRow(key, row) {
    const out = {};
    for (const field of schema[key].fields) {
        let v = row[field.name];
        if (v === undefined || v === null) {
            v = field.type === 'list' || field.type === 'numlist' ? [] : field.type === 'bool' ? false : '';
        }
        out[field.name] = coerceFieldValue(field, v);
    }
    return out;
}

async function requestJson(url, options) {
    const res = await fetch(url, options);
    let data = {};
    try {
        data = await res.json();
    } catch {
        /* resposta vazia */
    }
    if (!res.ok || data.ok === false) {
        const err = new Error(data.error || `HTTP ${res.status}`);
        err.status = res.status;
        throw err;
    }
    return data;
}

let loadPromise = null;

export function loadSiteData(force = false) {
    if (loadPromise && !force) return loadPromise;
    loadPromise = (async () => {
        try {
            const data = await requestJson(force ? `/api/site-data?fresh=${Date.now()}` : '/api/site-data');
            const fromDb = {};
            for (const key of DATASET_KEYS) {
                const rows = data.datasets?.[key];
                if (Array.isArray(rows) && rows.length > 0) {
                    replaceLive(key, rows);
                    fromDb[key] = rows.length;
                }
            }
            const missing = data.missingTables || [];
            status = {
                state: missing.length ? 'warn' : 'ok',
                text: missing.length
                    ? `Rode o supabase_schema.sql (${missing.length} tabela(s) faltando)`
                    : 'Dados do site salvos no Supabase',
                fromDb,
                missingTables: missing,
                loaded: true,
            };
        } catch (err) {
            status = { state: 'error', text: `Banco indisponível: ${err.message}`, fromDb: {}, loaded: true, failed: true };
            loadPromise = null;
        }
        emit();
        return status;
    })();
    return loadPromise;
}

// Salva o dataset inteiro (upsert de todas as linhas + remoção das chaves excluídas/renomeadas)
export async function saveDataset(key, rows, deletedKeys = []) {
    const def = schema[key];
    if (!def) throw new Error(`Dataset desconhecido: ${key}`);
    const payload = rows.map(r => serializeRow(key, r));
    const pkValues = payload.map(r => String(r[def.pk]));
    const dup = pkValues.find((v, i) => pkValues.indexOf(v) !== i);
    if (dup !== undefined) throw new Error(`"${def.fields.find(f => f.name === def.pk)?.label}" duplicado: ${dup}`);

    await requestJson(`/api/site-data/${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            rows: payload,
            deletedKeys: deletedKeys.filter(k => !pkValues.includes(String(k))),
        }),
    });
    replaceLive(key, payload);
    status = { ...status, state: 'ok', text: `${def.label} salvo no Supabase`, fromDb: { ...status.fromDb, [key]: payload.length } };
    emit();
}

// Envia todos os dados atualmente exibidos no site para o banco
export async function pushAllToDatabase() {
    const results = [];
    for (const key of DATASET_KEYS) {
        await saveDataset(key, LIVE[key]);
        results.push(key);
    }
    return results;
}

export async function restoreDefault(key) {
    const current = LIVE[key].map(r => String(r[schema[key].pk]));
    const defaults = getDefaultDataset(key);
    const defaultKeys = defaults.map(r => String(r[schema[key].pk]));
    await saveDataset(
        key,
        defaults,
        current.filter(k => !defaultKeys.includes(k))
    );
}

// ---- Editor global (aberto por qualquer página) ----
let editorState = { open: false, dataset: 'rods', rowKey: null };
const editorListeners = new Set();

export function openDataEditor(dataset = 'rods', rowKey = null) {
    editorState = { open: true, dataset, rowKey: rowKey == null ? null : String(rowKey) };
    editorListeners.forEach(fn => fn());
}

export function closeDataEditor() {
    editorState = { ...editorState, open: false, rowKey: null };
    editorListeners.forEach(fn => fn());
}

export function useDataEditorState() {
    return useSyncExternalStore(
        fn => {
            editorListeners.add(fn);
            return () => editorListeners.delete(fn);
        },
        () => editorState
    );
}
