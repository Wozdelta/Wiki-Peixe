import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Search, Sparkles } from 'lucide-react';
import { ACTIVE_ROBLOX_FISH, MUTATIONS_DATA, RARITIES_DATA, RODS_DATA, SIZE_MUTATIONS } from '../data/gameDocsData';
import {
    fishRealRate,
    fishRealSell,
    fmtMoney,
    fmtNum,
    fmtOneIn,
    fmtPct,
    mutationList,
    mutationPerFish,
    mutationShare,
    mutationWeightTotal,
    rarityColor,
    rarityMult,
    rodLabelWithChances,
    rodRealChance,
    sizeChance,
    zoneNames,
} from '../data/wikiMath';
import { LiquidSelect } from '../LiquidSelect';
import { MutationOrbIcon } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, mdTable, rowToMarkdown, slugify } from '../utils/exportMarkdown';

const SORTS = [
    { value: 'common', label: 'Mais comum' },
    { value: 'rare', label: 'Mais rara' },
    { value: 'mult', label: 'Maior multiplicador' },
    { value: 'name', label: 'Nome' },
];

/** Largura da barra em escala logarítmica, para as mutações raras continuarem visíveis. */
function logBarWidth(share, minShare, maxShare) {
    if (!(share > 0)) return 0;
    const lo = Math.log10(minShare);
    const hi = Math.log10(maxShare);
    if (hi === lo) return 100;
    return 6 + ((Math.log10(share) - lo) / (hi - lo)) * 94;
}

function MutationCard({ mut, rod, minShare, maxShare }) {
    const isNormal = mut.key === 'Normal';
    const color = mut.palette?.[2] || mut.palette?.[1] || mut.palette?.[0] || '#CEDAE9';
    const share = mutationShare(mut);
    const perFish = mutationPerFish(mut, rod);
    return (
        <article className="liquid-surface rounded-2xl p-4 flex flex-col gap-3">
            <header>
                <div className="flex items-center gap-2.5">
                    <MutationOrbIcon palette={mut.palette} className="w-8 h-8 shrink-0" />
                    <h3 className="text-sm font-bold text-white min-w-0 flex-1 leading-tight">{mut.key}</h3>
                    <span className="font-mono text-xl font-bold text-amber-300 shrink-0">{fmtNum(mut.multiplier)}×</span>
                </div>
                <p className="text-xs text-slate-400 mt-1 pl-[42px]">
                    {isNormal ? 'Sem mutação' : mut.name}
                    {mut.seasonal && (
                        <span className="ml-2 inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-200">
                            Sazonal (hoje sem trava de data)
                        </span>
                    )}
                </p>
            </header>

            <div className="rounded-xl bg-slate-950/55 border border-white/10 p-2.5">
                <div className="text-[10px] font-bold tracking-wider text-slate-400">QUANDO MUTA</div>
                {isNormal ? (
                    <div className="text-sm font-mono text-slate-400 mt-0.5">—</div>
                ) : (
                    <>
                        <div className="text-lg font-bold font-mono text-white mt-0.5">{fmtPct(share)}</div>
                        <div className="h-1.5 rounded-full bg-white/[0.06] mt-1.5 overflow-hidden" aria-hidden="true">
                            <div
                                className="h-full rounded-full"
                                style={{ width: `${logBarWidth(share, minShare, maxShare)}%`, backgroundColor: color }}
                            />
                        </div>
                    </>
                )}
            </div>

            <div className="rounded-xl bg-slate-950/55 border border-white/10 p-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                    <div className="text-[10px] font-bold tracking-wider text-slate-400">POR PEIXE PESCADO</div>
                    <div className="text-lg font-bold font-mono text-emerald-300 mt-0.5">{fmtPct(perFish)}</div>
                    <div className="text-[11px] font-mono text-slate-400">{fmtOneIn(perFish)}</div>
                </div>
                <span className="text-[10px] text-slate-400 text-right shrink-0 max-w-[45%] leading-tight">{rod.name}</span>
            </div>

            <footer className="mt-auto flex items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono text-slate-500 shrink-0">
                        {isNormal ? 'peso —' : `peso ${fmtNum(mut.weight)}`}
                    </span>
                    <div className="flex gap-1 overflow-hidden">
                        {(mut.palette || []).map((hex, i) => (
                            <span key={i} title={hex} className="w-3.5 h-3.5 rounded border border-white/20 shrink-0" style={{ backgroundColor: hex }} />
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    <EditDataButton dataset="mutations" rowKey={mut.key} compact className="!p-1.5 !rounded-lg" label={`Editar ${mut.key}`} />
                    <ExportMdMenu
                        compact
                        className="[&>button]:!p-1.5 [&>button]:!rounded-lg"
                        options={[{ label: mut.key, filename: `mutacao-${slugify(mut.key)}`, build: () => rowToMarkdown('mutations', mut) }]}
                    />
                </div>
            </footer>
        </article>
    );
}

const FISH_COLUMNS = [
    { key: 'id', label: '#', num: true },
    { key: 'name', label: 'Nome' },
    { key: 'rarity', label: 'Raridade', sortValue: f => RARITIES_DATA.find(r => r.name === f.rarity)?.rank || 0 },
    { key: 'weight', label: 'Peso', num: true },
    { key: 'size', label: 'Tamanho', sortValue: f => Number(f.minSize) },
    { key: 'kg', label: 'kg', num: true },
    { key: 'zone', label: 'Zona', sortValue: f => Math.min(...(f.regions || [99])) },
    { key: 'rate', label: 'Renda base', num: true },
    { key: 'mult', label: 'Mult. raridade', sortValue: f => rarityMult(f.rarity) },
    { key: 'realRate', label: 'Renda real', sortValue: fishRealRate },
    { key: 'realSell', label: 'Venda real', sortValue: fishRealSell },
];

function ActiveFishTable() {
    const [search, setSearch] = useState('');
    const [rarity, setRarity] = useState('all');
    const [sort, setSort] = useState({ key: 'id', dir: 1 });

    const rarityOptions = useMemo(() => {
        const used = new Set(ACTIVE_ROBLOX_FISH.map(f => f.rarity));
        const list = RARITIES_DATA.filter(r => used.has(r.name));
        return [
            { value: 'all', label: `Todas as raridades (${list.length})` },
            ...list.map(r => ({ value: r.name, label: r.name, dotColor: r.color })),
        ];
    }, []);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        const col = FISH_COLUMNS.find(c => c.key === sort.key) || FISH_COLUMNS[0];
        const value = col.sortValue || (f => (col.num ? Number(f[col.key]) : String(f[col.key] || '')));
        return ACTIVE_ROBLOX_FISH.filter(f => {
            if (rarity !== 'all' && f.rarity !== rarity) return false;
            if (q && !`${f.id} ${f.name} ${f.key} ${f.rarity} ${zoneNames(f.regions).join(' ')}`.toLowerCase().includes(q)) return false;
            return true;
        }).sort((a, b) => {
            const va = value(a);
            const vb = value(b);
            const cmp = typeof va === 'string' ? va.localeCompare(vb, 'pt-BR') : va - vb;
            return (cmp || Number(a.id) - Number(b.id)) * sort.dir;
        });
    }, [rarity, search, sort]);

    const toggleSort = key => setSort(prev => (prev.key === key ? { key, dir: -prev.dir } : { key, dir: 1 }));

    return (
        <section className="space-y-3" id="peixes-ativos">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">Peixes no jogo ({ACTIVE_ROBLOX_FISH.length})</h2>
                <EditDataButton dataset="activeFish" label="Editar peixes ativos" />
            </div>
            <p className="text-xs text-slate-400 max-w-3xl">
                Valores de um peixe <strong className="text-slate-200">normal, de tamanho normal</strong>. No jogo a renda base é
                multiplicada pela raridade: <span className="font-mono text-slate-300">renda real = base × raridade</span> e{' '}
                <span className="font-mono text-slate-300">venda real = base × 26 × raridade</span>.
            </p>
            <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                        type="search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Buscar peixe ou zona..."
                        aria-label="Buscar peixe ou zona"
                        className="liquid-input w-full rounded-xl pl-9 pr-3 py-2 text-xs"
                    />
                </div>
                <LiquidSelect value={rarity} onChange={setRarity} options={rarityOptions} className="min-w-[200px]" buttonClassName="rounded-xl px-3 py-2 text-xs font-medium" />
                <span className="text-[11px] text-slate-400">{rows.length} peixes</span>
            </div>
            <div className="liquid-surface rounded-2xl overflow-auto max-h-[640px]">
                <table className="w-full text-xs">
                    <thead className="sticky top-0 z-10 bg-[#0b1326] text-left text-slate-400 border-b border-white/10">
                        <tr>
                            {FISH_COLUMNS.map(c => (
                                <th key={c.key} scope="col" className="px-3 py-2 whitespace-nowrap" aria-sort={sort.key === c.key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                                    <button type="button" onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                                        {c.label}
                                        {sort.key === c.key && (sort.dir > 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)}
                                    </button>
                                </th>
                            ))}
                            <th className="px-2 py-2"><span className="sr-only">Editar</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(f => (
                            <tr key={f.id} className="border-t border-white/[0.06] hover:bg-white/[0.03]">
                                <td className="px-3 py-2 font-mono text-sky-300">{f.id}</td>
                                <td className="px-3 py-2 font-bold text-white whitespace-nowrap">{f.name}</td>
                                <td className="px-3 py-2 whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: rarityColor(f.rarity) }} />
                                        {f.rarity}
                                    </span>
                                </td>
                                <td className="px-3 py-2 font-mono">{fmtNum(f.weight, 3)}</td>
                                <td className="px-3 py-2 font-mono whitespace-nowrap">{fmtNum(f.minSize)}–{fmtNum(f.maxSize)}</td>
                                <td className="px-3 py-2 font-mono">{fmtNum(f.kg)}</td>
                                <td className="px-3 py-2 text-slate-300 whitespace-nowrap">{zoneNames(f.regions).join(', ') || '—'}</td>
                                <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{fmtMoney(f.rate)}/s</td>
                                <td className="px-3 py-2 font-mono text-slate-300">{fmtNum(rarityMult(f.rarity))}×</td>
                                <td className="px-3 py-2 font-mono font-bold text-emerald-300 whitespace-nowrap">{fmtMoney(fishRealRate(f))}/s</td>
                                <td className="px-3 py-2 font-mono font-bold text-sky-300 whitespace-nowrap">{fmtMoney(fishRealSell(f))}</td>
                                <td className="px-2 py-1">
                                    <EditDataButton dataset="activeFish" rowKey={f.id} compact className="!p-1.5" label={`Editar ${f.name}`} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export function MutationsPage() {
    const sortedFish = useMemo(() => [...ACTIVE_ROBLOX_FISH].sort((a, b) => Number(a.id) - Number(b.id)), []);
    const [fishId, setFishId] = useState(() => sortedFish[0]?.id ?? 1);
    const [mutKey, setMutKey] = useState('Golden');
    const [sizeName, setSizeName] = useState('Normal');
    const [rodKey, setRodKey] = useState(RODS_DATA[0]?.key || 'Bamboo');
    const [order, setOrder] = useState('common');

    const fish = ACTIVE_ROBLOX_FISH.find(f => f.id === Number(fishId)) || sortedFish[0];
    const mut = MUTATIONS_DATA.find(m => m.key === mutKey) || MUTATIONS_DATA[0];
    const size = SIZE_MUTATIONS.find(s => s.name === sizeName) || SIZE_MUTATIONS[0];
    const rod = RODS_DATA.find(r => r.key === rodKey) || RODS_DATA[0];

    const muts = mutationList();
    const shares = muts.map(mutationShare).filter(s => s > 0);
    const minShare = Math.min(...shares);
    const maxShare = Math.max(...shares);
    const normal = MUTATIONS_DATA.find(m => m.key === 'Normal') || { key: 'Normal', name: 'Normal', weight: 0, multiplier: 1, palette: ['#CEDAE9'] };

    const ordered = useMemo(() => {
        const list = [...muts];
        if (order === 'common') list.sort((a, b) => b.weight - a.weight);
        if (order === 'rare') list.sort((a, b) => a.weight - b.weight);
        if (order === 'mult') list.sort((a, b) => b.multiplier - a.multiplier);
        if (order === 'name') list.sort((a, b) => a.key.localeCompare(b.key, 'pt-BR'));
        return list;
    }, [muts, order]);

    const totalMult = rarityMult(fish?.rarity) * Number(mut.multiplier) * Number(size.bonus);
    const finalRate = Number(fish?.rate || 0) * totalMult;
    const finalSell = Number(fish?.rate || 0) * 26 * totalMult;
    const comboChance = mutationPerFish(mut, rod) * sizeChance(size);
    const rodOptions = RODS_DATA.map(r => ({ value: r.key, label: rodLabelWithChances(r) }));

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
            <section className="liquid-surface rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="max-w-3xl">
                        <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
                            <Sparkles className="w-6 h-6 text-sky-400" aria-hidden="true" />
                            <span>Mutações ({muts.length})</span>
                        </h1>
                        <p className="text-sm text-slate-200 mt-2 leading-relaxed">
                            Primeiro o jogo sorteia se o peixe muta. Isso depende da vara. Se mutar, sorteia qual mutação. O tamanho é sorteado à parte.
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                            Fórmula de <code className="font-mono">Chances.hydrate</code> e <code className="font-mono">Chances.mutation</code>: chance real da vara = 5% + (chance da vara − 0,5%).
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <EditDataButton dataset="mutations" label="Editar mutações" />
                        <ExportMdMenu
                            options={[
                                {
                                    label: 'Mutações + Tamanhos + Raridades',
                                    filename: 'pesca-rng-mutacoes-completo',
                                    build: () =>
                                        [datasetToMarkdown('mutations'), datasetToMarkdown('sizeMutations'), datasetToMarkdown('rarities'), datasetToMarkdown('activeFish')].join('\n'),
                                },
                                {
                                    label: `Chances com ${rod.name}`,
                                    filename: `pesca-rng-chances-${slugify(rod.key)}`,
                                    build: () =>
                                        `# Chances de mutação — ${rod.name}\n\nChance real da vara: ${fmtPct(rodRealChance(rod))}\n\n${mdTable(
                                            [normal, ...ordered].map(m => ({
                                                k: m.key,
                                                w: m.key === 'Normal' ? '—' : fmtPct(mutationShare(m)),
                                                p: fmtPct(mutationPerFish(m, rod)),
                                                o: fmtOneIn(mutationPerFish(m, rod)),
                                                x: `${m.multiplier}×`,
                                            })),
                                            [
                                                { label: 'Mutação', key: 'k' },
                                                { label: 'Quando muta', key: 'w' },
                                                { label: 'Por peixe', key: 'p' },
                                                { label: '1 em X', key: 'o' },
                                                { label: 'Mult.', key: 'x' },
                                            ]
                                        )}\n`,
                                },
                                { label: `Tamanhos (${SIZE_MUTATIONS.length})`, filename: 'pesca-rng-tamanhos', build: () => datasetToMarkdown('sizeMutations') },
                                { label: `Raridades (${RARITIES_DATA.length})`, filename: 'pesca-rng-raridades', build: () => datasetToMarkdown('rarities') },
                                { label: `Peixes no jogo (${ACTIVE_ROBLOX_FISH.length})`, filename: 'pesca-rng-peixes-ativos', build: () => datasetToMarkdown('activeFish') },
                                {
                                    label: 'Resultado do simulador',
                                    filename: 'pesca-rng-simulacao-mutacao',
                                    build: () =>
                                        `# Simulação de mutação\n\n${mdTable(
                                            [
                                                { k: 'Peixe', v: `${fish?.name} (${fish?.rarity})` },
                                                { k: 'Mutação', v: `${mut.key} (${mut.multiplier}×)` },
                                                { k: 'Tamanho', v: `${size.name} (${size.bonus}×)` },
                                                { k: 'Vara', v: rodLabelWithChances(rod) },
                                                { k: 'Multiplicador total', v: `${fmtNum(totalMult)}×` },
                                                { k: 'Renda no aquário', v: `${fmtMoney(finalRate, 2)}/s` },
                                                { k: 'Valor de venda', v: fmtMoney(finalSell) },
                                                { k: 'Chance desta combinação', v: `${fmtPct(comboChance)} (${fmtOneIn(comboChance)})` },
                                            ],
                                            [
                                                { label: 'Item', key: 'k' },
                                                { label: 'Valor', key: 'v' },
                                            ]
                                        )}\n`,
                                },
                            ]}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Peixe</label>
                        <LiquidSelect
                            value={String(fishId)}
                            onChange={v => setFishId(Number(v))}
                            options={sortedFish.map(f => ({
                                value: String(f.id),
                                label: `#${f.id} ${f.name} • ${f.rarity} • ${fmtMoney(fishRealRate(f))}/s`,
                                dotColor: rarityColor(f.rarity),
                            }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Mutação</label>
                        <LiquidSelect
                            value={mutKey}
                            onChange={setMutKey}
                            options={[normal, ...muts].map(m => ({ value: m.key, label: `${m.key} (${m.multiplier}×)`, dotColor: m.palette?.[1] || m.palette?.[0] }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Tamanho</label>
                        <LiquidSelect
                            value={sizeName}
                            onChange={setSizeName}
                            options={SIZE_MUTATIONS.map(s => ({ value: s.name, label: `${s.name} (${fmtNum(s.bonus)}×)` }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Vara Equipada</label>
                        <LiquidSelect value={rodKey} onChange={setRodKey} options={rodOptions} buttonClassName="rounded-xl px-3 py-2 text-xs font-medium" />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Multiplicador total</div>
                        <div className="text-lg font-bold text-amber-300 font-mono">{fmtNum(totalMult)}×</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Renda no aquário</div>
                        <div className="text-lg font-bold text-emerald-300 font-mono">{fmtMoney(finalRate, 2)}/s</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Valor de venda</div>
                        <div className="text-lg font-bold text-sky-300 font-mono">{fmtMoney(finalSell)}</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Chance desta combinação</div>
                        <div className="text-lg font-bold text-fuchsia-300 font-mono">{fmtPct(comboChance)}</div>
                        <div className="text-[11px] font-mono text-slate-400">{fmtOneIn(comboChance)}</div>
                        <div className="text-[10px] text-slate-500 mt-1 leading-tight">inclui vara, mutação e tamanho; não inclui a espécie</div>
                    </div>
                </div>
            </section>

            <section className="space-y-3" aria-labelledby="mut-grid-title">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 id="mut-grid-title" className="text-lg font-bold text-white">Chances de cada mutação</h2>
                        <p className="text-[11px] text-slate-400">
                            Com a vara <strong className="text-slate-200">{rod.name}</strong>: chance real de mutar {fmtPct(rodRealChance(rod))}. Soma dos pesos:{' '}
                            {fmtNum(mutationWeightTotal())}. Barra em escala (logarítmica).
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <LiquidSelect value={rodKey} onChange={setRodKey} options={rodOptions} className="min-w-[260px]" buttonClassName="rounded-xl px-3 py-2 text-xs font-medium" />
                        <LiquidSelect value={order} onChange={setOrder} options={SORTS} className="min-w-[170px]" buttonClassName="rounded-xl px-3 py-2 text-xs font-medium" />
                    </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    <MutationCard mut={normal} rod={rod} minShare={minShare} maxShare={maxShare} />
                    {ordered.map(m => (
                        <MutationCard key={m.key} mut={m} rod={rod} minShare={minShare} maxShare={maxShare} />
                    ))}
                </div>
            </section>

            <section className="space-y-3" id="raridades">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Raridades ({RARITIES_DATA.length})</h2>
                    <EditDataButton dataset="rarities" label="Editar raridades" />
                </div>
                <p className="text-xs text-slate-400">O multiplicador da raridade vale para a renda no aquário e para a venda.</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                    {RARITIES_DATA.map(r => (
                        <div key={r.name} className="liquid-surface rounded-2xl p-3 text-center space-y-1">
                            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: r.color }} />
                            <div className="text-xs font-bold text-white">{r.name}</div>
                            <div className="text-[10px] text-slate-400">{r.pt}</div>
                            <div className="text-[11px] font-mono text-emerald-300">{fmtNum(r.economy)}×</div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Tamanhos ({SIZE_MUTATIONS.length})</h2>
                    <EditDataButton dataset="sizeMutations" label="Editar tamanhos" />
                </div>
                <p className="text-xs text-slate-400">
                    Sorteado à parte da mutação. O multiplicador do tamanho vale para a <strong className="text-slate-200">venda e para a renda no aquário</strong>.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {SIZE_MUTATIONS.map(sz => {
                        const p = sizeChance(sz);
                        return (
                            <div key={sz.name} className="liquid-surface rounded-2xl p-3 space-y-1">
                                <div className="text-xs font-bold text-white">{sz.name}</div>
                                <div className="text-sm font-mono font-bold text-sky-200">{fmtPct(p)}</div>
                                <div className="text-[10px] font-mono text-slate-400">{fmtOneIn(p)}</div>
                                <div className="text-[10px] font-mono text-slate-500">escala {fmtNum(sz.scale)}×</div>
                                <div className="text-[11px] font-mono text-emerald-300">{fmtNum(sz.bonus)}× venda e renda</div>
                            </div>
                        );
                    })}
                </div>
            </section>

            <ActiveFishTable />
        </div>
    );
}
