// Utilitários de exportação em Markdown (.md) para todas as páginas da Wiki.
import { DATASET_KEYS, getDataset, getDocument, SITE_SCHEMA } from '../data/siteStore';
import { PROJECT_STATS } from '../data/gameDocsData';

const today = () => new Date().toISOString().slice(0, 10);

export function slugify(text) {
    return String(text || 'export')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

export function downloadMarkdown(filename, content) {
    const name = filename.endsWith('.md') ? filename : `${filename}.md`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyMarkdown(content) {
    try {
        await navigator.clipboard.writeText(content);
        return true;
    } catch {
        return false;
    }
}

function cell(value) {
    if (value === undefined || value === null) return '';
    if (Array.isArray(value)) return value.join(', ');
    if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
    return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

// columns: [{ label, get: row => value }] ou [{ label, key }]
export function mdTable(rows, columns) {
    const head = `| ${columns.map(c => c.label).join(' | ')} |`;
    const sep = `| ${columns.map(() => '---').join(' | ')} |`;
    const body = rows.map(r => `| ${columns.map(c => cell(c.get ? c.get(r) : r[c.key])).join(' | ')} |`);
    return [head, sep, ...body].join('\n');
}

function header(title, subtitle) {
    return `# ${title}\n\n> ${subtitle || 'Pesca RNG — Wiki Oficial'} • Exportado em ${today()}\n\n`;
}

function schemaColumns(datasetKey) {
    return SITE_SCHEMA[datasetKey].fields
        .filter(f => f.type !== 'markdown' && f.type !== 'longtext')
        .map(f => ({ label: f.label, key: f.name }));
}

// Tabela completa de um dataset (varas, iscas, mutações...)
export function datasetToMarkdown(datasetKey, rows = getDataset(datasetKey), title) {
    const def = SITE_SCHEMA[datasetKey];
    if (datasetKey === 'documents') {
        return rows.map(d => d.content).join('\n\n---\n\n');
    }
    let md = header(title || `${def.label} (${rows.length})`);
    md += mdTable(rows, schemaColumns(datasetKey));
    const longFields = def.fields.filter(f => f.type === 'longtext');
    if (longFields.length) {
        md += '\n\n## Detalhes\n';
        for (const r of rows) {
            md += `\n### ${r[def.titleField] || r[def.pk]}\n`;
            for (const f of longFields) if (r[f.name]) md += `\n**${f.label}:** ${r[f.name]}\n`;
        }
    }
    return `${md}\n`;
}

// Ficha individual de um item
export function rowToMarkdown(datasetKey, row, extra = []) {
    const def = SITE_SCHEMA[datasetKey];
    let md = header(String(row[def.titleField] || row[def.pk]), `${def.label} — Pesca RNG`);
    md += mdTable(
        [
            ...def.fields.filter(f => f.type !== 'markdown').map(f => ({ label: f.label, value: row[f.name] })),
            ...extra,
        ],
        [
            { label: 'Campo', key: 'label' },
            { label: 'Valor', key: 'value' },
        ]
    );
    return `${md}\n`;
}

export function exportDataset(datasetKey, rows, filename, title) {
    downloadMarkdown(
        filename || `pesca-rng-${slugify(SITE_SCHEMA[datasetKey].label)}`,
        datasetToMarkdown(datasetKey, rows, title)
    );
}

export function exportRow(datasetKey, row, extra) {
    const def = SITE_SCHEMA[datasetKey];
    downloadMarkdown(
        `pesca-rng-${slugify(def.label)}-${slugify(row[def.titleField] || row[def.pk])}`,
        rowToMarkdown(datasetKey, row, extra)
    );
}

// ---- Peixes (catálogo de 22 áreas) ----
export function fishToMarkdown(area, fish) {
    let md = header(`${fish.nameEN} (${fish.namePT})`, `Área ${area.id} — ${area.nameEN} • Slot ${fish.slot}`);
    md += mdTable(
        [
            { label: 'Nome (EN)', value: fish.nameEN },
            { label: 'Nome (PT)', value: fish.namePT },
            { label: 'Área', value: `${String(area.id).padStart(2, '0')} — ${area.nameEN} (${area.namePT})` },
            { label: 'Slot', value: fish.slot },
            { label: 'Raridade', value: fish.rarity },
            { label: 'Tema', value: fish.theme },
            { label: 'Blueprint 3D', value: fish.blueprint || '' },
            { label: 'Translúcido', value: Boolean(fish.translucent) },
            { label: 'Imagem', value: fish.customImg && /^https?:/.test(fish.customImg) ? fish.customImg : '' },
        ],
        [
            { label: 'Campo', key: 'label' },
            { label: 'Valor', key: 'value' },
        ]
    );
    if (fish.desc) md += `\n\n## Descrição / Guia de modelagem\n\n${fish.desc}\n`;
    if (fish.customImg && /^https?:/.test(fish.customImg)) md += `\n![${fish.nameEN}](${fish.customImg})\n`;
    return md;
}

const FISH_COLUMNS = [
    { label: 'Slot', key: 'slot' },
    { label: 'Nome (EN)', key: 'nameEN' },
    { label: 'Nome (PT)', key: 'namePT' },
    { label: 'Raridade', key: 'rarity' },
    { label: 'Tema', key: 'theme' },
    { label: 'Descrição', key: 'desc' },
];

export function fishAreaToMarkdown(area, fishList = area.fish, withHeader = true) {
    let md = withHeader ? header(`Área ${area.id} — ${area.nameEN}`, area.namePT) : '';
    md += `${withHeader ? '' : `## ${String(area.id).padStart(2, '0')} — ${area.nameEN} (${area.namePT})\n\n`}`;
    if (area.subtitle) md += `_${area.subtitle}_\n\n`;
    md += mdTable(fishList, FISH_COLUMNS);
    return `${md}\n`;
}

export function fishCatalogToMarkdown(areas, title = 'Catálogo de Peixes') {
    const total = areas.reduce((acc, a) => acc + (a.matchingFish || a.fish).length, 0);
    let md = header(`${title} (${areas.length} áreas • ${total} peixes)`);
    md += '## Índice\n\n';
    md += areas.map(a => `- ${String(a.id).padStart(2, '0')} — ${a.nameEN} (${(a.matchingFish || a.fish).length})`).join('\n');
    md += '\n\n';
    md += areas.map(a => fishAreaToMarkdown(a, a.matchingFish || a.fish, false)).join('\n');
    return md;
}

export function fishCatalogSummaryMarkdown(areas) {
    let md = header('Resumo do Catálogo de Peixes');
    const rarityCount = {};
    const themeCount = {};
    areas.forEach(a =>
        a.fish.forEach(f => {
            rarityCount[f.rarity] = (rarityCount[f.rarity] || 0) + 1;
            themeCount[f.theme] = (themeCount[f.theme] || 0) + 1;
        })
    );
    md += '## Peixes por área\n\n';
    md += mdTable(areas, [
        { label: 'Nº', get: a => String(a.id).padStart(2, '0') },
        { label: 'Área (EN)', key: 'nameEN' },
        { label: 'Área (PT)', key: 'namePT' },
        { label: 'Peixes', get: a => a.fish.length },
        { label: 'Com imagem', get: a => a.fish.filter(f => f.customImg).length },
    ]);
    md += '\n\n## Peixes por raridade\n\n';
    md += mdTable(Object.entries(rarityCount), [
        { label: 'Raridade', get: e => e[0] },
        { label: 'Quantidade', get: e => e[1] },
    ]);
    md += '\n\n## Peixes por tema\n\n';
    md += mdTable(Object.entries(themeCount), [
        { label: 'Tema', get: e => e[0] },
        { label: 'Quantidade', get: e => e[1] },
    ]);
    return `${md}\n`;
}

// ---- Site inteiro ----
export function projectStatsMarkdown() {
    let md = header('Estatísticas do Projeto');
    md += mdTable(getDataset('projectStats'), [
        { label: 'Item', key: 'label' },
        { label: 'Valor', key: 'value' },
        { label: 'Key', key: 'key' },
    ]);
    return `${md}\n`;
}

export function fullSiteMarkdown(fishAreas) {
    let md = header(`${PROJECT_STATS.name || 'Pesca RNG'} — Wiki completa`);
    md += '## Sumário\n\n';
    const sections = DATASET_KEYS.filter(k => k !== 'documents');
    md += sections.map(k => `- ${SITE_SCHEMA[k].label} (${getDataset(k).length})`).join('\n');
    if (fishAreas) md += `\n- Catálogo de Peixes (${fishAreas.reduce((a, x) => a + x.fish.length, 0)})`;
    md += '\n- Documentação Técnica\n\n';
    for (const k of sections) {
        md += `## ${SITE_SCHEMA[k].label} (${getDataset(k).length})\n\n`;
        md += mdTable(getDataset(k), schemaColumns(k));
        md += '\n\n';
    }
    if (fishAreas) {
        md += '## Catálogo de Peixes\n\n';
        md += fishAreas.map(a => fishAreaToMarkdown(a, a.fish, false)).join('\n');
        md += '\n';
    }
    md += '---\n\n';
    md += getDocument('GAME_DOCUMENTATION');
    return md;
}
