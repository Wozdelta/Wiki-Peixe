import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
    ACTIVE_ROBLOX_FISH,
    MUTATIONS_DATA,
    RARITIES_DATA,
    RODS_DATA,
    SIZE_MUTATIONS,
} from '../data/gameDocsData';
import { LiquidSelect } from '../LiquidSelect';
import { MutationOrbIcon } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, mdTable, rowToMarkdown, slugify } from '../utils/exportMarkdown';

export function MutationsPage() {
    const [fishId, setFishId] = useState(1);
    const [mutKey, setMutKey] = useState('Golden');
    const [sizeName, setSizeName] = useState('Normal');
    const [rodKey, setRodKey] = useState('Bamboo');

    const totalMutWeight = useMemo(
        () => MUTATIONS_DATA.reduce((acc, m) => acc + (m.id > 0 ? m.weight : 0), 0),
        []
    );

    const fish = ACTIVE_ROBLOX_FISH.find(f => f.id === Number(fishId)) || ACTIVE_ROBLOX_FISH[0];
    const mut = MUTATIONS_DATA.find(m => m.key === mutKey) || MUTATIONS_DATA[0];
    const size = SIZE_MUTATIONS.find(s => s.name === sizeName) || SIZE_MUTATIONS[0];
    const rod = RODS_DATA.find(r => r.key === rodKey) || RODS_DATA[0];

    const rarityInfo = RARITIES_DATA.find(r => r.name === fish.rarity) || RARITIES_DATA[0];
    const totalMult = rarityInfo.economy * mut.multiplier * size.bonus;
    const finalRate = Math.round(fish.rate * totalMult * 100) / 100;
    const finalSell = Math.round(fish.rate * 26 * totalMult);
    const rodMutChance = Math.min(1, Math.max(0, 0.05 + (rod.mutPct - 0.5) / 100));
    const mutProb = mut.id === 0 ? 1 - rodMutChance : rodMutChance * (mut.weight / totalMutWeight);
    const sizeProb = size.tickets / 10000000;

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
            <section className="liquid-surface rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white flex items-center gap-2.5">
                        <Sparkles className="w-6 h-6 text-sky-400" />
                        <span>Mutações, Tamanhos & Raridades</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                        Simulador fiel à fórmula de <code className="text-sky-300 font-mono">Chances.hydrate</code> e{' '}
                        <code className="text-sky-300 font-mono">Chances.mutation</code>.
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
                                    [
                                        datasetToMarkdown('mutations'),
                                        datasetToMarkdown('sizeMutations'),
                                        datasetToMarkdown('rarities'),
                                        datasetToMarkdown('activeFish'),
                                    ].join('\n'),
                            },
                            { label: `Mutações (${MUTATIONS_DATA.length})`, filename: 'pesca-rng-mutacoes', build: () => datasetToMarkdown('mutations') },
                            { label: `Tamanhos (${SIZE_MUTATIONS.length})`, filename: 'pesca-rng-tamanhos', build: () => datasetToMarkdown('sizeMutations') },
                            { label: `Raridades (${RARITIES_DATA.length})`, filename: 'pesca-rng-raridades', build: () => datasetToMarkdown('rarities') },
                            { label: `Peixes ativos (${ACTIVE_ROBLOX_FISH.length})`, filename: 'pesca-rng-peixes-ativos', build: () => datasetToMarkdown('activeFish') },
                            {
                                label: 'Resultado do simulador',
                                filename: 'pesca-rng-simulacao-mutacao',
                                build: () =>
                                    `# Simulação de mutação\n\n${mdTable(
                                        [
                                            { k: 'Peixe', v: fish.name },
                                            { k: 'Mutação', v: `${mut.key} (${mut.multiplier}×)` },
                                            { k: 'Tamanho', v: `${size.name} (${size.bonus}×)` },
                                            { k: 'Vara', v: `${rod.name} (${rod.mutPct}%)` },
                                            { k: 'Multiplicador total', v: `${totalMult}×` },
                                            { k: 'Renda no aquário', v: `$${finalRate}/s` },
                                            { k: 'Valor de venda', v: `$${finalSell}` },
                                            { k: 'Chance mutação × tamanho', v: `${(mutProb * sizeProb * 100).toFixed(6)}%` },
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
                        <label className="block text-[11px] text-slate-400 mb-1">Peixe (Roblox Catalog)</label>
                        <LiquidSelect
                            value={String(fishId)}
                            onChange={v => setFishId(Number(v))}
                            options={ACTIVE_ROBLOX_FISH.map(f => ({ value: String(f.id), label: `${f.name} ($${f.rate}/s)` }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Mutação Visual</label>
                        <LiquidSelect
                            value={mutKey}
                            onChange={setMutKey}
                            options={MUTATIONS_DATA.map(m => ({ value: m.key, label: `${m.key} (${m.multiplier}×)`, dotColor: m.palette[1] || m.palette[0] }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Tamanho</label>
                        <LiquidSelect
                            value={sizeName}
                            onChange={setSizeName}
                            options={SIZE_MUTATIONS.map(s => ({ value: s.name, label: `${s.name} (${s.bonus}×)` }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] text-slate-400 mb-1">Vara Equipada</label>
                        <LiquidSelect
                            value={rodKey}
                            onChange={setRodKey}
                            options={RODS_DATA.map(r => ({ value: r.key, label: `${r.name} (${r.mutPct}%)` }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Multiplicador Total</div>
                        <div className="text-lg font-bold text-amber-300 font-mono">{totalMult.toLocaleString('pt-BR')}×</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Renda no Aquário</div>
                        <div className="text-lg font-bold text-emerald-300 font-mono">${finalRate.toLocaleString('pt-BR')}/s</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Valor de Venda</div>
                        <div className="text-lg font-bold text-sky-300 font-mono">${finalSell.toLocaleString('pt-BR')}</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Chance Mutação × Tam.</div>
                        <div className="text-sm font-bold text-fuchsia-300 font-mono mt-1">
                            {(mutProb * sizeProb * 100).toFixed(6)}%
                        </div>
                    </div>
                </div>
            </section>

            {/* Grid das 16 Mutações */}
            <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Mutações Visuais ({MUTATIONS_DATA.length})</h2>
                    <EditDataButton dataset="mutations" label="Editar" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {MUTATIONS_DATA.map(m => (
                        <div key={m.key} className="liquid-surface rounded-2xl p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <MutationOrbIcon palette={m.palette} className="w-8 h-8 shrink-0" />
                                    <span className="text-sm font-bold text-white">{m.key}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <span className="text-xs font-mono font-bold text-amber-300">{m.multiplier}×</span>
                                    <EditDataButton dataset="mutations" rowKey={m.key} compact className="!p-1.5 !rounded-lg" label={`Editar ${m.key}`} />
                                    <ExportMdMenu
                                        compact
                                        className="[&>button]:!p-1.5 [&>button]:!rounded-lg"
                                        options={[{ label: m.key, filename: `mutacao-${slugify(m.key)}`, build: () => rowToMarkdown('mutations', m) }]}
                                    />
                                </div>
                            </div>
                            <p className="text-xs text-slate-400">
                                {m.name} • Peso: <code className="text-sky-300 font-mono">{m.weight}</code>
                                {m.seasonal ? ' • Sazonal' : ''}
                            </p>
                            <div className="flex gap-1.5 pt-1">
                                {(m.palette || []).map((hex, i) => (
                                    <span
                                        key={i}
                                        title={hex}
                                        className="w-5 h-5 rounded-md border border-white/20"
                                        style={{ backgroundColor: hex }}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Raridades */}
            <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Raridades ({RARITIES_DATA.length})</h2>
                    <EditDataButton dataset="rarities" label="Editar raridades" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                    {RARITIES_DATA.map(r => (
                        <div key={r.name} className="liquid-surface rounded-2xl p-3 text-center space-y-1">
                            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: r.color }} />
                            <div className="text-xs font-bold text-white">{r.name}</div>
                            <div className="text-[10px] text-slate-400">{r.pt}</div>
                            <div className="text-[11px] font-mono text-emerald-300">{r.economy.toLocaleString('pt-BR')}×</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Tamanhos */}
            <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Tamanhos ({SIZE_MUTATIONS.length})</h2>
                    <EditDataButton dataset="sizeMutations" label="Editar tamanhos" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {SIZE_MUTATIONS.map(sz => (
                        <div key={sz.name} className="liquid-surface rounded-2xl p-3 space-y-1">
                            <div className="text-xs font-bold text-white">{sz.name}</div>
                            <div className="text-[10px] font-mono text-slate-400">
                                Escala {sz.scale}× • {((sz.tickets / 10000000) * 100).toFixed(4)}%
                            </div>
                            <div className="text-[11px] font-mono text-emerald-300">{sz.bonus}× venda</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Peixes ativos no jogo */}
            <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">Peixes Ativos no Roblox ({ACTIVE_ROBLOX_FISH.length})</h2>
                    <EditDataButton dataset="activeFish" label="Editar peixes ativos" />
                </div>
                <div className="liquid-surface rounded-2xl overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead className="text-left text-slate-400 border-b border-white/10">
                            <tr>
                                <th className="px-3 py-2">#</th>
                                <th className="px-3 py-2">Nome</th>
                                <th className="px-3 py-2">Raridade</th>
                                <th className="px-3 py-2">Peso</th>
                                <th className="px-3 py-2">Perfil</th>
                                <th className="px-3 py-2">Tamanho</th>
                                <th className="px-3 py-2">$/s</th>
                                <th className="px-3 py-2">Venda</th>
                                <th className="px-3 py-2">Regiões</th>
                                <th className="px-3 py-2" />
                            </tr>
                        </thead>
                        <tbody>
                            {ACTIVE_ROBLOX_FISH.map(f => (
                                <tr key={f.id} className="border-t border-white/[0.06]">
                                    <td className="px-3 py-2 font-mono text-sky-300">{f.id}</td>
                                    <td className="px-3 py-2 font-bold text-white">{f.name}</td>
                                    <td className="px-3 py-2 text-slate-300">{f.rarity}</td>
                                    <td className="px-3 py-2 font-mono">{f.weight}</td>
                                    <td className="px-3 py-2">{f.profile}</td>
                                    <td className="px-3 py-2 font-mono">
                                        {f.minSize}–{f.maxSize}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-emerald-300">${f.rate}</td>
                                    <td className="px-3 py-2 font-mono">${f.sellBase}</td>
                                    <td className="px-3 py-2 font-mono text-slate-400">{(f.regions || []).join(', ')}</td>
                                    <td className="px-2 py-1">
                                        <EditDataButton dataset="activeFish" rowKey={f.id} compact className="!p-1.5" label={`Editar ${f.name}`} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
