import { Layers } from 'lucide-react';
import { INDEX_AREAS_DATA, PROGRESSION_ZONES } from '../data/gameDocsData';
import { AreaBiomeCanvas } from '../fishEngine';
import { RobloxAssetImg } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, rowToMarkdown, slugify } from '../utils/exportMarkdown';
import { ACTIVE_ROBLOX_FISH } from '../data/gameDocsData';
import { areaInfo, fmtNum, rankRangeLabel, siteCounts, zoneStuds } from '../data/wikiMath';

export function DepthsPage({ onNavigate }) {
    const counts = siteCounts();
    // Áreas ligadas a cada zona (a partir das zonas dos peixes que estão no jogo)
    const areasByZone = new Map();
    for (const area of INDEX_AREAS_DATA) {
        const info = areaInfo(area.order);
        if (info.zone) {
            const list = areasByZone.get(info.zone.id) || [];
            list.push(area);
            areasByZone.set(info.zone.id, list);
        }
    }
    const fishInZone = id => ACTIVE_ROBLOX_FISH.filter(f => (f.regions || []).map(Number).includes(Number(id)) && Number(f.weight) > 0);
    return (
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 space-y-8">
            <section className="liquid-surface rounded-3xl p-6 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-300 text-[11px] font-bold">
                    <Layers className="w-3.5 h-3.5" />
                    <span>
                        {INDEX_AREAS_DATA.length} REGIÕES DO INDEX vs {PROGRESSION_ZONES.length} ZONAS DE PESCA
                    </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="font-roblox text-2xl sm:text-4xl font-bold text-white">Profundidades do Oceano</h1>
                    <div className="flex flex-wrap items-center gap-2">
                        <EditDataButton dataset="indexAreas" label="Editar áreas" />
                        <EditDataButton dataset="progressionZones" label="Editar zonas" />
                        <ExportMdMenu
                            options={[
                                {
                                    label: 'Áreas + Zonas (tudo)',
                                    filename: 'pesca-rng-profundidades',
                                    build: () => [datasetToMarkdown('indexAreas'), datasetToMarkdown('progressionZones')].join('\n'),
                                },
                                { label: `Áreas do Index (${INDEX_AREAS_DATA.length})`, filename: 'pesca-rng-areas', build: () => datasetToMarkdown('indexAreas') },
                                {
                                    label: `Zonas de Pesca (${PROGRESSION_ZONES.length})`,
                                    filename: 'pesca-rng-zonas',
                                    build: () => datasetToMarkdown('progressionZones'),
                                },
                                {
                                    label: 'Somente zonas ativas',
                                    filename: 'pesca-rng-zonas-ativas',
                                    build: () => datasetToMarkdown('progressionZones', PROGRESSION_ZONES.filter(z => z.enabled), 'Zonas ativas'),
                                },
                            ]}
                        />
                    </div>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                    Abaixo estão as <strong>{counts.areas} áreas oficiais do Index</strong> (<code className="text-sky-300 font-mono">FishIndex.AreaConfig</code>)
                    em ordem de descida vertical, juntamente com o mapeamento real das{' '}
                    <strong>{counts.zones} zonas de profundidade</strong> (<code className="text-sky-300 font-mono">Progression.Zones</code>,
                    com {counts.activeZones} ativas e {counts.inactiveZones} desativadas).
                </p>
            </section>

            {/* Zonas reais de Progression */}
            <section className="liquid-surface rounded-3xl p-5 space-y-3">
                <h2 className="text-base font-bold text-white">
                    Zonas de pesca ({counts.activeZones} ativas e {counts.inactiveZones} desativadas)
                </h2>
                <p className="text-[11px] text-slate-400">Profundidade em studs com MaxDepth das zonas = 2.000. A porcentagem é a fração de MaxDepth.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {PROGRESSION_ZONES.map(z => {
                        const studs = zoneStuds(z);
                        const linked = areasByZone.get(z.id) || [];
                        const zFish = fishInZone(z.id);
                        return (
                        <div
                            key={z.id}
                            className={`rounded-2xl p-3.5 border ${
                                z.enabled
                                    ? 'bg-emerald-500/10 border-emerald-400/30'
                                    : 'bg-slate-950/60 border-white/10 opacity-75'
                            }`}
                        >
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-bold text-sky-300 flex items-center gap-1">
                                    Zona #{z.id}
                                    <EditDataButton dataset="progressionZones" rowKey={z.id} compact className="!p-1 !rounded-lg" label={`Editar ${z.name}`} />
                                </span>
                                <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        z.enabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                                    }`}
                                >
                                    {z.enabled ? 'Ativa' : 'Desativada'}
                                </span>
                            </div>
                            <h3 className="text-sm font-bold text-white mt-1">{z.name}</h3>
                            <p className="text-sm font-mono font-bold text-sky-200 mt-1">
                                {fmtNum(studs.from)} a {fmtNum(studs.to)} studs
                            </p>
                            <p className="text-[11px] font-mono text-slate-400">
                                {fmtNum(z.minPct)}% – {fmtNum(z.maxPct)}% de MaxDepth
                            </p>
                            <p className="text-[11px] text-slate-300 mt-0.5">Raridades: {rankRangeLabel(z.rankFloor, z.rankCeil)}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                {linked.length
                                    ? `Área: ${linked.map(a => `${String(a.order).padStart(2, '0')} ${a.name}`).join(', ')}`
                                    : zFish.length
                                        ? `Sem área própria • pesca: ${zFish.map(f => f.key).join(', ')}`
                                        : 'Sem área própria'}
                            </p>
                        </div>
                        );
                    })}
                </div>
            </section>

            {/* Descida vertical pelas 22 áreas do Index */}
            <section className="relative pl-6 sm:pl-10 space-y-4 before:content-[''] before:absolute before:left-2 sm:before:left-4 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-gradient-to-b before:from-cyan-300 before:via-blue-600 before:to-purple-950">
                {INDEX_AREAS_DATA.map(area => {
                    const info = areaInfo(area.order);
                    return (
                    <div
                        key={area.id}
                        className="liquid-surface rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5 relative"
                    >
                        <span
                            className="absolute -left-[22px] sm:-left-[30px] w-4 h-4 rounded-full border-2 border-[#060D18] shadow-lg"
                            style={{ backgroundColor: area.color }}
                        />
                        <div
                            className="w-24 h-24 rounded-2xl border border-white/15 flex items-center justify-center shrink-0 shadow-inner p-1.5"
                            style={{ background: `radial-gradient(circle, ${area.color}44 0%, #091322 85%)` }}
                        >
                            <RobloxAssetImg
                                assetId={area.assetId}
                                alt={area.name}
                                fallback={<AreaBiomeCanvas areaId={area.order} className="w-20 h-20" />}
                            />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1 text-center sm:text-left">
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                                <span className="text-xs font-mono font-bold text-sky-300">
                                    #{String(area.order).padStart(2, '0')}
                                </span>
                                <h3 className="font-roblox text-lg font-bold text-white">{area.name}</h3>
                                <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                                    style={{ color: info.status.color, borderColor: `${info.status.color}55`, backgroundColor: `${info.status.color}15` }}
                                >
                                    {info.status.label}
                                </span>
                                {info.zone && (
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950/80 border border-white/10 text-sky-200">
                                        Zona {info.zone.id} • {info.zone.name}
                                    </span>
                                )}
                            </div>
                            {area.namePT && area.namePT !== area.name && (
                                <p className="text-xs text-slate-300">{area.namePT}</p>
                            )}
                            {area.subtitle && <p className="text-[11px] text-slate-400">{area.subtitle}</p>}
                            {info.status.key === 'partial' && info.missing.length > 0 && (
                                <p className="text-[11px] text-amber-200/90">Faltam no jogo: {info.missing.join(', ')}</p>
                            )}
                            {info.status.key === 'prep' && (
                                <p className="text-[11px] text-amber-200/90">
                                    As {info.total} espécies estão no jogo com peso 0 e ainda não podem ser pescadas.
                                </p>
                            )}
                            <p className="text-xs font-mono text-slate-400">
                                ID: {area.id} • Diorama: rbxassetid://{area.assetId} • Cor: {area.color}
                            </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                        <EditDataButton dataset="indexAreas" rowKey={area.order} compact label={`Editar ${area.name}`} />
                        <ExportMdMenu
                            compact
                            options={[
                                { label: `Ficha: ${area.name}`, filename: `area-${slugify(area.name)}`, build: () => rowToMarkdown('indexAreas', area) },
                            ]}
                        />
                        <button
                            type="button"
                            onClick={() => onNavigate('/wiki/fish')}
                            className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer"
                        >
                            Ver no Catálogo
                        </button>
                        </div>
                    </div>
                    );
                })}
            </section>
        </div>
    );
}
