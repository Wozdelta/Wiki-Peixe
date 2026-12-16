import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Anchor,
    BookOpen,
    Compass,
    Dumbbell,
    Fish,
    Search,
    Sparkles,
    Terminal,
    X,
} from 'lucide-react';
import {
    BAITS_DATA,
    DUMBBELLS_DATA,
    INDEX_AREAS_DATA,
    MUTATIONS_DATA,
    RODS_DATA,
} from '../data/gameDocsData';
import { INITIAL_DATA } from '../fishEngine';
import { DumbbellStudIcon, MutationOrbIcon, RobloxAssetImg } from './RobloxAssetImg';

export function GlobalSearchModal({ isOpen, onClose, onNavigate }) {
    const [query, setQuery] = useState('');
    const [activeIdx, setActiveIdx] = useState(0);
    const inputRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setActiveIdx(0);
            setTimeout(() => inputRef.current?.focus(), 40);
        }
    }, [isOpen]);

    const allItems = useMemo(() => {
        const list = [];
        for (const area of INITIAL_DATA) {
            for (const f of area.fish) {
                const slug = f.nameEN.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                list.push({
                    type: 'Peixe',
                    title: `${f.nameEN} (${f.namePT})`,
                    subtitle: `Área ${String(area.id).padStart(2, '0')} • ${area.nameEN} • ${f.rarity}`,
                    path: `/wiki/fish/${slug}`,
                    icon: Fish,
                    keywords: `${f.nameEN} ${f.namePT} ${f.rarity} ${area.nameEN} ${f.theme}`,
                });
            }
        }
        for (const r of RODS_DATA) {
            list.push({
                type: 'Vara',
                title: r.name,
                subtitle: `#${r.number} • ${r.rarity} • ${r.priceDisplay} • ${r.mutPct}% Mutação`,
                path: `/wiki/rods/${r.key}`,
                icon: Anchor,
                assetId: r.assetId,
                keywords: `${r.name} ${r.key} ${r.rarity} ${r.assetId}`,
            });
        }
        for (const b of BAITS_DATA) {
            list.push({
                type: 'Isca',
                title: `${b.label} (${b.key})`,
                subtitle: `#${b.id} • ${b.rarity} • ${b.weight}kg • ${b.depth} studs`,
                path: `/wiki/baits/${encodeURIComponent(b.key)}`,
                icon: Compass,
                assetId: b.assetId,
                keywords: `${b.label} ${b.key} ${b.rarity} ${b.assetId}`,
            });
        }
        for (const d of DUMBBELLS_DATA) {
            list.push({
                type: 'Halter',
                title: d.name,
                subtitle: `Nível ${d.id} • ${d.priceDisplay} • ${d.xpPerRepDisplay} XP/rep`,
                path: '/wiki/dumbbells',
                icon: Dumbbell,
                dumbbellLevel: d.id,
                keywords: `${d.name} ${d.modelName} level ${d.id}`,
            });
        }
        for (const m of MUTATIONS_DATA) {
            list.push({
                type: 'Mutação',
                title: `${m.key} (${m.name})`,
                subtitle: `${m.multiplier}× Multiplicador • Peso ${m.weight}`,
                path: '/wiki/mutations',
                icon: Sparkles,
                mutationPalette: m.palette,
                keywords: `${m.key} ${m.name}`,
            });
        }
        for (const a of INDEX_AREAS_DATA) {
            list.push({
                type: 'Profundidade',
                title: `${String(a.order).padStart(2, '0')}. ${a.name}`,
                subtitle: `Index Area • ${a.status} • Asset ${a.assetId}`,
                path: '/wiki/depths',
                icon: BookOpen,
                assetId: a.assetId,
                keywords: `${a.name} ${a.id} ${a.assetId}`,
            });
        }
        list.push(
            {
                type: 'Docs',
                title: 'Documentação Técnica Completa (GAME_DOCUMENTATION.md)',
                subtitle: 'Arquitetura, Scripts, Remotes, DataStore e AI Context',
                path: '/developers',
                icon: Terminal,
                keywords: 'documentacao tecnica scripts datastore remotes architecture ai',
            },
            {
                type: 'Ferramenta',
                title: 'Calculadoras de Pesca, Renda & Comparador',
                subtitle: 'Simulador com fórmulas reais de alcance, sorte, profundidade e aquário',
                path: '/wiki/calculators',
                icon: Compass,
                keywords: 'calculadora pesca sorte profundidade renda aquario comparador',
            }
        );
        return list;
    }, []);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return allItems.slice(0, 12);
        return allItems
            .filter(
                item =>
                    item.title.toLowerCase().includes(q) ||
                    item.subtitle.toLowerCase().includes(q) ||
                    item.keywords.toLowerCase().includes(q)
            )
            .slice(0, 18);
    }, [allItems, query]);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = e => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx(i => (results.length ? (i + 1) % results.length : 0));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx(i => (results.length ? (i - 1 + results.length) % results.length : 0));
            } else if (e.key === 'Enter' && results[activeIdx]) {
                e.preventDefault();
                onNavigate(results[activeIdx].path);
                onClose();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [activeIdx, isOpen, onClose, onNavigate, results]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] px-4 liquid-backdrop-in"
            onClick={onClose}
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in w-full max-w-2xl rounded-3xl overflow-hidden"
            >
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
                    <Search className="w-4 h-4 text-sky-400 shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => {
                            setQuery(e.target.value);
                            setActiveIdx(0);
                        }}
                        placeholder="Pesquisar peixes, varas, iscas, halteres, mutações, Asset IDs ou docs..."
                        className="flex-1 bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
                    />
                    <kbd className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-slate-900/90 border border-white/10 text-[10px] font-mono text-slate-400">
                        ESC
                    </kbd>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
                    {results.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-400">
                            Nenhum resultado encontrado para "{query}".
                        </div>
                    ) : (
                        results.map((item, idx) => {
                            const Icon = item.icon;
                            const active = idx === activeIdx;
                            return (
                                <button
                                    key={`${item.type}-${item.title}-${idx}`}
                                    type="button"
                                    onMouseEnter={() => setActiveIdx(idx)}
                                    onClick={() => {
                                        onNavigate(item.path);
                                        onClose();
                                    }}
                                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                                        active
                                            ? 'bg-sky-500/20 border border-sky-400/30 text-white'
                                            : 'border border-transparent text-slate-300 hover:bg-white/[0.05]'
                                    }`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-8 h-8 rounded-xl bg-slate-900/80 border border-white/10 flex items-center justify-center shrink-0 text-sky-400 p-1 overflow-hidden">
                                            {item.assetId ? (
                                                <RobloxAssetImg assetId={item.assetId} alt={item.title} fallback={<Icon className="w-4 h-4" />} />
                                            ) : item.dumbbellLevel ? (
                                                <DumbbellStudIcon level={item.dumbbellLevel} className="w-6 h-6" />
                                            ) : item.mutationPalette ? (
                                                <MutationOrbIcon palette={item.mutationPalette} className="w-6 h-6" />
                                            ) : (
                                                <Icon className="w-4 h-4" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold truncate">{item.title}</p>
                                            <p className="text-[11px] text-slate-400 truncate">{item.subtitle}</p>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-900/80 border border-white/10 text-sky-300 shrink-0">
                                        {item.type}
                                    </span>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
