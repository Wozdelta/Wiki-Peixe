import { useEffect, useState } from 'react';
import { ArrowRight, Anchor, BookOpen, Calculator, Compass, Dumbbell, Fish, Layers, Search, Sparkles, Terminal } from 'lucide-react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BAITS_DATA, INDEX_AREAS_DATA, PROJECT_STATS, RARITIES_DATA, RODS_DATA } from '../data/gameDocsData';
import { api, FishCanvas, INITIAL_DATA } from '../fishEngine';
import { RobloxAssetImg } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { Odometer } from '../components/Motion';
import { datasetToMarkdown, fishCatalogSummaryMarkdown, projectStatsMarkdown } from '../utils/exportMarkdown';
import { FastImg } from '../components/FastImg';

import { fmtNum, siteCounts } from '../data/wikiMath';
import { fillCounts, getSetting } from '../data/siteContent';

const num = v => Number(v) || 0;

function FeaturedFishThumb({ fish, customUrl }) {
    // Guarda qual URL falhou (e não um booleano), para tentar de novo quando a foto do Supabase chegar
    const [failedUrl, setFailedUrl] = useState('');
    const isUsable = u => typeof u === 'string' && /^(https?:|data:|blob:|\/)/.test(u.trim());
    const candidate = [customUrl, fish.customImg].find(isUsable) || '';
    if (candidate && candidate !== failedUrl) {
        return (
            <FastImg
                src={candidate}
                width={96}
                eager
                alt={fish.nameEN}
                className="max-w-full max-h-full object-contain drop-shadow-lg rounded-xl"
                onError={() => setFailedUrl(candidate)}
            />
        );
    }
    return <FishCanvas fish={fish} width={140} height={140} className="w-full h-full object-contain" />;
}

export function HomePage({ onNavigate, onOpenSearch }) {
    const heroTitle = (() => {
        const t = fillCounts(getSetting('homeTitle', 'Explore as profundezas do oceano.'));
        const m = /^(.*?)(\S+?)([.!?]*)$/.exec(t.trim());
        return m ? { head: m[1], last: m[2], tail: m[3] } : { head: t, last: '', tail: '' };
    })();
    const featuredFish = INITIAL_DATA[0]?.fish?.slice(0, 3) || [];
    const [cloudImages, setCloudImages] = useState({});

    useEffect(() => {
        api.fetchState().then(res => {
            if (res?.ok && res.images) setCloudImages(res.images);
        }).catch(() => {});
    }, []);

    const c = siteCounts();
    const S = PROJECT_STATS;
    const gameScripts = num(S.scripts) + num(S.localScripts) + num(S.moduleScripts);
    const storedScripts = num(S.serverStorageScripts) + num(S.serverStorageLocalScripts) + num(S.serverStorageModuleScripts);
    const SCRIPT_DIST = [
        { name: 'ModuleScripts', count: num(S.moduleScripts), color: '#38bdf8' },
        { name: 'LocalScripts', count: num(S.localScripts), color: '#818cf8' },
        { name: 'Scripts', count: num(S.scripts), color: '#34d399' },
    ];
    const EQUIP_DIST = [
        { name: 'Peixes no jogo', count: c.liveFish, color: '#34d399' },
        { name: 'Mutações', count: c.mutations, color: '#ec4899' },
        { name: 'Varas', count: c.rods, color: '#a855f7' },
        { name: 'Iscas', count: c.baits, color: '#38bdf8' },
        { name: 'Halteres', count: c.dumbbells, color: '#f59e0b' },
        { name: 'Áreas', count: c.areas, color: '#10b981' },
    ];

    const bentoCards = [
        {
            title: 'Catálogo de Peixes',
            desc: `${c.liveFish} espécies no jogo hoje, de ${c.plannedFish} planejadas em ${c.areas} áreas (${c.prepFish} em preparação).`,
            count: `${c.liveFish} no jogo / ${c.plannedFish}`,
            path: '/wiki/fish',
            icon: Fish,
            span: 'md:col-span-2',
            accent: 'from-sky-500/20 via-cyan-500/10 to-transparent',
        },
        {
            title: 'Mutações & Tamanhos',
            desc: `${c.mutations} mutações, ${c.sizes} tamanhos e ${c.rarities} raridades, com a chance real de cada uma por vara.`,
            count: `${c.mutations} Mutações`,
            path: '/wiki/mutations',
            icon: Sparkles,
            span: '',
            accent: 'from-fuchsia-500/20 via-rose-500/10 to-transparent',
        },
        {
            title: 'Varas de Pesca',
            desc: `${c.rods} varas com preço, chance mostrada e chance real de mutação.`,
            count: `${c.rods} Varas`,
            path: '/wiki/rods',
            icon: Anchor,
            span: '',
            accent: 'from-indigo-500/20 via-purple-500/10 to-transparent',
        },
        {
            title: 'Iscas & Pesos',
            desc: `${c.baits} iscas: peso, preço e até onde cada uma desce.`,
            count: `${c.baits} Iscas`,
            path: '/wiki/baits',
            icon: Compass,
            span: '',
            accent: 'from-emerald-500/20 via-teal-500/10 to-transparent',
        },
        {
            title: 'Calculadoras & Comparador',
            desc: 'Simule alcance, sorte, profundidade e compare varas lado a lado.',
            count: 'Fórmulas do jogo',
            path: '/wiki/calculators',
            icon: Calculator,
            span: '',
            accent: 'from-cyan-500/20 via-sky-500/10 to-transparent',
        },
        {
            title: 'Profundidades do Oceano',
            desc: `${c.areas} áreas do Index e ${c.zones} zonas de pesca (${c.activeZones} ativas e ${c.inactiveZones} desativadas).`,
            count: `${c.areas} Áreas`,
            path: '/wiki/depths',
            icon: Layers,
            span: '',
            accent: 'from-blue-600/25 via-indigo-600/10 to-transparent',
        },
        {
            title: `Treinamento & ${c.dumbbells} Halteres`,
            desc: 'XP por nível, preço exato de cada halter e força ganha.',
            count: `${c.dumbbells} Halteres`,
            path: '/wiki/dumbbells',
            icon: Dumbbell,
            span: '',
            accent: 'from-amber-500/20 via-orange-500/10 to-transparent',
        },
        {
            title: 'Documentação Técnica',
            desc: 'GAME_DOCUMENTATION.md completo com arquitetura, scripts, Remotes e DataStore.',
            count: `${fmtNum(gameScripts)} scripts no jogo`,
            path: '/developers',
            icon: Terminal,
            span: 'md:col-span-2',
            accent: 'from-slate-500/20 via-sky-500/10 to-transparent',
        },
    ];

    return (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-10">
            {/* Hero Cinematográfico (textos editáveis em Editar > Configurações do site) */}
            <section className="liquid-surface rounded-3xl p-6 sm:p-10 relative overflow-hidden">
                <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-500/15 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-500/15 blur-3xl" />

                <div className="relative grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-8 items-center">
                    <div className="space-y-5">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[11px] font-bold tracking-wider">
                            <BookOpen className="w-3.5 h-3.5" />
                            {getSetting('homeBadge', 'OFFICIAL GAME WIKI & TECHNICAL DOCS')}
                        </span>

                        <h1 className="font-roblox text-3xl sm:text-5xl font-bold text-white leading-[1.1] tracking-tight">
                            {heroTitle.head}
                            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
                                {heroTitle.last}
                            </span>
                            {heroTitle.tail}
                        </h1>

                        <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                            {fillCounts(getSetting('homeText', ''))}{' '}
                            <span className="text-slate-500 text-xs">
                                (Place ID <code className="text-sky-300 font-mono text-xs">{PROJECT_STATS.placeId}</code>)
                            </span>
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => onNavigate('/wiki/fish')}
                                className="liquid-btn liquid-btn-primary px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                            >
                                <span>Explorar Peixes</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onNavigate('/developers')}
                                className="liquid-btn liquid-btn-ghost px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                            >
                                <Terminal className="w-4 h-4 text-sky-400" />
                                <span>Docs Técnicos</span>
                            </button>
                            <EditDataButton dataset="projectStats" label="Editar estatísticas" className="!px-4 !py-2.5" />
                            <ExportMdMenu
                                align="left"
                                className="[&>button]:!px-4 [&>button]:!py-2.5"
                                options={[
                                    { label: 'Estatísticas do projeto', filename: 'pesca-rng-estatisticas', build: projectStatsMarkdown },
                                    {
                                        label: 'Resumo do catálogo de peixes',
                                        hint: 'Peixes por área, raridade e tema',
                                        filename: 'pesca-rng-resumo-peixes',
                                        build: () => fishCatalogSummaryMarkdown(INITIAL_DATA),
                                    },
                                    {
                                        label: 'Painel completo (estatísticas + varas + iscas)',
                                        filename: 'pesca-rng-painel',
                                        build: () =>
                                            [projectStatsMarkdown(), datasetToMarkdown('rods'), datasetToMarkdown('baits'), datasetToMarkdown('rarities')].join('\n'),
                                    },
                                ]}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={onOpenSearch}
                            className="liquid-input w-full max-w-lg rounded-2xl px-4 py-3 flex items-center justify-between text-left cursor-pointer group"
                        >
                            <span className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-400 group-hover:text-slate-200 transition-colors">
                                <Search className="w-4 h-4 text-sky-400" />
                                Pesquise peixes, varas, iscas, mutações ou scripts...
                            </span>
                            <kbd className="px-2 py-0.5 rounded-md bg-slate-900/90 border border-white/10 text-[11px] font-mono text-sky-300">
                                Ctrl + K
                            </kbd>
                        </button>
                    </div>

                    {/* Preview 3D / Fotos reais do Supabase */}
                    <div className="grid grid-cols-3 gap-3">
                        {featuredFish.map(fish => {
                            const cloudUrl = cloudImages[`1:${fish.slot}`]?.url;
                            return (
                                <button
                                    key={fish.slot}
                                    type="button"
                                    onClick={() => onNavigate(`/wiki/fish/${fish.nameEN.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)}
                                    className="liquid-glass-panel rounded-2xl p-3 flex flex-col items-center gap-2 hover:-translate-y-1 transition-transform duration-300 cursor-pointer"
                                >
                                    <div className="w-24 h-24 flex items-center justify-center">
                                        <FeaturedFishThumb fish={fish} customUrl={cloudUrl} />
                                    </div>
                                    <span className="text-[11px] font-bold text-white truncate w-full text-center">
                                        {fish.nameEN}
                                    </span>
                                    <span className="text-[10px] font-mono text-sky-300">{fish.rarity}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Faixa de Estatísticas Reais */}
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                    { label: 'Espécies no jogo', value: c.liveFish, path: '/wiki/fish', icon: Fish },
                    { label: 'Mutações', value: c.mutations, path: '/wiki/mutations', icon: Sparkles },
                    { label: 'Varas', value: c.rods, path: '/wiki/rods', icon: Anchor },
                    { label: 'Iscas', value: c.baits, path: '/wiki/baits', icon: Compass },
                    { label: 'Zonas de pesca ativas', value: c.activeZones, path: '/wiki/depths', icon: Layers },
                    { label: 'Halteres', value: c.dumbbells, path: '/wiki/dumbbells', icon: Dumbbell },
                ].map(stat => {
                    const Icon = stat.icon;
                    return (
                        <button
                            key={stat.label}
                            type="button"
                            onClick={() => onNavigate(stat.path)}
                            className="liquid-surface rounded-2xl p-4 text-left hover:border-sky-400/40 hover:-translate-y-1 transition-all cursor-pointer"
                        >
                            <Icon className="w-4 h-4 text-sky-400 mb-2" />
                            <div className="font-roblox text-2xl font-bold text-white">
                                <Odometer value={stat.value} />
                            </div>
                            <div className="text-xs text-slate-400">{stat.label}</div>
                        </button>
                    );
                })}
            </section>

            {/* Bento Grid */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="font-roblox text-xl sm:text-2xl font-bold text-white">Explore a Wiki</h2>
                    <span className="text-xs text-slate-400">{RARITIES_DATA.length} raridades catalogadas</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {bentoCards.map(card => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.title}
                                type="button"
                                onClick={() => onNavigate(card.path)}
                                className={`group liquid-surface rounded-3xl p-5 text-left relative overflow-hidden hover:border-sky-400/45 hover:-translate-y-1 transition-all cursor-pointer ${card.span}`}
                            >
                                <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accent}`} />
                                <div className="relative flex flex-col justify-between h-full gap-4">
                                    <div className="flex items-center justify-between">
                                        <div className="w-10 h-10 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-center text-sky-400">
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-slate-950/70 border border-white/10 text-sky-300">
                                            {card.count}
                                        </span>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                                            {card.title}
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{card.desc}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                                        <span>Abrir seção</span>
                                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </div>
                            </button>
                        );
                    })}
                </div>
            </section>
            {/* Gráficos Reais do Projeto */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="liquid-surface rounded-3xl p-5 space-y-4">
                    <div>
                        <h2 className="text-base font-bold text-white">Scripts no Roblox Studio</h2>
                        <p className="text-xs text-slate-400">
                            No jogo: {fmtNum(S.scripts)} Scripts, {fmtNum(S.localScripts)} LocalScripts e {fmtNum(S.moduleScripts)} ModuleScripts ({fmtNum(gameScripts)}).
                        </p>
                        <p className="text-xs text-slate-500">
                            Guardados em ServerStorage: {fmtNum(S.serverStorageScripts)} Scripts, {fmtNum(S.serverStorageLocalScripts)} LocalScripts e{' '}
                            {fmtNum(S.serverStorageModuleScripts)} ModuleScripts ({fmtNum(storedScripts)}).
                            {S.scriptsCountedAt ? ` Contagem em ${S.scriptsCountedAt}, no modo Edit (sem Play).` : ''}
                        </p>
                    </div>
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={SCRIPT_DIST} dataKey="count" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={82} paddingAngle={4}>
                                    {SCRIPT_DIST.map(entry => (
                                        <Cell key={entry.name} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ background: '#0b1326', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 12, fontSize: 12 }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="liquid-surface rounded-3xl p-5 space-y-4">
                    <div>
                        <h2 className="text-base font-bold text-white">Quantidade de Conteúdo por Sistema</h2>
                        <p className="text-xs text-slate-400">
                            Contagens calculadas a partir dos dados da Wiki
                        </p>
                    </div>
                    <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={EQUIP_DIST}>
                                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                                <YAxis stroke="#94a3b8" fontSize={11} />
                                <Tooltip
                                    contentStyle={{ background: '#0b1326', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 12, fontSize: 12 }}
                                />
                                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                                    {EQUIP_DIST.map(entry => (
                                        <Cell key={entry.name} fill={entry.color} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </section>

        </div>
    );
}
