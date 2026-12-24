import { useMemo, useState } from 'react';
import { Anchor, ArrowLeft, ArrowRight, Download, Search, Sparkles, Star } from 'lucide-react';
import { RARITIES_DATA, RODS_DATA } from '../data/gameDocsData';
import { LiquidSelect } from '../LiquidSelect';
import { RobloxAssetImg } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, rowToMarkdown, slugify } from '../utils/exportMarkdown';
import { fmtNum, fmtPct, rodRealChance } from '../data/wikiMath';

function calcTotalMutationChance(mutPct) {
    return rodRealChance({ mutPct }) * 100;
}

/** "1 mutante a cada X peixes" (Bamboo 20, Leviathan cerca de 3,4). */
export function mutantEvery(rod) {
    const p = rodRealChance(rod);
    return p > 0 ? fmtNum(1 / p, 1) : '—';
}

export function RodsPage({ selectedKey, favorites, onToggleFavorite, onNavigate }) {
    const RARITY_COLOR_MAP = Object.fromEntries(RARITIES_DATA.map(r => [r.name, r.color]));
    const [search, setSearch] = useState('');
    const [rarityFilter, setRarityFilter] = useState('all');

    const rarityOptions = useMemo(() => {
        const uniq = Array.from(new Set(RODS_DATA.map(r => r.rarity)));
        return [
            { value: 'all', label: `Todas as raridades (${uniq.length})` },
            ...uniq.map(r => ({ value: r, label: r === 'Event' ? 'Event (vara de evento)' : r, dotColor: RARITY_COLOR_MAP[r] || '#cbd5e1' })),
        ];
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return RODS_DATA.filter(r => {
            if (rarityFilter !== 'all' && r.rarity !== rarityFilter) return false;
            if (q && !`${r.name} ${r.key} ${r.rarity} ${r.assetId}`.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [rarityFilter, search]);

    const exportCsv = () => {
        const header = 'Number,Key,Name,Rarity,Currency,PriceExact,PriceDisplay,MutationChancePct,TotalRollChancePct,AssetId\n';
        const rows = filtered
            .map(r => `${r.number},${r.key},"${r.name}",${r.rarity},${r.currency},${r.priceExact},"${r.priceDisplay}",${r.mutPct},${calcTotalMutationChance(r.mutPct).toFixed(2)},${r.assetId}`)
            .join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pesca_rng_varas.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const detailRod = selectedKey ? RODS_DATA.find(r => r.key.toLowerCase() === selectedKey.toLowerCase()) : null;

    if (detailRod) {
        const idx = RODS_DATA.findIndex(r => r.key === detailRod.key);
        const prevRod = idx > 0 ? RODS_DATA[idx - 1] : null;
        const nextRod = idx < RODS_DATA.length - 1 ? RODS_DATA[idx + 1] : null;
        const favId = `rod:${detailRod.key}`;
        const isFav = favorites.includes(favId);
        const realChance = calcTotalMutationChance(detailRod.mutPct);

        return (
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
                <button
                    type="button"
                    onClick={() => onNavigate('/wiki/rods')}
                    className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Voltar para todas as Varas ({RODS_DATA.length})</span>
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
                    <div className="liquid-surface rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
                        <div
                            className="w-48 h-48 rounded-full blur-3xl opacity-25 absolute"
                            style={{ backgroundColor: detailRod.fxColor }}
                        />
                        <div className="relative w-44 h-44 rounded-3xl bg-slate-950/70 border border-white/15 flex items-center justify-center shadow-2xl mb-4 p-4">
                            <RobloxAssetImg
                                assetId={detailRod.assetId}
                                alt={detailRod.name}
                                fallback={<Anchor className="w-16 h-16" style={{ color: detailRod.fxColor }} />}
                            />
                        </div>
                        <span
                            className="px-3 py-1 rounded-full text-xs font-bold border"
                            style={{
                                color: RARITY_COLOR_MAP[detailRod.rarity] || '#fff',
                                borderColor: `${RARITY_COLOR_MAP[detailRod.rarity] || '#fff'}55`,
                                backgroundColor: `${RARITY_COLOR_MAP[detailRod.rarity] || '#fff'}18`,
                            }}
                        >
                            {detailRod.rarity}
                        </span>
                        <p className="text-[11px] font-mono text-slate-400 mt-3">rbxassetid://{detailRod.assetId}</p>
                    </div>

                    <div className="liquid-surface rounded-3xl p-6 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                            <div>
                                <span className="text-xs font-mono text-sky-400">Vara #{detailRod.number} • Key: {detailRod.key}</span>
                                <h1 className="font-roblox text-3xl font-bold text-white mt-1">{detailRod.name}</h1>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                            <EditDataButton dataset="rods" rowKey={detailRod.key} label="Editar vara" />
                            <ExportMdMenu
                                options={[
                                    {
                                        label: 'Ficha desta vara (.md)',
                                        filename: `vara-${slugify(detailRod.name)}`,
                                        build: () =>
                                            rowToMarkdown('rods', detailRod, [
                                                { label: 'Chance real de mutação', value: `${realChance.toFixed(2)}%` },
                                            ]),
                                    },
                                    {
                                        label: 'Todas as varas (.md)',
                                        filename: 'pesca-rng-varas',
                                        build: () => datasetToMarkdown('rods'),
                                    },
                                ]}
                            />
                            <button
                                type="button"
                                onClick={() => onToggleFavorite(favId)}
                                className={`liquid-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                    isFav ? 'liquid-btn-primary' : 'liquid-btn-ghost'
                                }`}
                            >
                                <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                                <span>{isFav ? 'Favoritada' : 'Favoritar'}</span>
                            </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                                <div className="text-[11px] text-slate-400">Preço Exibição</div>
                                <div className="text-base font-bold text-emerald-300 mt-0.5">{detailRod.priceDisplay}</div>
                            </div>
                            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                                <div className="text-[11px] text-slate-400">Chance Mutação (Catálogo)</div>
                                <div className="text-base font-bold text-sky-300 mt-0.5">{fmtPct(detailRod.mutPct / 100)}</div>
                            </div>
                            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                                <div className="text-[11px] text-slate-400">Chance real de mutar</div>
                                <div className="text-base font-bold text-amber-300 mt-0.5">{fmtPct(realChance / 100)}</div>
                                <div className="text-[11px] text-slate-400">1 mutante a cada {mutantEvery(detailRod)} peixes</div>
                            </div>
                            <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                                <div className="text-[11px] text-slate-400">Moeda / Obtenção</div>
                                <div className="text-base font-bold text-white mt-0.5">{detailRod.obtain || detailRod.currency}</div>
                            </div>
                        </div>

                        <div className="space-y-2 text-xs text-slate-300 bg-slate-950/50 border border-white/10 rounded-2xl p-4">
                            <p>
                                <strong>Preço Exato (BigWholeNumber):</strong>{' '}
                                <code className="font-mono text-sky-300">{detailRod.priceExact}</code>
                            </p>
                            <p>
                                <strong>Script Responsável:</strong>{' '}
                                <code className="font-mono text-slate-200">ReplicatedStorage.Shared.RodCatalog</code> /{' '}
                                <code className="font-mono text-slate-200">ServerScriptService.RodSystem</code>
                            </p>
                            <p>
                                <strong>Distância de Arremesso:</strong> Nenhuma vara altera a distância de lançamento
                                atualmente (<code className="font-mono text-slate-200">MaxRodMultiplier = 1.0</code>).
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            {prevRod ? (
                                <button
                                    type="button"
                                    onClick={() => onNavigate(`/wiki/rods/${prevRod.key}`)}
                                    className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
                                >
                                    <ArrowLeft className="w-3.5 h-3.5" />
                                    <span>Anterior: {prevRod.name}</span>
                                </button>
                            ) : <div />}
                            {nextRod && (
                                <button
                                    type="button"
                                    onClick={() => onNavigate(`/wiki/rods/${nextRod.key}`)}
                                    className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
                                >
                                    <span>Próxima: {nextRod.name}</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
            <section className="liquid-surface rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white">
                            Catálogo de Varas ({RODS_DATA.length})
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Fonte: <code className="text-sky-300 font-mono">ReplicatedStorage.Shared.RodCatalog</code> e{' '}
                            <code className="text-sky-300 font-mono">EquipmentArtwork.Rods</code>. A loja mostra a chance da vara; a chance
                            real de mutar é 5% + (chance da vara − 0,5%). <strong className="text-slate-300">Event</strong> é a raridade das varas de evento.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                    <EditDataButton dataset="rods" label="Editar varas" />
                    <ExportMdMenu
                        options={[
                            {
                                label: `Todas as varas (${RODS_DATA.length})`,
                                filename: 'pesca-rng-varas',
                                build: () => datasetToMarkdown('rods'),
                            },
                            {
                                label: `Somente filtradas (${filtered.length})`,
                                filename: 'pesca-rng-varas-filtradas',
                                build: () => datasetToMarkdown('rods', filtered, `Varas filtradas (${filtered.length})`),
                            },
                            {
                                label: 'Fichas individuais (todas)',
                                hint: 'Uma ficha por vara no mesmo arquivo',
                                filename: 'pesca-rng-varas-fichas',
                                build: () => filtered.map(r => rowToMarkdown('rods', r)).join('\n---\n\n'),
                            },
                        ]}
                    />
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                        <Download className="w-4 h-4 text-sky-400" />
                        <span>Exportar CSV</span>
                    </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Buscar vara ou Asset ID..."
                            className="liquid-input w-full rounded-xl pl-10 pr-4 py-2 text-xs"
                        />
                    </div>
                    <LiquidSelect
                        value={rarityFilter}
                        onChange={setRarityFilter}
                        options={rarityOptions}
                        className="min-w-[190px]"
                        buttonClassName="rounded-xl px-3.5 py-2 text-xs font-medium"
                    />
                </div>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filtered.map(rod => {
                    const color = RARITY_COLOR_MAP[rod.rarity] || '#38bdf8';
                    return (
                        <button
                            key={rod.key}
                            type="button"
                            onClick={() => onNavigate(`/wiki/rods/${rod.key}`)}
                            className="liquid-surface rounded-2xl p-4 text-left hover:border-sky-400/50 hover:-translate-y-1 transition-all cursor-pointer flex flex-col justify-between gap-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <span className="text-[11px] font-mono text-slate-400">#{String(rod.number).padStart(2, '0')}</span>
                                <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                                    style={{ color, borderColor: `${color}55`, backgroundColor: `${color}15` }}
                                >
                                    {rod.rarity}
                                </span>
                            </div>

                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-center shrink-0 p-1.5">
                                    <RobloxAssetImg
                                        assetId={rod.assetId}
                                        alt={rod.name}
                                        fallback={<Anchor className="w-6 h-6" style={{ color: rod.fxColor }} />}
                                    />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-white truncate">{rod.name}</h3>
                                    <p className="text-xs font-mono text-emerald-300">{rod.priceDisplay}</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-white/10">
                                <span className="flex items-center gap-1 text-sky-300">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    mostra {fmtPct(rod.mutPct / 100)}
                                </span>
                                <span className="font-mono text-amber-200">real {fmtPct(rodRealChance(rod))}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 -mt-1">1 mutante a cada {mutantEvery(rod)} peixes</div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
