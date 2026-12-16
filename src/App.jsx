import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Anchor,
    BookOpen,
    Calculator,
    ChevronDown,
    Compass,
    Dumbbell,
    Fish,
    Home,
    Layers,
    Moon,
    Pencil,
    Search,
    Sparkles,
    Sun,
    Terminal,
} from 'lucide-react';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { DataEditorModal } from './components/DataEditorModal';
import { MeshBackground, SlidingPill, useGlobalMotion, useScrollHeader } from './components/Motion';
import { ExportMdMenu } from './components/DataActions';
import { getDocument, loadSiteData, openDataEditor, useSiteDataVersion } from './data/siteStore';
import { INDEX_AREAS_DATA } from './data/gameDocsData';
import { INITIAL_DATA, STORAGE_KEY } from './fishEngine';
import { datasetToMarkdown, fishCatalogToMarkdown, fullSiteMarkdown, projectStatsMarkdown } from './utils/exportMarkdown';
import { BaitsPage } from './pages/BaitsPage';
import { CalculatorsPage } from './pages/CalculatorsPage';
import { DepthsPage } from './pages/DepthsPage';
import { DevelopersPage } from './pages/DevelopersPage';
import { DumbbellsPage } from './pages/DumbbellsPage';
import { FishWikiPage } from './pages/FishWikiPage';
import { HomePage } from './pages/HomePage';
import { MutationsPage } from './pages/MutationsPage';
import { RodsPage } from './pages/RodsPage';

// Qual conjunto de dados o botão "Editar dados" abre em cada rota
function datasetForRoute(route) {
    if (route.startsWith('/wiki/rods') || route === '/wiki/calculators') return 'rods';
    if (route.startsWith('/wiki/baits')) return 'baits';
    if (route === '/wiki/dumbbells') return 'dumbbells';
    if (route === '/wiki/depths') return 'indexAreas';
    if (route === '/wiki/mutations' || route === '/wiki/rarities') return 'mutations';
    if (route === '/developers') return 'documents';
    if (route === '/home') return 'projectStats';
    return 'indexAreas';
}

// Catálogo de peixes atual (o mesmo que a página de Peixes salva localmente após sincronizar com o Supabase)
function currentFishCatalog() {
    let catalog = INITIAL_DATA;
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (Array.isArray(saved) && saved.length) catalog = saved;
    } catch {
        /* usa o catálogo padrão */
    }
    return catalog.map(area => {
        const meta = INDEX_AREAS_DATA.find(a => a.order === area.id);
        return meta ? { ...area, nameEN: meta.name, namePT: meta.namePT || area.namePT, subtitle: meta.subtitle ?? area.subtitle } : area;
    });
}

export default function App() {
    const dataVersion = useSiteDataVersion();
    const [route, setRoute] = useState(() => window.location.pathname || '/');
    const [searchOpen, setSearchOpen] = useState(false);
    const [megaOpen, setMegaOpen] = useState(false);
    const [lightTheme, setLightTheme] = useState(() => localStorage.getItem('wiki_theme') === 'light');
    const [favorites, setFavorites] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('wiki_favorites') || '[]');
        } catch {
            return [];
        }
    });
    const megaRef = useRef(null);
    const headerRef = useRef(null);
    const navRef = useRef(null);
    const mobileNavRef = useRef(null);
    const pageKey = route === '/' || route.startsWith('/wiki/fish') ? 'fish' : route;
    useScrollHeader(headerRef);
    useGlobalMotion(`${pageKey}-${dataVersion}`);

    // Mantém o chip ativo visível na barra mobile
    useEffect(() => {
        const el = mobileNavRef.current?.querySelector('[data-active="true"]');
        el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }, [route]);

    const navigate = useCallback(path => {
        if (window.location.pathname !== path) {
            window.history.pushState({}, '', path);
        }
        setRoute(path);
        setMegaOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, []);

    const closeFishSlug = useCallback(() => {
        window.history.replaceState({}, '', '/wiki/fish');
        setRoute('/wiki/fish');
    }, []);

    useEffect(() => {
        const onPop = () => setRoute(window.location.pathname || '/');
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);

    useEffect(() => {
        const onKey = e => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        const onDown = e => {
            if (megaRef.current && !megaRef.current.contains(e.target)) {
                setMegaOpen(false);
            }
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);

    useEffect(() => {
        localStorage.setItem('wiki_theme', lightTheme ? 'light' : 'dark');
    }, [lightTheme]);

    const toggleFavorite = useCallback(id => {
        setFavorites(prev => {
            const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
            localStorage.setItem('wiki_favorites', JSON.stringify(next));
            return next;
        });
    }, []);

    useEffect(() => {
        loadSiteData();
    }, []);

    const downloadMarkdown = useCallback(() => {
        const blob = new Blob([getDocument('GAME_DOCUMENTATION')], { type: 'text/markdown;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'GAME_DOCUMENTATION.md';
        a.click();
        URL.revokeObjectURL(url);
    }, []);

    const renderPage = () => {
        if (route === '/home') {
            return <HomePage onNavigate={navigate} onOpenSearch={() => setSearchOpen(true)} />;
        }
        if (route.startsWith('/wiki/rods')) {
            const key = route.replace('/wiki/rods', '').replace(/^\//, '') || null;
            return (
                <RodsPage
                    selectedKey={key}
                    favorites={favorites}
                    onToggleFavorite={toggleFavorite}
                    onNavigate={navigate}
                />
            );
        }
        if (route.startsWith('/wiki/baits')) {
            const key = route.replace('/wiki/baits', '').replace(/^\//, '') || null;
            return <BaitsPage selectedKey={key} onNavigate={navigate} />;
        }
        if (route === '/wiki/dumbbells') return <DumbbellsPage />;
        if (route === '/wiki/depths') return <DepthsPage onNavigate={navigate} />;
        if (route === '/wiki/mutations' || route === '/wiki/rarities') return <MutationsPage />;
        if (route === '/wiki/calculators') return <CalculatorsPage />;
        if (route === '/developers') return <DevelopersPage doc={getDocument('GAME_DOCUMENTATION')} onDownloadMarkdown={downloadMarkdown} />;

        // Rota padrão '/' e '/wiki/fish' / '/wiki/fish/:slug' -> Página de Peixes!
        const fishSlug = route.startsWith('/wiki/fish/') ? route.replace('/wiki/fish/', '') : null;
        return <FishWikiPage initialFishSlug={fishSlug} onFishSlugClosed={closeFishSlug} />;
    };

    const isFishActive = route === '/' || route.startsWith('/wiki/fish');

    return (
        <div
            className={`app-shell min-h-screen transition-colors duration-300 ${
                lightTheme ? 'text-slate-100 brightness-110 contrast-95' : 'text-slate-200'
            }`}
        >
            <MeshBackground />

            {/* Global Header (~68px) */}
            <header
                ref={headerRef}
                className="app-header sticky top-0 z-50 h-[68px] bg-[#060D18]/70 backdrop-blur-2xl border-b border-white/[0.08] px-3 sm:px-6"
            >
                <span className="scroll-progress" aria-hidden="true" />
                <div className="max-w-[1480px] mx-auto h-full flex items-center justify-between gap-3">
                    {/* Esquerda: Logo + Nome */}
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
                    >
                        <img
                            src="/icon-192.png"
                            alt="Pesca RNG"
                            className="w-9 h-9 drop-shadow-[0_6px_14px_rgba(22,139,255,0.55)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300"
                        />
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-roblox text-base sm:text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                                    Pesca RNG
                                </span>
                                <span className="hidden sm:inline text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300">
                                    WIKI
                                </span>
                            </div>
                        </div>
                    </button>

                    {/* Centro: Navegação */}
                    <nav ref={navRef} className="nav-pill-track hidden lg:flex items-center gap-1">
                        <SlidingPill containerRef={navRef} deps={[route]} />
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            data-active={isFishActive}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                isFishActive ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                            }`}
                        >
                            <Fish className="w-3.5 h-3.5" />
                            <span>Peixes</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/home')}
                            data-active={route === '/home'}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                route === '/home' ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                            }`}
                        >
                            <Home className="w-3.5 h-3.5" />
                            <span>Início</span>
                        </button>

                        {/* Mega Menu Enciclopédia */}
                        <div className="relative" ref={megaRef}>
                            <button
                                type="button"
                                onClick={() => setMegaOpen(p => !p)}
                                className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 text-slate-300 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                            >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>Enciclopédia</span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {megaOpen && (
                                <div className="liquid-dropdown-menu absolute left-0 mt-2 w-[380px] rounded-2xl p-2 grid grid-cols-2 gap-1.5 z-50">
                                    {[
                                        { label: 'Peixes (176 / 5)', path: '/wiki/fish', icon: Fish },
                                        { label: 'Varas (21)', path: '/wiki/rods', icon: Anchor },
                                        { label: 'Iscas (26)', path: '/wiki/baits', icon: Compass },
                                        { label: 'Halteres (80)', path: '/wiki/dumbbells', icon: Dumbbell },
                                        { label: 'Mutações (15)', path: '/wiki/mutations', icon: Sparkles },
                                        { label: 'Profundidades (22)', path: '/wiki/depths', icon: Layers },
                                    ].map(item => {
                                        const Icon = item.icon;
                                        return (
                                            <button
                                                key={item.path}
                                                type="button"
                                                onClick={() => navigate(item.path)}
                                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-white/[0.07] text-left cursor-pointer"
                                            >
                                                <Icon className="w-4 h-4 text-sky-400 shrink-0" />
                                                <span>{item.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate('/wiki/depths')}
                            data-active={route === '/wiki/depths'}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                route === '/wiki/depths' ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                            }`}
                        >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Profundidades</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/wiki/calculators')}
                            data-active={route === '/wiki/calculators'}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                route === '/wiki/calculators' ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                            }`}
                        >
                            <Calculator className="w-3.5 h-3.5" />
                            <span>Calculadoras</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/developers')}
                            data-active={route === '/developers'}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                                route === '/developers' ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                            }`}
                        >
                            <Terminal className="w-3.5 h-3.5" />
                            <span>Docs Técnicos</span>
                        </button>
                    </nav>

                    {/* Direita: Busca Global + Tema + Baixar MD */}
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
                            title="Pesquisa global (Ctrl + K)"
                        >
                            <Search className="w-3.5 h-3.5 text-sky-400" />
                            <span className="hidden sm:inline text-slate-300">Buscar</span>
                            <kbd className="hidden md:inline-block px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 text-[10px] font-mono text-sky-300">
                                Ctrl+K
                            </kbd>
                        </button>

                        <button
                            type="button"
                            onClick={() => setLightTheme(p => !p)}
                            className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer hidden sm:inline-flex"
                            title="Alternar tema"
                        >
                            {lightTheme ? <Moon className="w-4 h-4 text-sky-300" /> : <Sun className="w-4 h-4 text-amber-300" />}
                        </button>

                        <button
                            type="button"
                            onClick={() => openDataEditor(datasetForRoute(route))}
                            className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                            title="Editar todas as informações do site (salva no Supabase)"
                        >
                            <Pencil className="w-3.5 h-3.5 text-amber-300" />
                            <span className="hidden sm:inline">Editar</span>
                        </button>

                        <ExportMdMenu
                            label=".MD"
                            labelClass="hidden sm:inline"
                            className="[&>button]:px-3 [&>button]:py-1.5"
                            options={[
                                {
                                    label: 'Wiki completa (tudo em 1 arquivo)',
                                    hint: 'Todas as tabelas + 176 peixes + documentação',
                                    filename: 'pesca-rng-wiki-completa',
                                    build: () => fullSiteMarkdown(currentFishCatalog()),
                                },
                                {
                                    label: 'Catálogo de Peixes',
                                    filename: 'pesca-rng-peixes',
                                    build: () => fishCatalogToMarkdown(currentFishCatalog()),
                                },
                                { label: 'Varas', filename: 'pesca-rng-varas', build: () => datasetToMarkdown('rods') },
                                { label: 'Iscas', filename: 'pesca-rng-iscas', build: () => datasetToMarkdown('baits') },
                                { label: 'Halteres', filename: 'pesca-rng-halteres', build: () => datasetToMarkdown('dumbbells') },
                                {
                                    label: 'Mutações, Tamanhos e Raridades',
                                    filename: 'pesca-rng-mutacoes',
                                    build: () =>
                                        [datasetToMarkdown('mutations'), datasetToMarkdown('sizeMutations'), datasetToMarkdown('rarities')].join('\n'),
                                },
                                {
                                    label: 'Profundidades (Áreas + Zonas)',
                                    filename: 'pesca-rng-profundidades',
                                    build: () => [datasetToMarkdown('indexAreas'), datasetToMarkdown('progressionZones')].join('\n'),
                                },
                                { label: 'Estatísticas do Projeto', filename: 'pesca-rng-estatisticas', build: projectStatsMarkdown },
                                {
                                    label: 'Documentação Técnica',
                                    filename: 'GAME_DOCUMENTATION',
                                    build: () => getDocument('GAME_DOCUMENTATION'),
                                },
                            ]}
                        />
                    </div>
                </div>
            </header>

            {/* Barra de Navegação Mobile */}
            <div
                ref={mobileNavRef}
                className="mobile-nav lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2 bg-[#080F1C]/75 backdrop-blur-xl border-b border-white/[0.06]"
            >
                {[
                    { label: 'Peixes', path: '/' },
                    { label: 'Início', path: '/home' },
                    { label: 'Varas', path: '/wiki/rods' },
                    { label: 'Iscas', path: '/wiki/baits' },
                    { label: 'Halteres', path: '/wiki/dumbbells' },
                    { label: 'Profundidades', path: '/wiki/depths' },
                    { label: 'Mutações', path: '/wiki/mutations' },
                    { label: 'Calculadoras', path: '/wiki/calculators' },
                    { label: 'Docs', path: '/developers' },
                ].map(item => (
                    <button
                        key={item.path}
                        type="button"
                        onClick={() => navigate(item.path)}
                        data-active={item.path === '/' ? isFishActive : route.startsWith(item.path)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            (item.path === '/' ? isFishActive : route.startsWith(item.path))
                                ? 'bg-gradient-to-b from-sky-400 to-sky-500 text-slate-950 shadow-[0_4px_14px_-2px_rgba(56,189,248,0.6)]'
                                : 'bg-slate-900/70 text-slate-300 border border-white/[0.06]'
                        }`}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div key={`${pageKey}-${dataVersion}`} className="page-root page-enter">
                {renderPage()}
            </div>

            <DataEditorModal />

            <GlobalSearchModal
                key={`search-${dataVersion}`}
                isOpen={searchOpen}
                onClose={() => setSearchOpen(false)}
                onNavigate={navigate}
            />
        </div>
    );
}
