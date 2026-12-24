import { useMemo, useState } from 'react';
import { ArrowLeft, Compass, Download, Flame, Globe, Mountain, Music, Orbit, Plane, Search, Sparkles, Star, Triangle } from 'lucide-react';
import { BAITS_DATA, calcDepth, calcLandingDistance, calcSinkSpeed, RARITIES_DATA } from '../data/gameDocsData';
import { LiquidSelect } from '../LiquidSelect';
import { RobloxAssetImg } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, rowToMarkdown, slugify } from '../utils/exportMarkdown';
import { PROGRESSION_ZONES } from '../data/gameDocsData';
import { bigUnitName, compactBig, exactBig, fmtNum, ZONES_MAX_DEPTH, zoneStuds } from '../data/wikiMath';

// Só o TEXTO exibido em português. A key (código interno) não muda.
const BAIT_PT_NAMES = {
    'Bau do Tesouro': 'Baú do Tesouro',
    CarEngine: 'Motor de Carro',
    ShipAnchor: 'Âncora de Navio',
    StoneStatue: 'Estátua de Pedra',
    TRexSkull: 'Crânio de T-Rex',
    AncientObelisk: 'Obelisco Antigo',
    ShippingContainer: 'Contêiner',
    Car: 'Carro',
    Airplane: 'Avião',
    GiantBoulder: 'Pedregulho Gigante',
    UprightPiano: 'Piano',
    Pyramid: 'Pirâmide',
    Meteor: 'Meteoro',
    Planet: 'Planeta',
    Star: 'Estrela',
    BlackHole: 'Buraco Negro',
    Singularity: 'Singularidade',
};

export function baitNamePT(b) {
    return b.namePT || BAIT_PT_NAMES[b.key] || b.key;
}

/** Zona mais funda que a isca alcança (a profundidade da isca é o limite; a real depende da força e da barra). */
export function baitDeepestZone(b) {
    const depth = Number(b.depth) || 0;
    const reached = PROGRESSION_ZONES.filter(z => zoneStuds(z).from < depth);
    const zone = reached[reached.length - 1] || null;
    return { zone, beyond: depth > ZONES_MAX_DEPTH };
}

function BaitZoneNote({ bait, compact }) {
    const { zone, beyond } = baitDeepestZone(bait);
    return (
        <div className={compact ? 'text-[10.5px] leading-snug' : 'text-xs leading-relaxed'}>
            <span className="text-slate-400">Zona mais funda: </span>
            <strong className="text-sky-200">{zone ? `${zone.id} • ${zone.name}` : '—'}</strong>
            {zone && !zone.enabled && <span className="text-slate-500"> (desativada)</span>}
            {beyond && <div className="text-amber-200/90">Além das zonas com peixes disponíveis hoje</div>}
        </div>
    );
}

const BAIT_FALLBACK_ICON = {
    Airplane: Plane,
    GiantBoulder: Mountain,
    UprightPiano: Music,
    Pyramid: Triangle,
    Meteor: Flame,
    Planet: Globe,
    Star: Star,
    BlackHole: Orbit,
    Singularity: Sparkles,
};

export function BaitsPage({ selectedKey, onNavigate }) {
    const RARITY_COLOR_MAP = Object.fromEntries(RARITIES_DATA.map(r => [r.name, r.color]));
    const [search, setSearch] = useState('');
    const [rarityFilter, setRarityFilter] = useState('all');
    const [calcStrength, setCalcStrength] = useState(500);

    const rarityOptions = useMemo(() => {
        const uniq = Array.from(new Set(BAITS_DATA.map(b => b.rarity)));
        return [
            { value: 'all', label: `Todas as Raridades (${uniq.length})` },
            ...uniq.map(r => ({ value: r, label: r, dotColor: RARITY_COLOR_MAP[r] || '#cbd5e1' })),
        ];
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return BAITS_DATA.filter(b => {
            if (rarityFilter !== 'all' && b.rarity !== rarityFilter) return false;
            if (q && !`${b.label} ${baitNamePT(b)} ${b.key} ${b.rarity} ${b.assetId}`.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [rarityFilter, search]);

    const exportCsv = () => {
        const header = 'ID,Key,Label,Rarity,WeightKg,MaxDepthStuds,SinkSpeedStudsPerSec,PriceExact,AssetId\n';
        const rows = filtered
            .map(b => `${b.id},"${b.key}","${b.label}",${b.rarity},${b.weight},${b.depth},${calcSinkSpeed(b.weight).toFixed(2)},${b.priceExact},${b.assetId}`)
            .join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pesca_rng_iscas.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const detailBait = selectedKey
        ? BAITS_DATA.find(b => b.key.toLowerCase() === decodeURIComponent(selectedKey).toLowerCase())
        : null;

    if (detailBait) {
        const dist = calcLandingDistance(100, calcStrength);
        const estDepth = calcDepth(dist, detailBait.weight);
        const sinkSpd = calcSinkSpeed(detailBait.weight);

        return (
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
                <button
                    type="button"
                    onClick={() => onNavigate('/wiki/baits')}
                    className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Voltar para todas as Iscas ({BAITS_DATA.length})</span>
                </button>

                <div className="liquid-surface rounded-3xl p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-2xl bg-slate-950/70 border border-white/15 p-2 flex items-center justify-center shrink-0">
                                {(() => {
                                    const FallbackIcon = BAIT_FALLBACK_ICON[detailBait.key] || Compass;
                                    return (
                                        <RobloxAssetImg
                                            assetId={detailBait.assetId}
                                            alt={detailBait.label}
                                            fallback={<FallbackIcon className="w-8 h-8" style={{ color: RARITY_COLOR_MAP[detailBait.rarity] || '#38bdf8' }} />}
                                        />
                                    );
                                })()}
                            </div>
                            <div>
                                <span className="text-xs font-mono text-sky-400">
                                    Isca #{detailBait.id} • Key: {detailBait.key}
                                </span>
                                <h1 className="font-roblox text-3xl font-bold text-white mt-1">{detailBait.label}</h1>
                                <p className="text-sm text-slate-300">{baitNamePT(detailBait)}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                        <EditDataButton dataset="baits" rowKey={detailBait.id} label="Editar isca" />
                        <ExportMdMenu
                            options={[
                                {
                                    label: 'Ficha desta isca (.md)',
                                    filename: `isca-${slugify(detailBait.label)}`,
                                    build: () =>
                                        rowToMarkdown('baits', detailBait, [
                                            { label: 'Velocidade de afundamento', value: `${sinkSpd.toFixed(2)} studs/s` },
                                        ]),
                                },
                                { label: 'Todas as iscas (.md)', filename: 'pesca-rng-iscas', build: () => datasetToMarkdown('baits') },
                            ]}
                        />
                        <span
                            className="px-3 py-1 rounded-full text-xs font-bold border"
                            style={{
                                color: RARITY_COLOR_MAP[detailBait.rarity] || '#fff',
                                borderColor: `${RARITY_COLOR_MAP[detailBait.rarity] || '#fff'}55`,
                                backgroundColor: `${RARITY_COLOR_MAP[detailBait.rarity] || '#fff'}18`,
                            }}
                        >
                            {detailBait.rarity}
                        </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3" title={`${exactBig(detailBait.priceExact)} ${bigUnitName(detailBait.priceExact)}`}>
                            <div className="text-[11px] text-slate-400">Preço</div>
                            <div className="text-base font-bold text-emerald-300 font-mono">{compactBig(detailBait.priceExact)}</div>
                        </div>
                        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                            <div className="text-[11px] text-slate-400">Peso</div>
                            <div className="text-base font-bold text-white">{detailBait.weight.toLocaleString('pt-BR')} kg</div>
                        </div>
                        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                            <div className="text-[11px] text-slate-400">Profundidade máx. da isca</div>
                            <div className="text-base font-bold text-sky-300">{detailBait.depth.toLocaleString('pt-BR')} studs</div>
                        </div>
                        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                            <div className="text-[11px] text-slate-400">Vel. Afundamento</div>
                            <div className="text-base font-bold text-cyan-300">{sinkSpd.toFixed(2)} studs/s</div>
                        </div>
                        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                            <div className="text-[11px] text-slate-400">Asset ID</div>
                            <div className="text-xs font-mono text-slate-200 mt-1">{detailBait.assetId}</div>
                        </div>
                    </div>

                    <div className="bg-slate-950/50 border border-white/10 rounded-2xl p-4 space-y-1.5">
                        <BaitZoneNote bait={detailBait} />
                        <p className="text-[11px] text-slate-500">
                            A profundidade da isca é o limite dela: a profundidade real também depende da força e da barra.
                        </p>
                    </div>

                    <div className="bg-slate-950/50 border border-white/10 rounded-2xl p-4 space-y-3">
                        <h3 className="text-sm font-bold text-white">Simulador de Força com esta Isca (100% na Barra)</h3>
                        <div className="flex flex-wrap items-center gap-4">
                            <label className="text-xs text-slate-300">
                                Sua Força (0 – 16.625):
                                <input
                                    type="number"
                                    min={0}
                                    max={16625}
                                    value={calcStrength}
                                    onChange={e => setCalcStrength(Math.max(0, Math.min(16625, Number(e.target.value) || 0)))}
                                    className="liquid-input ml-2 w-28 rounded-xl px-3 py-1.5 text-xs font-mono"
                                />
                            </label>
                            <div className="text-xs text-slate-300">
                                Alcance: <strong className="text-sky-300 font-mono">{dist.toFixed(1)} studs</strong> •
                                Profundidade Real Atingida:{' '}
                                <strong className="text-emerald-300 font-mono">{estDepth.toFixed(1)} studs</strong>
                            </div>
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
                            Catálogo de Iscas ({BAITS_DATA.length})
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Fonte: <code className="text-sky-300 font-mono">BaitShopConfig</code> +{' '}
                            <code className="text-sky-300 font-mono">FishingConfig.BAITS</code>. O peso define a
                            profundidade máxima e velocidade de afundamento. A profundidade da isca é o limite dela: a real também depende da força e da barra.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                    <EditDataButton dataset="baits" label="Editar iscas" />
                    <ExportMdMenu
                        options={[
                            { label: `Todas as iscas (${BAITS_DATA.length})`, filename: 'pesca-rng-iscas', build: () => datasetToMarkdown('baits') },
                            {
                                label: `Somente filtradas (${filtered.length})`,
                                filename: 'pesca-rng-iscas-filtradas',
                                build: () => datasetToMarkdown('baits', filtered, `Iscas filtradas (${filtered.length})`),
                            },
                            {
                                label: 'Tabela de afundamento',
                                hint: 'Peso, profundidade e velocidade de cada isca',
                                filename: 'pesca-rng-iscas-afundamento',
                                build: () =>
                                    datasetToMarkdown(
                                        'baits',
                                        filtered.map(b => ({ ...b, label: `${b.label} — ${calcSinkSpeed(b.weight).toFixed(2)} studs/s` })),
                                        'Iscas — velocidade de afundamento'
                                    ),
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
                            placeholder="Buscar isca..."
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
                {filtered.map(bait => {
                    const color = RARITY_COLOR_MAP[bait.rarity] || '#38bdf8';
                    return (
                        <button
                            key={bait.key}
                            type="button"
                            onClick={() => onNavigate(`/wiki/baits/${encodeURIComponent(bait.key)}`)}
                            className="liquid-surface rounded-2xl p-4 text-left hover:border-sky-400/50 hover:-translate-y-1 transition-all cursor-pointer space-y-3"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[11px] font-mono text-slate-400">#{String(bait.id).padStart(2, '0')}</span>
                                <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                                    style={{ color, borderColor: `${color}55`, backgroundColor: `${color}15` }}
                                >
                                    {bait.rarity}
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl bg-slate-950/70 border border-white/10 flex items-center justify-center shrink-0 p-1.5">
                                    {(() => {
                                        const FallbackIcon = BAIT_FALLBACK_ICON[bait.key] || Compass;
                                        return (
                                            <RobloxAssetImg
                                                assetId={bait.assetId}
                                                alt={bait.label}
                                                fallback={<FallbackIcon className="w-6 h-6" style={{ color }} />}
                                            />
                                        );
                                    })()}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-white leading-tight">{bait.label}</h3>
                                    <p className="text-[11px] text-slate-400 leading-tight">{baitNamePT(bait)}</p>
                                    <p
                                        className="text-base font-bold font-mono text-emerald-300 mt-0.5"
                                        title={`${exactBig(bait.priceExact)} ${bigUnitName(bait.priceExact)}`}
                                    >
                                        {compactBig(bait.priceExact)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-white/10">
                                <span>{fmtNum(bait.weight)} kg</span>
                                <span className="font-mono text-sky-300">{fmtNum(bait.depth)} studs</span>
                            </div>
                            <BaitZoneNote bait={bait} compact />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
