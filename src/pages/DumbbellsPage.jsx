import { useMemo, useState } from 'react';
import { Download, Dumbbell, Search } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DUMBBELLS_DATA, getXpRequiredForLevel } from '../data/gameDocsData';
import { DumbbellStudIcon } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { datasetToMarkdown, mdTable } from '../utils/exportMarkdown';

const DUMBBELL_MD_COLUMNS = [
    { label: 'Nível', key: 'id' },
    { label: 'Nome', key: 'name' },
    { label: 'XP / Rep', key: 'xpPerRepDisplay' },
    { label: 'XP necessário', key: 'xpRequiredDisplay' },
    { label: 'Força', key: 'strengthAtLevel' },
    { label: 'Preço', key: 'priceDisplay' },
    { label: 'Preço exato', key: 'priceExact' },
    { label: 'Reps p/ nível', key: 'repsNeeded' },
];

function dumbbellTableMd(list, title) {
    return `# ${title}\n\n> Pesca RNG — Wiki Oficial • Exportado em ${new Date().toISOString().slice(0, 10)}\n\n${mdTable(list, DUMBBELL_MD_COLUMNS)}\n`;
}

export function DumbbellsPage() {
    const [search, setSearch] = useState('');
    const [fromLevel, setFromLevel] = useState(1);
    const [toLevel, setToLevel] = useState(10);
    const [selectedDumbbellId, setSelectedDumbbellId] = useState(1);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return DUMBBELLS_DATA;
        return DUMBBELLS_DATA.filter(d => `${d.id} ${d.name} ${d.modelName}`.toLowerCase().includes(q));
    }, [search]);

    const sim = useMemo(() => {
        const start = Math.max(1, Math.min(80, Number(fromLevel) || 1));
        const end = Math.max(start, Math.min(120, Number(toLevel) || start));
        const db =
            DUMBBELLS_DATA.find(d => d.id === Number(selectedDumbbellId)) ||
            DUMBBELLS_DATA[Math.max(0, Math.min(DUMBBELLS_DATA.length - 1, (Number(selectedDumbbellId) || 1) - 1))];
        let totalXp = 0n;
        for (let lv = start; lv < end; lv++) {
            totalXp += getXpRequiredForLevel(lv);
        }
        const reps = db.xpPerRepBigInt > 0n ? (totalXp + db.xpPerRepBigInt - 1n) / db.xpPerRepBigInt : 0n;
        const seconds = Number(reps) * 0.5;
        return {
            totalXpStr: totalXp.toString(),
            repsStr: reps.toString(),
            seconds: Number.isFinite(seconds) ? seconds : 0,
            strengthGain: (end - start) * 5,
            db,
        };
    }, [fromLevel, selectedDumbbellId, toLevel]);

    const chartData = useMemo(
        () =>
            DUMBBELLS_DATA.slice(0, 30).map(d => ({
                id: `Lv ${d.id}`,
                xpPerRep: Number(d.xpPerRepBigInt),
                xpReq: Number(getXpRequiredForLevel(d.id)),
            })),
        []
    );

    const exportCsv = () => {
        const header = 'Level,Name,ModelName,XPPerRep,XPRequired,StrengthAtLevel,PriceDisplay,RepsNeeded\n';
        const rows = filtered
            .map(d => `${d.id},"${d.name}",${d.modelName},${d.xpPerRepBigInt.toString()},${getXpRequiredForLevel(d.id).toString()},${d.strengthAtLevel},"${d.priceDisplay}",${d.repsNeeded}`)
            .join('\n');
        const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'pesca_rng_halteres_80.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
            <section className="liquid-surface rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white">
                            Halteres & Sistema de Treinamento ({DUMBBELLS_DATA.length} Níveis)
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 mt-1">
                            Cada repetição leva <code className="text-sky-300 font-mono">0.5s</code> (
                            <code className="text-sky-300 font-mono">TrainingConfig.REP_TIME</code>) e cada nível
                            concede <code className="text-emerald-300 font-mono">+5 Força</code> (máximo{' '}
                            <code className="text-amber-300 font-mono">16.625</code>).
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                    <EditDataButton dataset="dumbbells" label="Editar halteres" />
                    <ExportMdMenu
                        options={[
                            {
                                label: `Todos os halteres (${DUMBBELLS_DATA.length})`,
                                hint: 'Com XP, força, preço e reps calculados',
                                filename: 'pesca-rng-halteres',
                                build: () => dumbbellTableMd(DUMBBELLS_DATA, `Halteres (${DUMBBELLS_DATA.length})`),
                            },
                            search && {
                                label: `Somente a busca (${filtered.length})`,
                                filename: 'pesca-rng-halteres-filtrados',
                                build: () => dumbbellTableMd(filtered, `Halteres filtrados (${filtered.length})`),
                            },
                            {
                                label: 'Simulação de treino atual',
                                filename: 'pesca-rng-simulacao-treino',
                                build: () =>
                                    `# Simulação de treino\n\n${mdTable(
                                        [
                                            { k: 'Level inicial', v: fromLevel },
                                            { k: 'Level final', v: toLevel },
                                            { k: 'Haltere', v: sim.db?.name },
                                            { k: 'XP total', v: sim.totalXpStr },
                                            { k: 'Repetições', v: sim.repsStr },
                                            { k: 'Tempo (s)', v: sim.seconds },
                                            { k: 'Força ganha', v: sim.strengthGain },
                                        ],
                                        [
                                            { label: 'Item', key: 'k' },
                                            { label: 'Valor', key: 'v' },
                                        ]
                                    )}\n`,
                            },
                            { label: 'Dados brutos (tabela do banco)', filename: 'pesca-rng-halteres-db', build: () => datasetToMarkdown('dumbbells') },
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

                {/* Simulador de Treinamento */}
                <div className="bg-slate-950/55 border border-white/10 rounded-2xl p-4 grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4 items-center">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <label className="text-xs text-slate-300">
                            Level Atual
                            <input
                                type="number"
                                min={1}
                                max={120}
                                value={fromLevel}
                                onChange={e => setFromLevel(e.target.value)}
                                className="liquid-input mt-1 w-full rounded-xl px-3 py-2 text-xs font-mono"
                            />
                        </label>
                        <label className="text-xs text-slate-300">
                            Level Desejado
                            <input
                                type="number"
                                min={1}
                                max={120}
                                value={toLevel}
                                onChange={e => setToLevel(e.target.value)}
                                className="liquid-input mt-1 w-full rounded-xl px-3 py-2 text-xs font-mono"
                            />
                        </label>
                        <label className="text-xs text-slate-300">
                            Halter Usado (1–80)
                            <input
                                type="number"
                                min={1}
                                max={80}
                                value={selectedDumbbellId}
                                onChange={e => setSelectedDumbbellId(e.target.value)}
                                className="liquid-input mt-1 w-full rounded-xl px-3 py-2 text-xs font-mono"
                            />
                        </label>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2.5">
                            <div className="text-[10px] text-slate-400">Repetições</div>
                            <div className="text-xs sm:text-sm font-bold text-sky-300 font-mono truncate">{sim.repsStr}</div>
                        </div>
                        <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2.5">
                            <div className="text-[10px] text-slate-400">Tempo Est.</div>
                            <div className="text-xs sm:text-sm font-bold text-amber-300 font-mono">
                                {sim.seconds < 120 ? `${sim.seconds.toFixed(1)}s` : `${(sim.seconds / 60).toFixed(1)}m`}
                            </div>
                        </div>
                        <div className="bg-slate-900/80 border border-white/10 rounded-xl p-2.5">
                            <div className="text-[10px] text-slate-400">+Força</div>
                            <div className="text-xs sm:text-sm font-bold text-emerald-300 font-mono">+{sim.strengthGain}</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Gráfico de Curva de XP */}
            <section className="liquid-surface rounded-3xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-white">Curva de XP Necessário vs XP por Repetição (Níveis 1–30)</h2>
                <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                            <XAxis dataKey="id" stroke="#94a3b8" fontSize={10} />
                            <YAxis stroke="#94a3b8" fontSize={10} />
                            <Tooltip contentStyle={{ background: '#0b1326', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 12, fontSize: 11 }} />
                            <Area type="monotone" dataKey="xpPerRep" name="XP/Rep" stroke="#38bdf8" fill="#38bdf833" />
                            <Area type="monotone" dataKey="xpReq" name="XP Nível" stroke="#f59e0b" fill="#f59e0b22" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </section>

            {/* Tabela completa dos 80 Halteres */}
            <section className="liquid-surface rounded-3xl overflow-hidden">
                <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <Dumbbell className="w-4 h-4 text-amber-400" />
                        <span>Tabela Completa ({filtered.length}/80)</span>
                    </div>
                    <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Filtrar halter..."
                            className="liquid-input w-full rounded-xl pl-9 pr-3 py-1.5 text-xs"
                        />
                    </div>
                </div>
                <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
                    <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 bg-[#0b1326] border-b border-white/10 text-[11px] uppercase text-slate-400">
                            <tr>
                                <th className="py-2.5 px-3">Level</th>
                                <th className="py-2.5 px-3">Nome</th>
                                <th className="py-2.5 px-3">XP / Rep</th>
                                <th className="py-2.5 px-3">XP Necessário</th>
                                <th className="py-2.5 px-3">Força</th>
                                <th className="py-2.5 px-3">Preço</th>
                                <th className="py-2.5 px-3">Reps p/ Nível</th>
                                <th className="py-2.5 px-3 w-10" />
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(d => (
                                <tr key={d.id} className="border-b border-white/[0.06] hover:bg-white/[0.04]">
                                    <td className="py-2 px-3 font-mono text-sky-300 font-bold">#{String(d.id).padStart(2, '0')}</td>
                                    <td className="py-2 px-3 font-semibold text-white">
                                        <div className="flex items-center gap-2.5">
                                            <DumbbellStudIcon level={d.id} className="w-7 h-7 shrink-0" />
                                            <span>{d.name}</span>
                                        </div>
                                    </td>
                                    <td className="py-2 px-3 font-mono text-emerald-300">{d.xpPerRepDisplay}</td>
                                    <td className="py-2 px-3 font-mono text-slate-300">{d.xpRequiredDisplay}</td>
                                    <td className="py-2 px-3 font-mono text-amber-300">{d.strengthAtLevel}</td>
                                    <td className="py-2 px-3 font-mono text-slate-200">{d.priceDisplay}</td>
                                    <td className="py-2 px-3 font-mono text-slate-400">{d.repsNeeded}</td>
                                    <td className="py-1 px-2">
                                        <EditDataButton dataset="dumbbells" rowKey={d.id} compact label={`Editar ${d.name}`} className="!p-1.5" />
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
