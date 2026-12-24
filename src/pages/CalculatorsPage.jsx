import { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import {
    BAITS_DATA,
    calcCastSpeed,
    calcDepth,
    calcLandingDistance,
    calcLuckAt,
    calcSinkSpeed,
    calcSpeedTier,
    RODS_DATA,
} from '../data/gameDocsData';
import { LiquidSelect } from '../LiquidSelect';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { mdTable } from '../utils/exportMarkdown';
import { MUTATIONS_DATA } from '../data/gameDocsData';
import { fmtOneIn, fmtPct, mutationPerFish, rodRealChance } from '../data/wikiMath';

export function CalculatorsPage() {
    const [strength, setStrength] = useState(500);
    const [power, setPower] = useState(95);
    const [baitKey, setBaitKey] = useState('Minhoca');
    const [compareKeys, setCompareKeys] = useState(['Bamboo', 'Titan', 'Obsidian', 'Leviathan']);

    const bait = BAITS_DATA.find(b => b.key === baitKey) || BAITS_DATA[0];
    const dist = calcLandingDistance(power, strength);
    const speed = calcCastSpeed(power, strength);
    const tier = calcSpeedTier(speed);
    const luck = calcLuckAt(dist);
    const depth = calcDepth(dist, bait.weight);
    const sinkSpeed = calcSinkSpeed(bait.weight);

    const comparedRods = useMemo(
        () => compareKeys.map(k => RODS_DATA.find(r => r.key === k) || RODS_DATA[0]),
        [compareKeys]
    );
    const bestMut = Math.max(...comparedRods.map(r => r.mutPct));
    const golden = MUTATIONS_DATA.find(m => m.key === 'Golden');
    const cosmic = MUTATIONS_DATA.find(m => m.key === 'Cosmic');

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
            <section className="liquid-surface rounded-3xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <Calculator className="w-6 h-6 text-sky-400" />
                    <div>
                        <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white">
                            Calculadora de Pesca (Fórmulas Reais)
                        </h1>
                        <p className="text-xs text-slate-400">
                            Usa exatamente <code className="text-sky-300 font-mono">FishingConfig</code> e{' '}
                            <code className="text-sky-300 font-mono">Progression.depth</code>.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <EditDataButton dataset="rods" label="Editar varas" />
                    <EditDataButton dataset="baits" label="Editar iscas" />
                    <ExportMdMenu
                        options={[
                            {
                                label: 'Resultado da calculadora',
                                filename: 'pesca-rng-calculadora',
                                build: () =>
                                    `# Calculadora de Pesca\n\n${mdTable(
                                        [
                                            { k: 'Força', v: strength },
                                            { k: 'Barra de força (%)', v: power },
                                            { k: 'Isca', v: `${bait.label} (${bait.weight} kg)` },
                                            { k: 'Distância', v: `${dist.toFixed(1)} studs` },
                                            { k: 'Velocidade de lançamento', v: `${speed.toFixed(1)} (faixa: ${tier})` },
                                            { k: 'Sorte', v: `${luck.toFixed(3)}×` },
                                            { k: 'Profundidade', v: `${depth.toFixed(1)} studs` },
                                            { k: 'Afundamento', v: `${sinkSpeed.toFixed(2)} studs/s` },
                                        ],
                                        [
                                            { label: 'Item', key: 'k' },
                                            { label: 'Valor', key: 'v' },
                                        ]
                                    )}\n`,
                            },
                            {
                                label: 'Comparador de varas',
                                filename: 'pesca-rng-comparador-varas',
                                build: () =>
                                    `# Comparador de varas\n\n${mdTable(comparedRods, [
                                        { label: 'Vara', key: 'name' },
                                        { label: 'Raridade', key: 'rarity' },
                                        { label: 'Preço', key: 'priceDisplay' },
                                        { label: 'Chance da vara', get: r => fmtPct(r.mutPct / 100) },
                                        { label: 'Chance real', get: r => fmtPct(rodRealChance(r)) },
                                        { label: 'Golden por peixe', get: r => fmtPct(mutationPerFish(golden, r)) },
                                        { label: 'Cosmic por peixe', get: r => fmtPct(mutationPerFish(cosmic, r)) },
                                    ])}\n`,
                            },
                        ]}
                    />
                </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="text-xs text-slate-300">
                        Força do Personagem (0 – 16.625)
                        <input
                            type="number"
                            min={0}
                            max={16625}
                            value={strength}
                            onChange={e => setStrength(Math.max(0, Math.min(16625, Number(e.target.value) || 0)))}
                            className="liquid-input mt-1 w-full rounded-xl px-3 py-2 text-xs font-mono"
                        />
                    </label>
                    <label className="text-xs text-slate-300">
                        Potência da Barra (0 – 100%) {power >= 92 ? '• PERFECT!' : ''}
                        <input
                            type="number"
                            min={0}
                            max={100}
                            value={power}
                            onChange={e => setPower(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                            className="liquid-input mt-1 w-full rounded-xl px-3 py-2 text-xs font-mono"
                        />
                    </label>
                    <div>
                        <label className="block text-xs text-slate-300 mb-1">Isca Equipada</label>
                        <LiquidSelect
                            value={baitKey}
                            onChange={setBaitKey}
                            options={BAITS_DATA.map(b => ({ value: b.key, label: `${b.label} (${b.weight}kg)` }))}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Distância</div>
                        <div className="text-base font-bold text-white font-mono">{dist.toFixed(1)} studs</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Profundidade</div>
                        <div className="text-base font-bold text-sky-300 font-mono">{depth.toFixed(1)} studs</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Velocidade</div>
                        <div className="text-base font-bold text-amber-300 font-mono">{speed.toFixed(1)}/s</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Faixa de velocidade</div>
                        <div className="text-xs font-bold text-rose-300 font-mono mt-1">{tier}</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Sorte</div>
                        <div className="text-base font-bold text-emerald-300 font-mono">{luck.toFixed(2)}×</div>
                    </div>
                    <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-3">
                        <div className="text-[11px] text-slate-400">Afundamento</div>
                        <div className="text-base font-bold text-cyan-300 font-mono">{sinkSpeed.toFixed(2)}/s</div>
                    </div>
                </div>
            </section>

            {/* Comparador de 4 Varas */}
            <section className="liquid-surface rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-bold text-white">Comparador de Varas (até 4 equipamentos)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {comparedRods.map((rod, idx) => (
                        <div key={idx} className="bg-slate-950/60 border border-white/10 rounded-2xl p-4 space-y-3">
                            <LiquidSelect
                                value={rod.key}
                                onChange={val => {
                                    const next = [...compareKeys];
                                    next[idx] = val;
                                    setCompareKeys(next);
                                }}
                                options={RODS_DATA.map(r => ({ value: r.key, label: `#${r.number} ${r.name}` }))}
                                buttonClassName="rounded-xl px-3 py-2 text-xs font-semibold"
                            />
                            <div className="space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Raridade</span>
                                    <span className="text-white font-semibold">{rod.rarity}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Preço</span>
                                    <span className="text-emerald-300 font-mono">{rod.priceDisplay}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Chance da vara</span>
                                    <span className="font-mono text-sky-300">{fmtPct(rod.mutPct / 100)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Chance real</span>
                                    <span className={`font-mono font-bold ${rod.mutPct === bestMut ? 'text-amber-300' : 'text-white'}`}>
                                        {fmtPct(rodRealChance(rod))} {rod.mutPct === bestMut ? '★' : ''}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-400">Golden</span>
                                    <span className="font-mono text-amber-200 text-right">
                                        {fmtPct(mutationPerFish(golden, rod))} <span className="text-slate-500">({fmtOneIn(mutationPerFish(golden, rod))})</span>
                                    </span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-400">Cosmic</span>
                                    <span className="font-mono text-fuchsia-200 text-right">
                                        {fmtPct(mutationPerFish(cosmic, rod))} <span className="text-slate-500">({fmtOneIn(mutationPerFish(cosmic, rod))})</span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
