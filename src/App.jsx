import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, Download, MoreHorizontal, Moon, Pencil, Search, Sun } from 'lucide-react';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { DataEditorModal } from './components/DataEditorModal';
import { MeshBackground, SlidingPill, useGlobalMotion, useScrollHeader } from './components/Motion';
import { ExportMdMenu } from './components/DataActions';
import { getDocument, loadSiteData, openDataEditor, useSiteDataVersion, useSiteStatus } from './data/siteStore';
import { customPageRoute, fillCounts, getSetting, pageForRoute, visiblePages } from './data/siteContent';
import { PageIcon } from './components/PageIcon';
import { CustomPage } from './pages/CustomPage';
import { SkeletonPage, LoadError } from './components/LoadingState';
import { INDEX_AREAS_DATA } from './data/gameDocsData';
import { INITIAL_DATA, STORAGE_KEY } from './fishEngine';
import { datasetToMarkdown, downloadMarkdown as saveMd, fishCatalogToMarkdown, fullSiteMarkdown, projectStatsMarkdown } from './utils/exportMarkdown';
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
    if (route.startsWith('/p/')) return 'pages';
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

function exportOptions() {
    return [
        {
            label: 'Wiki completa (tudo em 1 arquivo)',
            hint: 'Todas as tabelas + todos os peixes + documentação',
            filename: 'pesca-rng-wiki-completa',
            build: () => fullSiteMarkdown(currentFishCatalog()),
        },
        { label: 'Catálogo de Peixes', filename: 'pesca-rng-peixes', build: () => fishCatalogToMarkdown(currentFishCatalog()) },
        { label: 'Varas', filename: 'pesca-rng-varas', build: () => datasetToMarkdown('rods') },
        { label: 'Iscas', filename: 'pesca-rng-iscas', build: () => datasetToMarkdown('baits') },
        { label: 'Halteres', filename: 'pesca-rng-halteres', build: () => datasetToMarkdown('dumbbells') },
        {
            label: 'Mutações, Tamanhos e Raridades',
            filename: 'pesca-rng-mutacoes',
            build: () => [datasetToMarkdown('mutations'), datasetToMarkdown('sizeMutations'), datasetToMarkdown('rarities')].join('\n'),
        },
        {
            label: 'Profundidades (Áreas + Zonas)',
            filename: 'pesca-rng-profundidades',
            build: () => [datasetToMarkdown('indexAreas'), datasetToMarkdown('progressionZones')].join('\n'),
        },
        { label: 'Estatísticas do Projeto', filename: 'pesca-rng-estatisticas', build: projectStatsMarkdown },
        { label: 'Páginas e configurações', filename: 'pesca-rng-paginas', build: () => [datasetToMarkdown('pages'), datasetToMarkdown('settings')].join('\n') },
        { label: 'Documentação Técnica', filename: 'GAME_DOCUMENTATION', build: () => getDocument('GAME_DOCUMENTATION') },
    ];
}

const navBtnClass = active =>
    `px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
        active ? 'text-sky-200 border border-transparent' : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
    }`;

export default function App() {
    const dataVersion = useSiteDataVersion();
    const [route, setRoute] = useState(() => window.location.pathname || '/');
    const [searchOpen, setSearchOpen] = useState(false);
    const [megaOpen, setMegaOpen] = useState(false);
    const [moreOpen, setMoreOpen] = useState(false);
    const siteStatus = useSiteStatus();
    const [showStale, setShowStale] = useState(false);
    const [lightTheme, setLightTheme] = useState(() => localStorage.getItem('wiki_theme') === 'light');
    const [favorites, setFavorites] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('wiki_favorites') || '[]');
        } catch {
            return [];
        }
    });
    const megaRef = useRef(null);
    const moreRef = useRef(null);
    const headerRef = useRef(null);
    const navRef = useRef(null);
    const mobileNavRef = useRef(null);
    const pageKey = route === '/' || route.startsWith('/wiki/fish') ? 'fish' : route;
    const currentPage = pageForRoute(route);
    const isActive = page => currentPage?.key === page.key;
    const mainPages = visiblePages('main');
    const menuPages = visiblePages('menu');
    const mobilePages = [...mainPages, ...menuPages].filter(p => p.showInMobile !== false);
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
        setMoreOpen(false);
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
            if (moreRef.current && !moreRef.current.contains(e.target)) {
                setMoreOpen(false);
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

    // Título da aba e descrição próprios de cada página ("Mutações | Pesca RNG Wiki")
    useEffect(() => {
        const suffix = getSetting('titleSuffix', 'Pesca RNG Wiki');
        const pageTitle = currentPage ? fillCounts(currentPage.title || currentPage.label) : '';
        document.title = pageTitle ? `${pageTitle} | ${suffix}` : suffix;
        let meta = document.querySelector('meta[name="description"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.setAttribute('name', 'description');
            document.head.appendChild(meta);
        }
        meta.setAttribute('content', fillCounts(currentPage?.description || getSetting('defaultDescription', '')));
    }, [currentPage, dataVersion]);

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
        if (route.startsWith('/p/')) return <CustomPage page={currentPage} onNavigate={navigate} />;

        // Rota padrão '/' e '/wiki/fish' / '/wiki/fish/:slug' -> Página de Peixes!
        const fishSlug = route.startsWith('/wiki/fish/') ? route.replace('/wiki/fish/', '') : null;
        return <FishWikiPage initialFishSlug={fishSlug} onFishSlugClosed={closeFishSlug} />;
    };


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
                            alt=""
                            className="w-9 h-9 drop-shadow-[0_6px_14px_rgba(22,139,255,0.55)] group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300"
                        />
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-roblox text-base sm:text-lg font-bold text-white group-hover:text-sky-300 transition-colors">
                                    {getSetting('siteName', 'Pesca RNG')}
                                </span>
                                <span className="hidden sm:inline text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300">
                                    {getSetting('siteBadge', 'WIKI')}
                                </span>
                            </div>
                        </div>
                    </button>

                    {/* Centro: Navegação */}
                    <nav ref={navRef} className="nav-pill-track hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0">
                        <SlidingPill containerRef={navRef} deps={[route]} />
                        {mainPages.slice(0, 2).map(page => (
                            <button
                                key={page.key}
                                type="button"
                                onClick={() => navigate(customPageRoute(page))}
                                data-active={isActive(page)}
                                aria-current={isActive(page) ? 'page' : undefined}
                                className={navBtnClass(isActive(page))}
                            >
                                <PageIcon name={page.icon} className="w-3.5 h-3.5" />
                                <span>{page.label}</span>
                            </button>
                        ))}

                        {/* Menu Enciclopédia (abas do grupo "menu") */}
                        {menuPages.length > 0 && (
                            <div className="relative" ref={megaRef}>
                                <button
                                    type="button"
                                    onClick={() => setMegaOpen(p => !p)}
                                    aria-expanded={megaOpen}
                                    aria-haspopup="true"
                                    data-active={menuPages.some(isActive)}
                                    className={navBtnClass(menuPages.some(isActive)).replace('gap-1.5', 'gap-1')}
                                >
                                    <BookOpen className="w-3.5 h-3.5" />
                                    <span>{getSetting('menuLabel', 'Enciclopédia')}</span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
                                </button>

                                {megaOpen && (
                                    <div className="liquid-dropdown-menu absolute left-0 mt-2 w-[400px] rounded-2xl p-2 grid grid-cols-2 gap-1.5 z-50">
                                        {[...mainPages, ...menuPages].map(page => (
                                            <button
                                                key={page.key}
                                                type="button"
                                                onClick={() => navigate(customPageRoute(page))}
                                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-white/[0.07] text-left cursor-pointer"
                                            >
                                                <PageIcon name={page.icon} className="w-4 h-4 text-sky-400 shrink-0" />
                                                <span>{fillCounts(page.menuLabel || page.label)}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {mainPages.slice(2).map(page => (
                            <button
                                key={page.key}
                                type="button"
                                onClick={() => navigate(customPageRoute(page))}
                                data-active={isActive(page)}
                                aria-current={isActive(page) ? 'page' : undefined}
                                className={navBtnClass(isActive(page))}
                            >
                                <PageIcon name={page.icon} className="w-3.5 h-3.5" />
                                <span>{page.label}</span>
                            </button>
                        ))}
                    </nav>

                    {/* Direita: Busca Global + Tema + Baixar MD */}
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 cursor-pointer"
                            title="Pesquisa global (Ctrl + K)"
                            aria-label="Buscar"
                        >
                            <Search className="w-3.5 h-3.5 text-sky-400" />
                            <span className="hidden sm:inline lg:hidden xl:inline text-slate-300">Buscar</span>
                            <kbd className="hidden md:inline-block lg:hidden xl:inline-block px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 text-[10px] font-mono text-sky-300">
                                Ctrl+K
                            </kbd>
                        </button>

                        <div className="hidden xl:flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setLightTheme(p => !p)}
                                className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer inline-flex"
                                title="Alternar tema"
                                aria-label="Alternar tema claro/escuro"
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
                                <span>Editar</span>
                            </button>

                            <ExportMdMenu label=".MD" className="[&>button]:px-3 [&>button]:py-1.5" options={exportOptions()} />
                        </div>

                        {/* Abaixo de 1280 px: tema, Editar e .MD ficam juntos no menu "Mais" */}
                        <div className="relative xl:hidden" ref={moreRef}>
                            <button
                                type="button"
                                onClick={() => setMoreOpen(p => !p)}
                                aria-expanded={moreOpen}
                                aria-haspopup="true"
                                aria-label="Mais opções"
                                title="Tema, Editar e exportar .md"
                                className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer inline-flex"
                            >
                                <MoreHorizontal className="w-4 h-4 text-slate-200" />
                            </button>
                            {moreOpen && (
                                <div className="liquid-dropdown-menu absolute right-0 mt-2 w-[min(300px,calc(100vw-24px))] max-h-[70vh] overflow-y-auto rounded-2xl p-2 z-50 flex flex-col gap-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setLightTheme(p => !p)}
                                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/[0.07] text-left cursor-pointer"
                                    >
                                        {lightTheme ? <Moon className="w-4 h-4 text-sky-300" /> : <Sun className="w-4 h-4 text-amber-300" />}
                                        <span>{lightTheme ? 'Tema escuro' : 'Tema claro'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMoreOpen(false);
                                            openDataEditor(datasetForRoute(route));
                                        }}
                                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/[0.07] text-left cursor-pointer"
                                    >
                                        <Pencil className="w-4 h-4 text-amber-300" />
                                        <span>Editar dados do site</span>
                                    </button>
                                    <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Exportar .md</div>
                                    {exportOptions().map(opt => (
                                        <button
                                            key={opt.filename}
                                            type="button"
                                            onClick={() => {
                                                setMoreOpen(false);
                                                saveMd(opt.filename, opt.build());
                                            }}
                                            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs text-slate-300 hover:bg-white/[0.07] text-left cursor-pointer"
                                        >
                                            <Download className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                                            <span>{opt.label}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Barra de Navegação Mobile */}
            <div
                ref={mobileNavRef}
                className="mobile-nav lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2 bg-[#080F1C]/75 backdrop-blur-xl border-b border-white/[0.06]"
            >
                {mobilePages.map(page => (
                    <button
                        key={page.key}
                        type="button"
                        onClick={() => navigate(customPageRoute(page))}
                        data-active={isActive(page)}
                        aria-current={isActive(page) ? 'page' : undefined}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer ${
                            isActive(page)
                                ? 'bg-gradient-to-b from-sky-400 to-sky-500 text-slate-950 shadow-[0_4px_14px_-2px_rgba(56,189,248,0.6)]'
                                : 'bg-slate-900/70 text-slate-300 border border-white/[0.06]'
                        }`}
                    >
                        {page.label}
                    </button>
                ))}
            </div>

            <main key={`${pageKey}-${dataVersion}`} className="page-root page-enter">
                {!siteStatus.loaded && !showStale ? (
                    <SkeletonPage />
                ) : siteStatus.failed && !showStale ? (
                    <LoadError message={siteStatus.text} onRetry={() => loadSiteData(true)} onShowAnyway={() => setShowStale(true)} />
                ) : (
                    renderPage()
                )}
            </main>

            {/* Espaço no fim da página para o selo do Netlify não cobrir conteúdo */}
            <footer className="site-footer max-w-[1480px] mx-auto px-4 sm:px-6 pt-6 pb-28 text-center text-[11px] text-slate-500">
                {fillCounts(getSetting('footerText', ''))}
            </footer>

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
