import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    api,
    AREA_THEMES,
    AreaBiomeCanvas,
    FishCanvas,
    INITIAL_DATA,
    RARITIES,
    RARITY_EN,
    RARITY_TEXT_COLORS,
    renderProceduralFish,
    STORAGE_KEY,
    THEMES,
} from '../fishEngine';
import {
    AddFishModal,
    BucketSyncModal,
    ConfirmResetModal,
    PhotoModal,
    SqlModal,
    ToastContainer,
} from '../Modals';
import { LiquidSelect } from '../LiquidSelect';
import { INDEX_AREAS_DATA } from '../data/gameDocsData';
import { openDataEditor } from '../data/siteStore';
import { RobloxAssetImg } from '../components/RobloxAssetImg';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { FastImg } from '../components/FastImg';
import { FishSheet, fishSlug } from '../components/FishSheet';
import { LoadError, SkeletonPage } from '../components/LoadingState';
import { FISH_STATUS, areaInfo, fishStatusOf, fmtNum, fmtPct, statusCounts } from '../data/wikiMath';
import {
    downloadMarkdown,
    fishAreaToMarkdown,
    fishCatalogSummaryMarkdown,
    fishCatalogToMarkdown,
    fishToMarkdown,
    slugify,
} from '../utils/exportMarkdown';

// Nome/subtítulo das áreas vêm da tabela wiki_index_areas (editável no "Editar dados")
function withAreaMeta(area) {
    const meta = INDEX_AREAS_DATA.find(a => a.order === area.id);
    if (!meta) return area;
    return {
        ...area,
        nameEN: meta.name || area.nameEN,
        namePT: meta.namePT || area.namePT,
        subtitle: meta.subtitle ?? area.subtitle,
    };
}

/** Carrega uma imagem (URL ou data:) e devolve um WebP de no máximo 512 px. */
function shrinkImageUrl(url, maxDim = 512) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        if (!url.startsWith('data:')) img.crossOrigin = 'anonymous';
        img.onload = () => {
            const k = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * k));
            c.height = Math.max(1, Math.round(img.height * k));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            try {
                c.toBlob(b => (b ? resolve(b) : reject(new Error('falha ao converter'))), 'image/webp', 0.85);
            } catch (err) {
                reject(err);
            }
        };
        img.onerror = () => reject(new Error('não carregou'));
        img.src = url;
    });
}

function cloneInitialCatalog() {
    return JSON.parse(JSON.stringify(INITIAL_DATA));
}

function loadInitialLocalCatalog() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (e) {
        console.warn('Falha ao ler localStorage:', e);
    }
    return cloneInitialCatalog();
}

function EditableText({ value, field, areaId, slot, className, multiline = false, onSave }) {
    return (
        <div
            contentEditable
            suppressContentEditableWarning
            className={`editable-cell ${className}`}
            onBlur={e => {
                const next = e.currentTarget.textContent.trim();
                if (next && next !== value) {
                    onSave(areaId, slot, field, next);
                } else {
                    e.currentTarget.textContent = value;
                }
            }}
            onKeyDown={e => {
                if (!multiline && e.key === 'Enter') {
                    e.preventDefault();
                    e.currentTarget.blur();
                }
            }}
        >
            {value}
        </div>
    );
}

function TrophyIcon({ active }) {
    return (
        <svg
            className={`w-5 h-5 shrink-0 drop-shadow ${active ? 'text-amber-400' : 'text-slate-500'}`}
            viewBox="0 0 24 24"
            fill="currentColor"
        >
            <path d="M5 3a1 1 0 00-1 1v2a4 4 0 003 3.874A5.002 5.002 0 0011 14.9V17H8a1 1 0 00-1 1v2h10v-2a1 1 0 00-1-1h-3v-2.1a5.002 5.002 0 004-5.026A4 4 0 0020 6V4a1 1 0 00-1-1H5zm1 3V5h1v2.9A2 2 0 016 6zm12 0a2 2 0 01-1 1.732V5h1v1z" />
        </svg>
    );
}

function WikiFishCard({
    areaId,
    fish,
    isSelected,
    large,
    onSelect,
    onOpenModal,
    onOpenSheet,
    onDropFile,
    onHoverChange,
}) {
    const [dragOver, setDragOver] = useState(false);
    const status = FISH_STATUS[fishStatusOf(areaId, fish.nameEN)];
    const longName = String(fish.nameEN || '').length > 13;
    const [imgError, setImgError] = useState(false);
    const hasCustom = Boolean(fish.customImg && fish.customImg.trim()) && !imgError;

    useEffect(() => {
        setImgError(false);
    }, [fish.customImg]);

    const rarityLabel = RARITY_EN[fish.rarity] || fish.rarity;
    const rarityColor = RARITY_TEXT_COLORS[fish.rarity] || '#1e293b';
    const isCommon = fish.rarity === 'Comum';

    return (
        <article
            onClick={() => {
                onSelect(areaId, fish.slot);
                onOpenSheet?.(areaId, fish.slot);
            }}
            onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(areaId, fish.slot);
                    onOpenSheet?.(areaId, fish.slot);
                }
            }}
            tabIndex={0}
            role="button"
            aria-label={`${fish.nameEN} — ${status.label}. Abrir ficha`}
            onDoubleClick={e => {
                e.stopPropagation();
                onSelect(areaId, fish.slot);
                onOpenModal(areaId, fish.slot);
            }}
            onMouseEnter={() => onHoverChange({ areaId: String(areaId), slot: fish.slot })}
            onMouseLeave={() => onHoverChange(null, { areaId: String(areaId), slot: fish.slot })}
            onDragOver={e => {
                e.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (file && file.type.startsWith('image/')) {
                    onSelect(areaId, fish.slot);
                    onDropFile(file, areaId, fish.slot);
                }
            }}
            title={`${fish.nameEN} (${fish.namePT}) • ${status.label} • Clique para abrir a ficha • Duplo clique para editar`}
            className={`group roblox-fish-card rounded-xl px-2.5 py-2.5 flex flex-col items-center justify-between relative cursor-pointer select-none ${
                large ? 'min-h-[176px]' : 'min-h-[152px]'
            } ${isSelected ? 'roblox-fish-card-selected' : ''} ${dragOver ? 'drop-active' : ''}`}
        >
            {isSelected && (
                <span className="absolute -top-2 left-2 px-1.5 py-0.5 rounded bg-sky-500 border border-black text-[9px] font-bold text-white shadow z-10 animate-pulse">
                    Ctrl+V
                </span>
            )}

            <button
                type="button"
                onClick={e => {
                    e.stopPropagation();
                    onSelect(areaId, fish.slot);
                    onOpenModal(areaId, fish.slot);
                }}
                className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900/90 hover:bg-sky-600 text-white text-[9px] font-bold border border-black/60 transition cursor-pointer z-10"
            >
                Editar
            </button>

            {/* Nome em inglês no topo igual ao print */}
            <div className="w-full text-center px-1">
                <h3
                    className={`font-roblox font-bold text-white roblox-text-stroke-sm uppercase leading-[1.1] break-words [overflow-wrap:anywhere] ${
                        longName ? 'text-[10.5px] sm:text-[11px] tracking-normal' : 'text-[12px] sm:text-[13px] tracking-wide'
                    }`}
                >
                    {fish.nameEN}
                </h3>
                <span
                    className="inline-block mt-1 px-1.5 py-[1px] rounded-full text-[8.5px] font-bold border border-black/40 leading-tight"
                    style={{ backgroundColor: status.color, color: '#0b1326' }}
                >
                    {status.label}
                </span>
            </div>

            {/* Peixe centralizado */}
            <div className={`${large ? 'w-24 h-24' : 'w-20 h-20'} flex items-center justify-center my-1 transition-all`}>
                {hasCustom ? (
                    <FastImg
                        src={fish.customImg}
                        width={large ? 96 : 80}
                        alt={fish.nameEN}
                        className="max-w-full max-h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)]"
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <FishCanvas
                        fish={fish}
                        width={160}
                        height={160}
                        className="w-full h-full object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.28)] pointer-events-none"
                    />
                )}
            </div>

            {/* Raridade embaixo igual ao print */}
            <div className="w-full text-center flex items-center justify-center gap-1">
                <span
                    className={`font-roblox text-[11px] font-bold leading-none ${
                        isCommon ? 'text-white roblox-text-stroke-sm' : ''
                    }`}
                    style={isCommon ? undefined : { color: rarityColor }}
                >
                    {rarityLabel}
                </span>
                {hasCustom && (
                    <span
                        className="inline-block w-2 h-2 rounded-full bg-emerald-500 border border-black/70"
                        title="Imagem salva no Bucket Supabase"
                    />
                )}
            </div>
        </article>
    );
}

function TablePreviewBox({
    areaId,
    fish,
    isSelected,
    onSelect,
    onOpenModal,
    onDropFile,
    onHoverChange,
}) {
    const [dragOver, setDragOver] = useState(false);
    const [imgError, setImgError] = useState(false);
    const hasCustom = Boolean(fish.customImg && fish.customImg.trim()) && !imgError;

    useEffect(() => {
        setImgError(false);
    }, [fish.customImg]);

    return (
        <div
            className={`group relative w-16 h-16 rounded-xl stud-backdrop border border-studio-border hover:border-sky-400 flex items-center justify-center overflow-hidden cursor-pointer shadow-inner transition shrink-0 ${
                isSelected ? 'fish-slot-selected' : ''
            } ${dragOver ? 'drop-active' : ''}`}
            title="Clique para selecionar (Ctrl+V) • Duplo clique para 3D/Foto"
            onClick={e => {
                e.stopPropagation();
                onSelect(areaId, fish.slot);
            }}
            onDoubleClick={e => {
                e.stopPropagation();
                onSelect(areaId, fish.slot);
                onOpenModal(areaId, fish.slot);
            }}
            onMouseEnter={() => onHoverChange({ areaId: String(areaId), slot: fish.slot })}
            onMouseLeave={() => onHoverChange(null, { areaId: String(areaId), slot: fish.slot })}
            onDragOver={e => {
                e.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (file && file.type.startsWith('image/')) {
                    onSelect(areaId, fish.slot);
                    onDropFile(file, areaId, fish.slot);
                }
            }}
        >
            {hasCustom ? (
                <FastImg
                    src={fish.customImg}
                    width={64}
                    alt={fish.nameEN}
                    className="fish-icon-img"
                    onError={() => setImgError(true)}
                />
            ) : (
                <FishCanvas
                    fish={fish}
                    width={140}
                    height={140}
                    className="w-full h-full object-contain pointer-events-none"
                />
            )}
            <div className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none">
                <span className="text-[10px] font-bold text-white bg-sky-600/90 px-1.5 py-0.5 rounded shadow">
                    Ctrl+V
                </span>
            </div>
        </div>
    );
}

export function FishWikiPage({ initialFishSlug, onFishSlugClosed }) {
    const [catalogData, setCatalogData] = useState(loadInitialLocalCatalog);
    // Até o banco responder, mostra cartões cinza (nada de nome/contagem antiga do cache local)
    const [catalogReady, setCatalogReady] = useState(false);
    const [catalogFailed, setCatalogFailed] = useState(false);
    const [catalogShowStale, setCatalogShowStale] = useState(false);
    const [catalogReloadKey, setCatalogReloadKey] = useState(0);
    const [search, setSearch] = useState('');
    const [areaFilter, setAreaFilter] = useState('all');
    const [rarityFilter, setRarityFilter] = useState('all');
    const [themeFilter, setThemeFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sheetTarget, setSheetTarget] = useState(null);
    const [viewMode, setViewMode] = useState('wiki'); // 'wiki' ou 'table'
    const [sidebarOpen, setSidebarOpen] = useState(false); // mobile drawer
    const [sidebarVisible, setSidebarVisible] = useState(true); // desktop toggle
    const [adminMenuOpen, setAdminMenuOpen] = useState(false);

    const [selectedTarget, setSelectedTarget] = useState(null);
    const [modalTarget, setModalTarget] = useState(null);
    const [addFishAreaId, setAddFishAreaId] = useState(null);
    const hoveredTargetRef = useRef(null);
    const adminMenuRef = useRef(null);

    const [backendOnline, setBackendOnline] = useState(false);
    const [saveStatus, setSaveStatus] = useState({ text: 'Conectando...', state: 'saving' });
    const [renamingEnglish, setRenamingEnglish] = useState(false);

    const [sqlModalOpen, setSqlModalOpen] = useState(false);
    const [resetModalOpen, setResetModalOpen] = useState(false);
    const [bucketModalOpen, setBucketModalOpen] = useState(false);
    const [bucketSyncRunning, setBucketSyncRunning] = useState(false);
    const [bucketProgress, setBucketProgress] = useState({ visible: false, label: '', done: 0, total: 0 });
    const [toasts, setToasts] = useState([]);

    // Abre o peixe vindo da URL só uma vez por slug (antes reabria a cada atualização do catálogo)
    const handledSlugRef = useRef(null);
    useEffect(() => {
        if (!initialFishSlug) {
            handledSlugRef.current = null;
            return;
        }
        if (handledSlugRef.current === initialFishSlug) return;
        const targetSlug = initialFishSlug.toLowerCase();
        for (const area of catalogData) {
            for (const f of area.fish) {
                const slug = f.nameEN.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                if (slug === targetSlug) {
                    setSelectedTarget({ areaId: String(area.id), slot: f.slot });
                    setSheetTarget({ areaId: String(area.id), slot: f.slot });
                    handledSlugRef.current = initialFishSlug;
                    return;
                }
            }
        }
    }, [initialFishSlug, catalogData]);

    // (o fechamento da ficha aberta pela URL é tratado em closeSheet)

    const showToast = useCallback((message, type = 'info') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts(prev => [...prev, { id, message, type, fading: false }]);
        setTimeout(() => {
            setToasts(prev => prev.map(t => (t.id === id ? { ...t, fading: true } : t)));
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, 300);
        }, 3200);
    }, []);

    // Fecha menu "Gerenciar" ao clicar fora
    useEffect(() => {
        const handleOutside = e => {
            if (adminMenuRef.current && !adminMenuRef.current.contains(e.target)) {
                setAdminMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const getFishInfo = useCallback(
        (areaId, slot, source = catalogData) => {
            const area = source.find(a => a.id === Number(areaId));
            if (!area) return null;
            const fish = area.fish.find(f => f.slot === slot);
            return fish ? { area, fish } : null;
        },
        [catalogData]
    );

    const updateFishInState = useCallback((areaId, slot, updater) => {
        setCatalogData(prev =>
            prev.map(area => {
                if (area.id !== Number(areaId)) return area;
                return {
                    ...area,
                    fish: area.fish.map(fish => (fish.slot === slot ? updater(fish) : fish)),
                };
            })
        );
    }, []);

    const persistLocalFallback = useCallback(nextCatalog => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCatalog));
        } catch (e) {
            console.warn('localStorage cheio:', e);
        }
    }, []);

    useEffect(() => {
        let cancelled = false;
        async function init() {
            try {
                const state = await api.fetchState();
                if (cancelled) return;

                if (state.apiMissing || state.status === 404) {
                    setBackendOnline(false);
                    setSaveStatus({ text: 'Backend offline', state: 'warn' });
                    return;
                }

                if (!state.httpOk || !state.ok) {
                    setBackendOnline(false);
                    if (state.schemaReady === false) {
                        setSaveStatus({ text: 'Rode o SQL no Supabase', state: 'warn' });
                        showToast('Rode o SQL no SQL Editor do Supabase! Abra Gerenciar > SQL.', 'warning');
                    } else if (state.configured === false) {
                        setSaveStatus({ text: 'Configure o .env', state: 'warn' });
                    } else {
                        setSaveStatus({
                            text: state.error ? `Erro: ${state.error}` : 'Supabase offline',
                            state: 'warn',
                        });
                    }
                    return;
                }

                setBackendOnline(true);
                let serverImages = state.images || {};
                const serverOverrides = state.overrides || {};

                const hasLegacySlotNames = Object.values(serverImages).some(
                    img => img?.storagePath && /\/slot-\d+\./i.test(img.storagePath)
                );
                if (hasLegacySlotNames) {
                    try {
                        const ren = await api.renameBucketToEnglish();
                        if (ren.renamed > 0) {
                            const refreshed = await api.fetchState(true);
                            if (refreshed.ok && refreshed.images) serverImages = refreshed.images;
                            showToast(`${ren.renamed} imagem(ns) renomeadas para inglês no bucket!`, 'success');
                        }
                    } catch (err) {
                        console.warn('Falha ao auto-renomear bucket:', err);
                    }
                }

                const nextCatalog = cloneInitialCatalog();

                // Se a tabela public.fishes retornou dados do Supabase, usa ela como fonte principal (suporta peixes extras > 8)
                if (Array.isArray(state.fishes) && state.fishes.length > 0) {
                    const grouped = new Map();
                    for (const f of state.fishes) {
                        const list = grouped.get(Number(f.areaId)) || [];
                        list.push({
                            slot: String(f.slot),
                            namePT: f.namePT,
                            nameEN: f.nameEN,
                            rarity: f.rarity,
                            theme: f.theme,
                            desc: f.desc || '',
                            customImg: '',
                            ...(f.blueprint ? { blueprint: f.blueprint } : {}),
                            ...(f.translucent ? { translucent: true } : {}),
                            ...(f.overrideArchetype ? { overrideArchetype: f.overrideArchetype } : {}),
                            ...(f.overrideColor1 ? { overrideColor1: f.overrideColor1 } : {}),
                            ...(f.overrideColor2 ? { overrideColor2: f.overrideColor2 } : {}),
                            ...(f.isCustom ? { isCustom: true } : {}),
                        });
                        grouped.set(Number(f.areaId), list);
                    }
                    nextCatalog.forEach(area => {
                        const list = grouped.get(area.id);
                        if (list && list.length > 0) {
                            list.sort((a, b) => a.slot.localeCompare(b.slot, undefined, { numeric: true }));
                            area.fish = list;
                        }
                    });
                } else {
                    Object.entries(serverOverrides).forEach(([key, ovr]) => {
                        const [aId, slot] = key.split(':');
                        const found = getFishInfo(aId, slot, nextCatalog);
                        if (found && ovr && typeof ovr === 'object') Object.assign(found.fish, ovr);
                    });
                }

                Object.entries(serverImages).forEach(([key, imgInfo]) => {
                    const [aId, slot] = key.split(':');
                    const found = getFishInfo(aId, slot, nextCatalog);
                    if (found && imgInfo?.url) found.fish.customImg = imgInfo.url;
                });

                if (!cancelled) {
                    setCatalogData(nextCatalog);
                    setCatalogFailed(false);
                    setSaveStatus({ text: 'Supabase Online', state: 'ok' });
                }
            } catch {
                if (!cancelled) {
                    setBackendOnline(false);
                    setSaveStatus({ text: 'Modo Offline', state: 'warn' });
                }
            }
        }
        setCatalogReady(false);
        init().finally(() => {
            if (cancelled) return;
            setCatalogReady(true);
            // Qualquer caminho que não terminou em "Supabase Online" conta como falha
            setSaveStatus(prev => {
                if (prev.state !== 'ok') setCatalogFailed(true);
                return prev;
            });
        });
        return () => {
            cancelled = true;
        };
        // Carrega só uma vez: getFishInfo muda a cada setCatalogData e, como dependência,
        // faria esta busca rodar em loop. Aqui ele sempre recebe o catálogo explicitamente.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showToast, catalogReloadKey]);

    const handleSelectFish = useCallback((areaId, slot) => {
        setSelectedTarget({ areaId: String(areaId), slot });
    }, []);

    const handleOpenModal = useCallback((areaId, slot) => {
        setModalTarget({ areaId: String(areaId), slot });
    }, []);

    const handleHoverChange = useCallback((nextTarget, leaveTarget) => {
        if (nextTarget) {
            hoveredTargetRef.current = nextTarget;
        } else if (
            leaveTarget &&
            hoveredTargetRef.current &&
            hoveredTargetRef.current.areaId === leaveTarget.areaId &&
            hoveredTargetRef.current.slot === leaveTarget.slot
        ) {
            hoveredTargetRef.current = null;
        }
    }, []);

    const persistFishRecord = useCallback(
        async (areaId, slot, nextFish) => {
            if (!backendOnline) {
                setSaveStatus({ text: 'Modo Offline', state: 'warn' });
                setCatalogData(curr => {
                    persistLocalFallback(curr);
                    return curr;
                });
                return;
            }
            setSaveStatus({ text: 'Salvando...', state: 'saving' });
            try {
                await api.saveFish({
                    areaId: Number(areaId),
                    slot: String(slot),
                    namePT: nextFish.namePT,
                    nameEN: nextFish.nameEN,
                    rarity: nextFish.rarity,
                    theme: nextFish.theme,
                    desc: nextFish.desc,
                    blueprint: nextFish.blueprint || null,
                    translucent: Boolean(nextFish.translucent),
                    overrideArchetype: nextFish.overrideArchetype || null,
                    overrideColor1: nextFish.overrideColor1 || null,
                    overrideColor2: nextFish.overrideColor2 || null,
                    isCustom: Boolean(nextFish.isCustom),
                });
                setSaveStatus({ text: 'Supabase Online', state: 'ok' });
            } catch (err) {
                setSaveStatus({ text: `Erro: ${err.message}`, state: 'warn' });
                showToast(`Erro ao salvar no Supabase: ${err.message}`, 'warning');
            }
        },
        [backendOnline, persistLocalFallback, showToast]
    );

    const handleFieldChange = useCallback(
        (areaId, slot, field, value) => {
            let updatedFish = null;
            updateFishInState(areaId, slot, fish => {
                updatedFish = { ...fish, [field]: value };
                return updatedFish;
            });
            if (updatedFish) persistFishRecord(areaId, slot, updatedFish);
        },
        [persistFishRecord, updateFishInState]
    );

    const handleSaveFishDetails = useCallback(
        async (areaId, slot, updates) => {
            let updatedFish = null;
            let nameEnChanged = false;
            updateFishInState(areaId, slot, fish => {
                if (updates.nameEN && updates.nameEN !== fish.nameEN && fish.customImg) {
                    nameEnChanged = true;
                }
                updatedFish = { ...fish, ...updates };
                return updatedFish;
            });
            if (updatedFish) {
                await persistFishRecord(areaId, slot, updatedFish);
                if (nameEnChanged && backendOnline) {
                    try {
                        await api.renameBucketToEnglish();
                        const refreshed = await api.fetchState(true);
                        if (refreshed.ok && refreshed.images?.[`${areaId}:${slot}`]?.url) {
                            updateFishInState(areaId, slot, f => ({
                                ...f,
                                customImg: refreshed.images[`${areaId}:${slot}`].url,
                            }));
                        }
                    } catch (err) {
                        console.warn('Erro ao atualizar nome no bucket:', err);
                    }
                }
                showToast(`Informações de ${updatedFish.nameEN} salvas no Supabase!`, 'success');
            }
        },
        [backendOnline, persistFishRecord, showToast, updateFishInState]
    );

    const handleCreateFish = useCallback(
        async (areaId, newFishData) => {
            const fishObj = {
                slot: String(newFishData.slot).padStart(2, '0'),
                namePT: newFishData.namePT,
                nameEN: newFishData.nameEN,
                rarity: newFishData.rarity,
                theme: newFishData.theme,
                desc: newFishData.desc,
                customImg: '',
                isCustom: true,
            };

            setCatalogData(prev =>
                prev.map(area => {
                    if (area.id !== Number(areaId)) return area;
                    const exists = area.fish.some(f => f.slot === fishObj.slot);
                    const nextFishList = exists
                        ? area.fish.map(f => (f.slot === fishObj.slot ? fishObj : f))
                        : [...area.fish, fishObj];
                    nextFishList.sort((a, b) => a.slot.localeCompare(b.slot, undefined, { numeric: true }));
                    return { ...area, fish: nextFishList };
                })
            );

            await persistFishRecord(areaId, fishObj.slot, fishObj);

            if (newFishData.imageFile) {
                if (backendOnline) {
                    try {
                        const saved = await api.saveImageBlob(
                            newFishData.imageFile,
                            areaId,
                            fishObj.slot,
                            fishObj.namePT,
                            fishObj.nameEN
                        );
                        updateFishInState(areaId, fishObj.slot, f => ({ ...f, customImg: saved.url }));
                    } catch (err) {
                        showToast(`Peixe criado, mas erro ao enviar imagem: ${err.message}`, 'warning');
                    }
                }
            }

            setSelectedTarget({ areaId: String(areaId), slot: fishObj.slot });
            showToast(`${fishObj.nameEN} adicionado na Área ${String(areaId).padStart(2, '0')}!`, 'success');
        },
        [backendOnline, persistFishRecord, showToast, updateFishInState]
    );

    const handleDeleteFish = useCallback(
        async (areaId, slot) => {
            if (backendOnline) {
                try {
                    await api.deleteFish(areaId, slot);
                } catch (err) {
                    showToast(`Erro ao excluir peixe: ${err.message}`, 'warning');
                    return;
                }
            }
            setCatalogData(prev =>
                prev.map(area => {
                    if (area.id !== Number(areaId)) return area;
                    return { ...area, fish: area.fish.filter(f => f.slot !== slot) };
                })
            );
            setModalTarget(null);
            setSelectedTarget(null);
            showToast('Peixe removido do catálogo e do Supabase.', 'info');
        },
        [backendOnline, showToast]
    );

    const handleUpdate3DOverride = useCallback(
        (areaId, slot, patch) => {
            let updatedFish = null;
            updateFishInState(areaId, slot, fish => {
                updatedFish = { ...fish, ...patch };
                return updatedFish;
            });
            if (updatedFish) persistFishRecord(areaId, slot, updatedFish);
        },
        [persistFishRecord, updateFishInState]
    );

    const handleClear3DOverrides = useCallback(
        (areaId, slot) => {
            let updatedFish = null;
            updateFishInState(areaId, slot, fish => {
                const copy = { ...fish };
                delete copy.overrideArchetype;
                delete copy.overrideColor1;
                delete copy.overrideColor2;
                updatedFish = copy;
                return copy;
            });
            if (updatedFish) {
                persistFishRecord(areaId, slot, updatedFish);
                showToast('Cores e silhueta auto-detectadas da descrição!', 'info');
            }
        },
        [persistFishRecord, showToast, updateFishInState]
    );

    const processImageFileForSlot = useCallback(
        (file, areaId, slot) => {
            const reader = new FileReader();
            reader.onload = ev => {
                const img = new Image();
                img.onload = async () => {
                    let online = backendOnline;
                    if (!online) {
                        try {
                            const h = await api.fetchHealth();
                            if (h.ok) {
                                online = true;
                                setBackendOnline(true);
                            }
                        } catch {
                            /* offline */
                        }
                    }

                    // 512 px cobre o maior tamanho exibido no site (480 px na ficha) e WebP pesa ~85% menos que PNG
                    const maxDim = 512;
                    let w = img.width;
                    let h = img.height;
                    if (w > maxDim || h > maxDim) {
                        if (w > h) {
                            h = Math.round((h * maxDim) / w);
                            w = maxDim;
                        } else {
                            w = Math.round((w * maxDim) / h);
                            h = maxDim;
                        }
                    }

                    const off = document.createElement('canvas');
                    off.width = w;
                    off.height = h;
                    off.getContext('2d').drawImage(img, 0, 0, w, h);

                    const found = getFishInfo(areaId, slot);
                    if (!found) return;

                    if (online) {
                        setSaveStatus({ text: 'Enviando...', state: 'saving' });
                        off.toBlob(async blob => {
                            if (!blob) {
                                showToast('Erro ao processar a imagem.', 'warning');
                                return;
                            }
                            try {
                                const saved = await api.saveImageBlob(
                                    blob,
                                    areaId,
                                    slot,
                                    found.fish.namePT,
                                    found.fish.nameEN
                                );
                                updateFishInState(areaId, slot, f => ({ ...f, customImg: saved.url }));
                                setSaveStatus({ text: 'Supabase Online', state: 'ok' });
                                showToast(
                                    `Salvo no Bucket como ${saved.storagePath || found.fish.nameEN}!`,
                                    'success'
                                );
                            } catch (err) {
                                showToast(`Erro ao salvar no Supabase: ${err.message}`, 'warning');
                                setSaveStatus({ text: `Erro: ${err.message}`, state: 'warn' });
                            }
                        }, 'image/webp', 0.85);
                    } else {
                        const dataUrl = off.toDataURL('image/webp', 0.85);
                        updateFishInState(areaId, slot, f => ({ ...f, customImg: dataUrl }));
                        setSaveStatus({ text: 'Modo Offline', state: 'warn' });
                        showToast(`Imagem aplicada em ${found.fish.nameEN} (modo offline).`, 'warning');
                    }
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        },
        [backendOnline, getFishInfo, showToast, updateFishInState]
    );

    const handleApplyUrl = useCallback(
        async (areaId, slot, url) => {
            const found = getFishInfo(areaId, slot);
            if (!found) return;

            if (!url) {
                if (backendOnline) {
                    try {
                        await api.deleteImage(areaId, slot);
                    } catch (err) {
                        showToast(`Erro ao remover imagem: ${err.message}`, 'warning');
                        return;
                    }
                }
                updateFishInState(areaId, slot, f => ({ ...f, customImg: '' }));
                showToast('Imagem removida.', 'info');
                return;
            }

            if (backendOnline) {
                setSaveStatus({ text: 'Salvando URL...', state: 'saving' });
                try {
                    // Reduz no navegador (WebP 512 px) antes de enviar; se o site da imagem bloquear (CORS),
                    // manda a URL e o servidor baixa como antes.
                    const blob = await shrinkImageUrl(url).catch(() => null);
                    const saved = blob
                        ? await api.saveImageBlob(blob, areaId, slot, found.fish.namePT, found.fish.nameEN)
                        : await api.saveImageUrl(url, areaId, slot, found.fish.namePT, found.fish.nameEN);
                    updateFishInState(areaId, slot, f => ({ ...f, customImg: saved.url }));
                    setSaveStatus({ text: 'Supabase Online', state: 'ok' });
                    showToast(`Salvo no bucket como ${saved.storagePath || found.fish.nameEN}!`, 'success');
                } catch (err) {
                    setSaveStatus({ text: `Erro: ${err.message}`, state: 'warn' });
                    showToast(`Erro ao salvar URL no bucket: ${err.message}`, 'warning');
                }
            } else {
                updateFishInState(areaId, slot, f => ({ ...f, customImg: url }));
                showToast('URL aplicada localmente (backend offline).', 'warning');
            }
        },
        [backendOnline, getFishInfo, showToast, updateFishInState]
    );

    const handleRevertProcedural = useCallback(
        async (areaId, slot) => {
            const found = getFishInfo(areaId, slot);
            if (!found) return;
            if (backendOnline) {
                try {
                    await api.deleteImage(areaId, slot);
                    setSaveStatus({ text: 'Supabase Online', state: 'ok' });
                } catch (err) {
                    showToast(`Erro ao remover do bucket: ${err.message}`, 'warning');
                    return;
                }
            }
            updateFishInState(areaId, slot, f => ({ ...f, customImg: '' }));
            showToast(`Foto removida de ${found.fish.nameEN}.`, 'info');
        },
        [backendOnline, getFishInfo, showToast, updateFishInState]
    );

    useEffect(() => {
        const onPaste = e => {
            const target = modalTarget || selectedTarget || hoveredTargetRef.current;
            const clipboardData = e.clipboardData;
            if (!clipboardData) return;

            let imageFile = null;
            if (clipboardData.files && clipboardData.files.length > 0) {
                for (const f of clipboardData.files) {
                    if (f.type && f.type.startsWith('image/')) {
                        imageFile = f;
                        break;
                    }
                }
            }
            if (!imageFile && clipboardData.items) {
                for (const item of clipboardData.items) {
                    if (item.type && item.type.startsWith('image/')) {
                        imageFile = item.getAsFile();
                        if (imageFile) break;
                    }
                }
            }

            if (imageFile) {
                e.preventDefault();
                if (!target) {
                    showToast('Clique em um peixe primeiro e depois dê Ctrl+V para colar!', 'warning');
                    return;
                }
                processImageFileForSlot(imageFile, target.areaId, target.slot);
                return;
            }

            const activeEl = document.activeElement;
            const isTypingInField =
                activeEl &&
                (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);

            if (!isTypingInField && target) {
                const pastedText = clipboardData.getData('text/plain')?.trim() || '';
                const looksLikeImgUrl =
                    /^data:image\//i.test(pastedText) ||
                    /^https?:\/\/.+\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i.test(pastedText);
                if (looksLikeImgUrl) {
                    e.preventDefault();
                    if (/^data:image\//i.test(pastedText)) {
                        api.dataUrlToBlob(pastedText).then(blob =>
                            processImageFileForSlot(blob, target.areaId, target.slot)
                        );
                    } else {
                        handleApplyUrl(target.areaId, target.slot, pastedText);
                    }
                }
            }
        };

        document.addEventListener('paste', onPaste);
        return () => document.removeEventListener('paste', onPaste);
    }, [handleApplyUrl, modalTarget, processImageFileForSlot, selectedTarget, showToast]);

    const handleRenameEnglish = async () => {
        if (!backendOnline || renamingEnglish) return;
        setRenamingEnglish(true);
        setAdminMenuOpen(false);
        setSaveStatus({ text: 'Renomeando...', state: 'saving' });
        try {
            const res = await api.renameBucketToEnglish();
            const refreshed = await api.fetchState(true);
            if (refreshed.ok && refreshed.images) {
                setCatalogData(prev =>
                    prev.map(area => ({
                        ...area,
                        fish: area.fish.map(fish => {
                            const info = refreshed.images[`${area.id}:${fish.slot}`];
                            return info?.url ? { ...fish, customImg: info.url } : fish;
                        }),
                    }))
                );
            }
            setSaveStatus({ text: 'Supabase Online', state: 'ok' });
            showToast(
                res.renamed > 0
                    ? `${res.renamed} imagem(ns) renomeadas para inglês!`
                    : 'Todas as imagens já estão em inglês!',
                'success'
            );
        } catch (err) {
            setSaveStatus({ text: `Erro: ${err.message}`, state: 'warn' });
            showToast(`Erro ao renomear: ${err.message}`, 'warning');
        } finally {
            setRenamingEnglish(false);
        }
    };

    const runSyncToBucket = async includeAllProcedural => {
        if (bucketSyncRunning) return;
        if (!backendOnline) {
            showToast('Conecte ao backend Node + Supabase antes de enviar.', 'warning');
            return;
        }
        setBucketSyncRunning(true);

        const jobs = [];
        catalogData.forEach(area => {
            area.fish.forEach(fish => {
                const img = (fish.customImg || '').trim();
                const inBucket = img.includes('/storage/v1/object/public/fish-images/');
                if (img && !inBucket) jobs.push({ areaId: area.id, fish, mode: 'migrate' });
                else if (!img && includeAllProcedural) jobs.push({ areaId: area.id, fish, mode: 'procedural' });
            });
        });

        if (jobs.length === 0) {
            setBucketProgress({ visible: true, label: 'Tudo já está salvo no bucket!', done: 0, total: 0 });
            showToast('Todas essas imagens já estão salvas no bucket!', 'success');
            setBucketSyncRunning(false);
            return;
        }

        let done = 0;
        let errors = 0;
        setSaveStatus({ text: 'Enviando...', state: 'saving' });

        for (const job of jobs) {
            setBucketProgress({
                visible: true,
                label: `Enviando: ${job.fish.nameEN}...`,
                done,
                total: jobs.length,
            });
            try {
                let saved;
                if (job.mode === 'procedural') {
                    const off = document.createElement('canvas');
                    off.width = 512;
                    off.height = 512;
                    renderProceduralFish(off, job.fish);
                    const blob = await new Promise(resolve => off.toBlob(resolve, 'image/png'));
                    saved = await api.saveImageBlob(blob, job.areaId, job.fish.slot, job.fish.namePT, job.fish.nameEN);
                } else if (job.fish.customImg.startsWith('data:image/')) {
                    const blob = await api.dataUrlToBlob(job.fish.customImg);
                    saved = await api.saveImageBlob(blob, job.areaId, job.fish.slot, job.fish.namePT, job.fish.nameEN);
                } else {
                    saved = await api.saveImageUrl(
                        job.fish.customImg,
                        job.areaId,
                        job.fish.slot,
                        job.fish.namePT,
                        job.fish.nameEN
                    );
                }
                if (saved?.url) {
                    updateFishInState(job.areaId, job.fish.slot, f => ({ ...f, customImg: saved.url }));
                }
            } catch (err) {
                console.warn('Falha ao enviar para bucket:', job.fish.nameEN, err);
                errors++;
            }
            done++;
            setBucketProgress({
                visible: true,
                label: `Enviando: ${job.fish.nameEN}...`,
                done,
                total: jobs.length,
            });
        }

        setSaveStatus({ text: 'Supabase Online', state: 'ok' });
        setBucketProgress({
            visible: true,
            label: errors ? `Concluído com ${errors} falha(s).` : 'Todas as imagens salvas no bucket!',
            done,
            total: jobs.length,
        });
        showToast(
            errors ? `${done - errors} enviadas (${errors} falhas).` : `${done} imagem(ns) salvas no bucket!`,
            errors ? 'warning' : 'success'
        );
        setBucketSyncRunning(false);
    };

    const handleConfirmReset = async () => {
        if (backendOnline) {
            try {
                await api.resetAll();
                setSaveStatus({ text: 'Supabase Online', state: 'ok' });
            } catch (err) {
                showToast(`Erro ao resetar Supabase: ${err.message}`, 'warning');
            }
        }
        localStorage.removeItem(STORAGE_KEY);
        setCatalogData(cloneInitialCatalog());
        setSelectedTarget(null);
        setModalTarget(null);
        setResetModalOpen(false);
        showToast('Catálogo e Supabase restaurados!', 'info');
    };

    const displayCatalog = useMemo(() => catalogData.map(withAreaMeta), [catalogData]);

    const filteredAreas = useMemo(() => {
        const q = search.trim().toLowerCase();
        return displayCatalog
            .filter(area => areaFilter === 'all' || String(area.id) === areaFilter)
            .map(area => {
                const matchingFish = area.fish.filter(fish => {
                    if (rarityFilter !== 'all' && fish.rarity !== rarityFilter) return false;
                    if (themeFilter !== 'all' && fish.theme !== themeFilter) return false;
                    if (statusFilter !== 'all' && fishStatusOf(area.id, fish.nameEN) !== statusFilter) return false;
                    if (q) {
                        const hay = `${area.namePT} ${area.nameEN} ${fish.slot} ${fish.namePT} ${fish.nameEN} ${RARITY_EN[fish.rarity] || ''} ${fish.rarity} ${fish.theme} ${fish.desc}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                    }
                    return true;
                });
                return { ...area, matchingFish };
            })
            .filter(area => area.matchingFish.length > 0);
    }, [areaFilter, displayCatalog, rarityFilter, search, statusFilter, themeFilter]);

    const liveStats = useMemo(() => statusCounts(catalogData), [catalogData]);

    // Ordem de navegação da ficha (anterior/próximo) = peixes visíveis na tela
    const sheetOrder = useMemo(
        () => filteredAreas.flatMap(a => a.matchingFish.map(f => ({ areaId: String(a.id), slot: f.slot }))),
        [filteredAreas]
    );
    const sheetIndex = sheetTarget ? sheetOrder.findIndex(t => t.areaId === sheetTarget.areaId && t.slot === sheetTarget.slot) : -1;
    const sheetInfo = sheetTarget ? getFishInfo(sheetTarget.areaId, sheetTarget.slot) : null;
    const openSheet = useCallback((areaId, slot) => {
        const info = getFishInfo(String(areaId), slot);
        setSheetTarget({ areaId: String(areaId), slot });
        if (info?.fish) window.history.replaceState({}, '', `/wiki/fish/${fishSlug(info.fish.nameEN)}`);
    }, [getFishInfo]);
    const closeSheet = useCallback(() => {
        setSheetTarget(null);
        if (initialFishSlug) onFishSlugClosed?.();
        else window.history.replaceState({}, '', '/wiki/fish');
    }, [initialFishSlug, onFishSlugClosed]);
    const stepSheet = useCallback(
        delta => {
            const next = sheetOrder[sheetIndex + delta];
            if (next) openSheet(next.areaId, next.slot);
        },
        [openSheet, sheetIndex, sheetOrder]
    );

    const stats = useMemo(() => {
        let total = 0;
        let custom = 0;
        catalogData.forEach(a => {
            a.fish.forEach(f => {
                total++;
                if (f.customImg && f.customImg.trim() !== '') custom++;
            });
        });
        const visible = filteredAreas.reduce((acc, a) => acc + a.matchingFish.length, 0);
        const pct = total > 0 ? Math.round((custom / total) * 100) : 0;
        return { total, custom, visible, pct };
    }, [catalogData, filteredAreas]);

    const visibleMap = useMemo(
        () => new Map(filteredAreas.map(a => [a.id, a.matchingFish.length])),
        [filteredAreas]
    );

    const selectedFishInfo = useMemo(
        () => (selectedTarget ? getFishInfo(selectedTarget.areaId, selectedTarget.slot) : null),
        [getFishInfo, selectedTarget]
    );

    const modalFishInfo = useMemo(
        () => (modalTarget ? getFishInfo(modalTarget.areaId, modalTarget.slot) : null),
        [getFishInfo, modalTarget]
    );

    const addFishArea = useMemo(
        () => (addFishAreaId ? catalogData.find(a => a.id === Number(addFishAreaId)) || null : null),
        [addFishAreaId, catalogData]
    );

    const nextSlotForAddArea = useMemo(() => {
        if (!addFishArea) return '09';
        const maxNum = addFishArea.fish.reduce((mx, f) => Math.max(mx, parseInt(f.slot, 10) || 0), 0);
        return String(maxNum + 1).padStart(2, '0');
    }, [addFishArea]);

    const isSelected = (areaId, slot) =>
        Boolean(selectedTarget && selectedTarget.areaId === String(areaId) && selectedTarget.slot === slot);

    const statusColors = {
        ok: { dot: 'bg-emerald-400', text: 'text-emerald-300' },
        saving: { dot: 'bg-sky-400 animate-pulse', text: 'text-sky-300' },
        warn: { dot: 'bg-amber-400', text: 'text-amber-300' },
    }[saveStatus.state] || { dot: 'bg-amber-400', text: 'text-amber-300' };

    const hasFilters = Boolean(search || areaFilter !== 'all' || rarityFilter !== 'all' || themeFilter !== 'all' || statusFilter !== 'all');

    const statusFilterOptions = useMemo(
        () => [
            { value: 'all', label: `Todas as situações (${liveStats.total})` },
            ...Object.values(FISH_STATUS).map(s => ({ value: s.key, label: `${s.label} (${liveStats[s.key]})`, dotColor: s.color })),
        ],
        [liveStats]
    );

    const areaFilterOptions = useMemo(
        () => [
            { value: 'all', label: `Todas as Áreas (${catalogData.length})` },
            ...displayCatalog.map(area => ({
                value: String(area.id),
                label: `${String(area.id).padStart(2, '0')} — ${area.nameEN}`,
                dotColor: AREA_THEMES[(area.id - 1) % AREA_THEMES.length][1],
            })),
        ],
        [catalogData.length, displayCatalog]
    );

    const rarityFilterOptions = useMemo(
        () => [
            { value: 'all', label: `Todas as Raridades (${RARITIES.length})` },
            ...RARITIES.map(r => ({
                value: r,
                label: `${RARITY_EN[r]} (${r})`,
                dotColor: RARITY_TEXT_COLORS[r] || '#cbd5e1',
            })),
        ],
        []
    );

    const themeFilterOptions = useMemo(
        () => [
            { value: 'all', label: 'Todos os Temas' },
            ...THEMES.map(t => ({ value: t, label: t })),
        ],
        []
    );

    const tableRarityOptions = useMemo(
        () =>
            RARITIES.map(r => ({
                value: r,
                label: r,
                dotColor: RARITY_TEXT_COLORS[r] || '#cbd5e1',
            })),
        []
    );

    const tableThemeOptions = useMemo(() => THEMES.map(t => ({ value: t, label: t })), []);

    const clearFilters = () => {
        setSearch('');
        setAreaFilter('all');
        setRarityFilter('all');
        setThemeFilter('all');
        setStatusFilter('all');
    };

    if (!catalogReady && !catalogShowStale) return <SkeletonPage cards={12} />;
    if (catalogFailed && !catalogShowStale) {
        return (
            <LoadError
                message={`Não consegui buscar o catálogo de peixes no banco (${saveStatus.text}).`}
                onRetry={() => {
                    setCatalogFailed(false);
                    setCatalogReloadKey(k => k + 1);
                }}
                onShowAnyway={() => setCatalogShowStale(true)}
            />
        );
    }

    return (
        <div className="min-h-screen text-slate-200">
            {/* Sub-barra de Ferramentas dos Peixes */}
            <div className="sticky top-[68px] z-30 h-14 bg-[#080f1d]/70 backdrop-blur-xl border-b border-white/[0.06] px-4 sm:px-6">
                <div className="max-w-[1480px] mx-auto h-full flex items-center justify-between gap-4">
                    {/* Brand */}
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                if (window.innerWidth < 1024) setSidebarOpen(prev => !prev);
                                else setSidebarVisible(prev => !prev);
                            }}
                            className="liquid-btn liquid-btn-ghost flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer text-xs font-semibold"
                            title="Mostrar ou esconder o Índice de Áreas para aumentar os cards"
                        >
                            <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2.1" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                            <span className="hidden md:inline">{sidebarVisible ? 'Esconder Áreas' : 'Mostrar Áreas'}</span>
                        </button>

                        <div className="hidden sm:flex w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 via-sky-500 to-indigo-600 items-center justify-center shadow-[0_8px_20px_-4px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <div className="hidden sm:block">
                            <div className="flex items-center gap-2">
                                <span className="font-roblox text-lg font-bold tracking-tight text-white">
                                    Fishpedia Wiki
                                </span>
                                <span className="hidden sm:inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-400/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                                    {catalogData.length} Áreas
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Busca central */}
                    <div className="flex-1 max-w-md hidden sm:block">
                        <div className="relative">
                            <svg
                                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
                            </svg>
                            <input
                                type="text"
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Buscar peixe, nome em inglês ou raridade..."
                                className="liquid-input w-full rounded-xl pl-10 pr-4 py-2 text-xs placeholder-slate-500"
                            />
                        </div>
                    </div>

                    {/* Controles da Direita */}
                    <div className="flex items-center gap-2.5">
                        <div className="inline-flex rounded-xl bg-slate-950/75 p-1 border border-white/[0.08] shadow-inner">
                            <button
                                type="button"
                                onClick={() => setViewMode('wiki')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                                    viewMode === 'wiki'
                                        ? 'bg-gradient-to-b from-sky-400 to-sky-500 text-slate-950 shadow-[0_4px_12px_rgba(56,189,248,0.4),inset_0_1px_0_rgba(255,255,255,0.45)]'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Wiki
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                                    viewMode === 'table'
                                        ? 'bg-gradient-to-b from-sky-400 to-sky-500 text-slate-950 shadow-[0_4px_12px_rgba(56,189,248,0.4),inset_0_1px_0_rgba(255,255,255,0.45)]'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                Tabela
                            </button>
                        </div>

                        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/65 border border-white/[0.08] text-[11px] shadow-inner">
                            <span className={`w-2 h-2 rounded-full ${statusColors.dot}`} />
                            <span className={`${statusColors.text} font-medium`}>{saveStatus.text}</span>
                        </div>

                        <ExportMdMenu
                            label="Extrair .md"
                            labelClass="hidden md:inline"
                            className="[&>button]:!px-3 [&>button]:!py-2"
                            options={[
                                {
                                    label: `Catálogo completo (${stats.total} peixes)`,
                                    hint: 'Todas as áreas com tabela de peixes',
                                    filename: 'pesca-rng-peixes-catalogo',
                                    build: () => fishCatalogToMarkdown(displayCatalog),
                                },
                                hasFilters && {
                                    label: `Somente filtrados (${stats.visible})`,
                                    hint: 'Respeita busca, área, raridade e tema',
                                    filename: 'pesca-rng-peixes-filtrados',
                                    build: () => fishCatalogToMarkdown(filteredAreas, 'Peixes filtrados'),
                                },
                                {
                                    label: 'Resumo (por área, raridade e tema)',
                                    filename: 'pesca-rng-peixes-resumo',
                                    build: () => fishCatalogSummaryMarkdown(displayCatalog),
                                },
                                {
                                    label: `Somente peixes com imagem (${stats.custom})`,
                                    filename: 'pesca-rng-peixes-com-imagem',
                                    build: () =>
                                        fishCatalogToMarkdown(
                                            displayCatalog
                                                .map(a => ({ ...a, matchingFish: a.fish.filter(f => f.customImg) }))
                                                .filter(a => a.matchingFish.length),
                                            'Peixes com imagem'
                                        ),
                                },
                                {
                                    label: `Somente peixes sem imagem (${stats.total - stats.custom})`,
                                    hint: 'Checklist do que falta modelar',
                                    filename: 'pesca-rng-peixes-sem-imagem',
                                    build: () =>
                                        fishCatalogToMarkdown(
                                            displayCatalog
                                                .map(a => ({ ...a, matchingFish: a.fish.filter(f => !f.customImg) }))
                                                .filter(a => a.matchingFish.length),
                                            'Peixes sem imagem'
                                        ),
                                },
                                {
                                    label: 'Fichas individuais (todos os peixes)',
                                    hint: 'Uma ficha completa por peixe, com descrição',
                                    filename: 'pesca-rng-peixes-fichas',
                                    build: () =>
                                        filteredAreas
                                            .flatMap(a => a.matchingFish.map(f => fishToMarkdown(a, f)))
                                            .join('\n---\n\n'),
                                },
                                selectedFishInfo && {
                                    label: `Peixe selecionado: ${selectedFishInfo.fish.nameEN}`,
                                    filename: `peixe-${slugify(selectedFishInfo.fish.nameEN)}`,
                                    build: () => fishToMarkdown(withAreaMeta(selectedFishInfo.area), selectedFishInfo.fish),
                                },
                            ]}
                        />

                        {/* Dropdown Gerenciar */}
                        <div className="relative" ref={adminMenuRef}>
                            <button
                                type="button"
                                onClick={() => setAdminMenuOpen(prev => !prev)}
                                className="liquid-btn liquid-btn-ghost flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                            >
                                <svg className="w-4 h-4 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="hidden sm:inline">Gerenciar</span>
                            </button>

                            {adminMenuOpen && (
                                <div className="liquid-dropdown-menu absolute right-0 mt-2 w-60 rounded-2xl p-1.5 space-y-1 z-50">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdminMenuOpen(false);
                                            setBucketModalOpen(true);
                                        }}
                                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-sky-300 hover:bg-white/[0.07] transition-colors cursor-pointer"
                                    >
                                        Salvar Imagens no Bucket
                                    </button>
                                    {backendOnline && (
                                        <button
                                            type="button"
                                            disabled={renamingEnglish}
                                            onClick={handleRenameEnglish}
                                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-violet-300 hover:bg-white/[0.07] transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            {renamingEnglish ? 'Renomeando...' : 'Renomear Bucket p/ Inglês'}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdminMenuOpen(false);
                                            setSqlModalOpen(true);
                                        }}
                                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-emerald-300 hover:bg-white/[0.07] transition-colors cursor-pointer"
                                    >
                                        Ver SQL do Supabase
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdminMenuOpen(false);
                                            openDataEditor('indexAreas');
                                        }}
                                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-amber-300 hover:bg-white/[0.07] transition-colors cursor-pointer"
                                    >
                                        Editar nomes das Áreas
                                    </button>
                                    <div className="border-t border-white/10 my-1" />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdminMenuOpen(false);
                                            setResetModalOpen(true);
                                        }}
                                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                                    >
                                        Resetar Catálogo
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. CORPO DA WIKI (SIDEBAR + HERO + FILTROS + CONTEÚDO) */}
            <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6 flex gap-6 relative">
                {/* Sidebar de Navegação das 22 Áreas com transição liquid */}
                <aside
                    className={`fixed lg:sticky top-20 left-0 z-30 h-[calc(100vh-6rem)] liquid-surface rounded-2xl overflow-y-auto shrink-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        sidebarOpen ? 'w-64 p-3 translate-x-4 opacity-100' : 'w-64 p-3 -translate-x-[120%] opacity-0'
                    } ${
                        sidebarVisible
                            ? 'lg:w-64 lg:p-3 lg:translate-x-0 lg:opacity-100 lg:mr-0'
                            : 'lg:w-0 lg:p-0 lg:border-0 lg:-ml-6 lg:opacity-0 lg:overflow-hidden lg:pointer-events-none'
                    }`}
                >
                    <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-white/10">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Índice de Áreas
                        </span>
                        <button
                            type="button"
                            onClick={() => {
                                setSidebarOpen(false);
                                setSidebarVisible(false);
                            }}
                            className="text-xs text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                            title="Esconder menu para deixar os cards maiores"
                        >
                            Esconder
                        </button>
                    </div>
                    <nav className="space-y-1">
                        {displayCatalog.map(area => {
                            const count = visibleMap.get(area.id) || 0;
                            const info = areaInfo(area.id, catalogData);
                            const theme = AREA_THEMES[(area.id - 1) % AREA_THEMES.length];
                            return (
                                <button
                                    key={area.id}
                                    type="button"
                                    onClick={() => {
                                        const el = document.getElementById(`area-section-${area.id}`);
                                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                        else {
                                            clearFilters();
                                            setAreaFilter(String(area.id));
                                        }
                                        setSidebarOpen(false);
                                    }}
                                    className={`w-full text-left px-2.5 py-2 rounded-xl transition-all duration-200 flex items-center justify-between gap-2 cursor-pointer ${
                                        count > 0
                                            ? 'hover:bg-white/[0.07] hover:translate-x-0.5 text-slate-200'
                                            : 'text-slate-600 opacity-50'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30 shadow-sm"
                                            style={{ backgroundColor: theme[1] }}
                                        />
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold truncate">
                                                <span className="font-mono text-slate-400 mr-1">
                                                    {String(area.id).padStart(2, '0')}
                                                </span>
                                                {area.nameEN}
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className="text-[10px] font-mono shrink-0"
                                        style={{ color: info.liveCount ? info.status.color : '#64748b' }}
                                        title={`${info.liveCount} de ${info.total} peixes no jogo — ${info.status.label}`}
                                    >
                                        {info.liveCount}/{info.total}
                                    </span>
                                </button>
                            );
                        })}
                    </nav>
                </aside>

                {/* Coluna Principal */}
                <main className="flex-1 min-w-0 space-y-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
                    {/* Hero Section Profissional Liquid Glass */}
                    <section className="liquid-surface rounded-3xl p-5 sm:p-6 relative">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                            <div className="space-y-2.5 max-w-2xl">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-300 text-[11px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                                    <span>ENCICLOPÉDIA & ÍNDICE DE COLEÇÃO</span>
                                </div>
                                <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white tracking-tight">
                                    Catálogo Completo de Criaturas Marinhas
                                </h1>
                                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                                    Explore todas as {catalogData.length} áreas e {stats.total} criaturas com raridades,
                                    guias de modelagem 3D e miniaturas oficiais. Para adicionar ou trocar a imagem de
                                    qualquer peixe, basta clicar no card e pressionar{' '}
                                    <kbd className="px-1.5 py-0.5 rounded-md bg-slate-900/90 border border-white/15 text-sky-300 font-mono text-[11px] shadow-inner">
                                        Ctrl+V
                                    </kbd>
                                    .
                                </p>
                            </div>

                            {/* Cards de Resumo & Progresso */}
                            <div className="w-full lg:w-80 shrink-0 bg-slate-950/60 border border-white/[0.08] rounded-2xl p-4 space-y-3 shadow-inner">
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-300">No jogo</span>
                                        <span className="font-mono font-bold text-emerald-300">
                                            {liveStats.live}/{liveStats.total} ({fmtPct(liveStats.total ? liveStats.live / liveStats.total : 0, 3)})
                                        </span>
                                    </div>
                                    <div className="w-full h-2.5 rounded-full bg-slate-900/90 border border-white/[0.08] overflow-hidden flex" aria-hidden="true">
                                        <div className="h-full bg-emerald-400" style={{ width: `${liveStats.total ? (liveStats.live / liveStats.total) * 100 : 0}%` }} />
                                        <div className="h-full bg-amber-400/80" style={{ width: `${liveStats.total ? (liveStats.prep / liveStats.total) * 100 : 0}%` }} />
                                    </div>
                                    <p className="text-[10px] text-slate-500">
                                        {liveStats.live} no jogo + {liveStats.prep} em preparação + {liveStats.planned} planejados
                                    </p>
                                </div>
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-300">Fotos</span>
                                        <span className="font-mono font-bold text-amber-300">
                                            {stats.custom}/{stats.total}
                                        </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-900/90 border border-white/[0.08] overflow-hidden" aria-hidden="true">
                                        <div className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-300" style={{ width: `${stats.pct}%` }} />
                                    </div>
                                </div>
                                <div className="text-[11px] text-slate-400 text-right">
                                    Exibindo <strong className="text-sky-300 font-mono">{fmtNum(stats.visible)}</strong>
                                </div>
                            </div>
                        </div>

                        {/* Barra de Filtros & Seleção (com LiquidSelect!) */}
                        <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <input
                                    type="text"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    placeholder="Buscar peixe..."
                                    className="liquid-input sm:hidden w-full rounded-xl px-3 py-2 text-xs"
                                />

                                <LiquidSelect
                                    value={areaFilter}
                                    onChange={setAreaFilter}
                                    options={areaFilterOptions}
                                    className="min-w-[185px]"
                                    buttonClassName="rounded-xl px-3.5 py-2 text-xs font-medium"
                                />

                                <LiquidSelect
                                    value={statusFilter}
                                    onChange={setStatusFilter}
                                    options={statusFilterOptions}
                                    className="min-w-[190px]"
                                    buttonClassName="rounded-xl px-3.5 py-2 text-xs font-medium"
                                />

                                <LiquidSelect
                                    value={rarityFilter}
                                    onChange={setRarityFilter}
                                    options={rarityFilterOptions}
                                    className="min-w-[195px]"
                                    buttonClassName="rounded-xl px-3.5 py-2 text-xs font-medium"
                                />

                                <LiquidSelect
                                    value={themeFilter}
                                    onChange={setThemeFilter}
                                    options={themeFilterOptions}
                                    className="min-w-[160px]"
                                    buttonClassName="rounded-xl px-3.5 py-2 text-xs font-medium"
                                />

                                {hasFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="liquid-btn liquid-btn-ghost px-3 py-2 rounded-xl text-xs font-semibold text-sky-300 cursor-pointer"
                                    >
                                        Limpar filtros
                                    </button>
                                )}
                            </div>

                            {/* Peixe selecionado para Ctrl+V */}
                            {selectedFishInfo && (
                                <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-xs text-sky-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                                    <span>
                                        Selecionado:{' '}
                                        <strong className="text-white">{selectedFishInfo.fish.nameEN}</strong> • Dê{' '}
                                        <kbd className="px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-sky-400/35 text-sky-300 font-mono text-[10px]">
                                            Ctrl+V
                                        </kbd>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => handleOpenModal(selectedTarget.areaId, selectedTarget.slot)}
                                        className="liquid-btn liquid-btn-primary px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer"
                                    >
                                        Editar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            downloadMarkdown(
                                                `peixe-${slugify(selectedFishInfo.fish.nameEN)}`,
                                                fishToMarkdown(withAreaMeta(selectedFishInfo.area), selectedFishInfo.fish)
                                            )
                                        }
                                        className="liquid-btn liquid-btn-emerald px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer"
                                    >
                                        .md
                                    </button>
                                    {selectedFishInfo.fish.customImg && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRevertProcedural(selectedTarget.areaId, selectedTarget.slot)
                                            }
                                            className="liquid-btn px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-200 font-semibold text-[11px] cursor-pointer"
                                        >
                                            Remover
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Listagem das Áreas */}
                    {filteredAreas.length === 0 ? (
                        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-12 text-center space-y-3">
                            <p className="text-base font-bold text-white">
                                Nenhuma criatura encontrada com os filtros atuais
                            </p>
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-xs font-bold text-slate-950 cursor-pointer"
                            >
                                Limpar Filtros
                            </button>
                        </div>
                    ) : viewMode === 'wiki' ? (
                        filteredAreas.map(area => {
                            const areaTheme = AREA_THEMES[(area.id - 1) % AREA_THEMES.length];
                            const aInfo = areaInfo(area.id, catalogData);
                            const areaCustomCount = aInfo.liveCount;
                            const areaPct = aInfo.total > 0 ? Math.round((aInfo.liveCount / aInfo.total) * 100) : 0;
                            const areaDone = aInfo.total > 0 && aInfo.liveCount === aInfo.total;

                            return (
                                <section
                                    key={area.id}
                                    id={`area-section-${area.id}`}
                                    className="liquid-surface rounded-3xl p-3.5 sm:p-4 scroll-mt-20"
                                >
                                    <div className="flex flex-col md:flex-row gap-3.5">
                                        {/* Card da Área à esquerda (igual ao print) */}
                                        <div
                                            className="w-full md:w-44 lg:w-48 shrink-0 rounded-xl border-[2.5px] border-[#090d16] p-3 flex flex-col items-center justify-between text-center shadow-md"
                                            style={{
                                                background: `linear-gradient(180deg, ${areaTheme[0]} 0%, ${areaTheme[1]} 100%)`,
                                            }}
                                        >
                                            <span className="bg-[#111827]/85 text-white font-roblox text-xs font-bold px-3.5 py-0.5 rounded-md border-2 border-black shadow">
                                                {String(area.id).padStart(2, '0')}
                                            </span>

                                            <div className="mt-1.5">
                                                <h2 className="font-roblox text-sm sm:text-base font-bold text-white roblox-text-stroke-sm leading-tight">
                                                    {area.nameEN}
                                                </h2>
                                                <p className="text-[10px] font-bold text-slate-900/80 leading-tight mt-0.5">
                                                    {area.namePT}
                                                </p>
                                            </div>

                                            <div className="w-24 h-24 my-1 flex items-center justify-center">
                                                <RobloxAssetImg
                                                    assetId={INDEX_AREAS_DATA[area.id - 1]?.assetId}
                                                    alt={area.nameEN}
                                                    className="w-full h-full object-contain drop-shadow-[0_4px_5px_rgba(0,0,0,0.35)]"
                                                    fallback={
                                                        <AreaBiomeCanvas
                                                            areaId={area.id}
                                                            className="w-24 h-24 drop-shadow-[0_4px_5px_rgba(0,0,0,0.35)]"
                                                        />
                                                    }
                                                />
                                            </div>

                                            <div className="font-roblox text-sm font-bold text-white roblox-text-stroke-sm flex items-center gap-1">
                                                {areaDone && <span className="text-lime-300">✔</span>}
                                                <span>({areaPct}%)</span>
                                            </div>
                                        </div>

                                        {/* Grid de Cards dos Peixes + Barra Dourada da Área + Botão Adicionar Peixe */}
                                        <div className="flex-1 flex flex-col justify-between gap-3 min-w-0">
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                {area.matchingFish.map(fish => (
                                                    <WikiFishCard
                                                        key={fish.slot}
                                                        areaId={area.id}
                                                        fish={fish}
                                                        large={!sidebarVisible}
                                                        isSelected={isSelected(area.id, fish.slot)}
                                                        onSelect={handleSelectFish}
                                                        onOpenModal={handleOpenModal}
                                                        onOpenSheet={openSheet}
                                                        onDropFile={processImageFileForSlot}
                                                        onHoverChange={handleHoverChange}
                                                    />
                                                ))}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 roblox-progress-track rounded-lg h-7 relative overflow-hidden flex items-center justify-center">
                                                    <div
                                                        className="roblox-gold-fill absolute left-0 top-0 bottom-0 transition-all duration-300"
                                                        style={{ width: `${areaPct}%` }}
                                                    />
                                                    <span className="relative z-10 font-roblox text-xs font-bold text-white roblox-text-stroke-sm">
                                                        {areaCustomCount}/{area.fish.length} no jogo • {aInfo.status.label.replace(/ \(.*\)$/, '')}
                                                    </span>
                                                </div>
                                                <TrophyIcon active={areaDone} />
                                                <button
                                                    type="button"
                                                    onClick={() => setAddFishAreaId(area.id)}
                                                    className="liquid-btn liquid-btn-emerald px-3 h-7 rounded-xl text-[11px] font-bold cursor-pointer shrink-0"
                                                    title="Adicionar mais um peixe nesta área"
                                                >
                                                    + Peixe
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        downloadMarkdown(
                                                            `area-${String(area.id).padStart(2, '0')}-${slugify(area.nameEN)}`,
                                                            fishAreaToMarkdown(area, area.matchingFish)
                                                        )
                                                    }
                                                    className="liquid-btn liquid-btn-ghost px-3 h-7 rounded-xl text-[11px] font-bold cursor-pointer shrink-0"
                                                    title="Exportar os peixes desta área em .md"
                                                >
                                                    .md
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openDataEditor('indexAreas', area.id)}
                                                    className="liquid-btn liquid-btn-ghost px-2.5 h-7 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 text-amber-300"
                                                    title="Editar nome e subtítulo da área"
                                                >
                                                    ✎
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </section>
                            );
                        })
                    ) : (
                        /* Modo Tabela para edição rápida de textos */
                        filteredAreas.map(area => (
                            <section
                                key={area.id}
                                id={`area-section-${area.id}`}
                                className="bg-slate-900/75 border border-slate-800 rounded-2xl overflow-hidden shadow-xl scroll-mt-20"
                            >
                                <div className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <span className="text-xs font-mono font-extrabold px-2.5 py-1 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40">
                                            ÁREA {String(area.id).padStart(2, '0')}
                                        </span>
                                        <h2 className="text-base font-extrabold text-white">{area.nameEN}</h2>
                                        <span className="text-xs text-slate-400">({area.namePT})</span>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-[11px] font-mono text-slate-400">
                                            {area.matchingFish.length} criaturas
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                downloadMarkdown(
                                                    `area-${String(area.id).padStart(2, '0')}-${slugify(area.nameEN)}`,
                                                    fishAreaToMarkdown(area, area.matchingFish)
                                                )
                                            }
                                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-emerald-300 text-[11px] font-bold cursor-pointer"
                                        >
                                            Exportar .md
                                        </button>
                                        <EditDataButton dataset="indexAreas" rowKey={area.id} compact className="!p-1.5 !rounded-lg" label="Editar área" />
                                        <button
                                            type="button"
                                            onClick={() => setAddFishAreaId(area.id)}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                                        >
                                            + Adicionar Peixe
                                        </button>
                                    </div>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                <th className="py-2.5 px-3 text-center w-14">Slot</th>
                                                <th className="py-2.5 px-3 w-20">Preview</th>
                                                <th className="py-2.5 px-3">Nome (PT / EN)</th>
                                                <th className="py-2.5 px-3">Raridade & Tema</th>
                                                <th className="py-2.5 px-3">Guia de Modelagem 3D</th>
                                                <th className="py-2.5 px-3 text-right w-24">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {area.matchingFish.map(fish => {
                                                const selected = isSelected(area.id, fish.slot);
                                                return (
                                                    <tr
                                                        key={fish.slot}
                                                        onClick={() => handleSelectFish(area.id, fish.slot)}
                                                        className={`border-b border-slate-800/60 hover:bg-slate-800/40 transition cursor-pointer ${
                                                            selected ? 'fish-row-selected' : ''
                                                        }`}
                                                    >
                                                        <td className="py-2.5 px-3 text-center font-mono text-xs font-bold text-slate-400">
                                                            #{fish.slot}
                                                        </td>
                                                        <td className="py-2.5 px-3">
                                                            <TablePreviewBox
                                                                areaId={area.id}
                                                                fish={fish}
                                                                isSelected={selected}
                                                                onSelect={handleSelectFish}
                                                                onOpenModal={handleOpenModal}
                                                                onDropFile={processImageFileForSlot}
                                                                onHoverChange={handleHoverChange}
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-3 min-w-[180px]">
                                                            <EditableText
                                                                value={fish.namePT}
                                                                field="namePT"
                                                                areaId={area.id}
                                                                slot={fish.slot}
                                                                className="text-sm font-bold text-white"
                                                                onSave={handleFieldChange}
                                                            />
                                                            <EditableText
                                                                value={fish.nameEN}
                                                                field="nameEN"
                                                                areaId={area.id}
                                                                slot={fish.slot}
                                                                className="text-xs font-mono text-slate-400 mt-0.5"
                                                                onSave={handleFieldChange}
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                                            <div className="flex flex-col gap-1.5 items-start">
                                                                <LiquidSelect
                                                                    value={fish.rarity}
                                                                    onChange={val =>
                                                                        handleFieldChange(
                                                                            area.id,
                                                                            fish.slot,
                                                                            'rarity',
                                                                            val
                                                                        )
                                                                    }
                                                                    options={tableRarityOptions}
                                                                    className="w-36"
                                                                    buttonClassName="rounded-lg px-2.5 py-1 text-[11px] font-bold"
                                                                />
                                                                <LiquidSelect
                                                                    value={fish.theme}
                                                                    onChange={val =>
                                                                        handleFieldChange(
                                                                            area.id,
                                                                            fish.slot,
                                                                            'theme',
                                                                            val
                                                                        )
                                                                    }
                                                                    options={tableThemeOptions}
                                                                    className="w-36"
                                                                    buttonClassName="rounded-lg px-2.5 py-1 text-[11px] font-medium"
                                                                />
                                                            </div>
                                                        </td>
                                                        <td className="py-2.5 px-3 min-w-[280px]">
                                                            <EditableText
                                                                value={fish.desc}
                                                                field="desc"
                                                                areaId={area.id}
                                                                slot={fish.slot}
                                                                multiline
                                                                className="text-xs text-slate-300 leading-relaxed"
                                                                onSave={handleFieldChange}
                                                            />
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                                            <button
                                                                type="button"
                                                                onClick={e => {
                                                                    e.stopPropagation();
                                                                    handleSelectFish(area.id, fish.slot);
                                                                    handleOpenModal(area.id, fish.slot);
                                                                }}
                                                                className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs font-semibold text-sky-300 cursor-pointer"
                                                            >
                                                                3D / Foto
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                        ))
                    )}
                </main>
            </div>

            {sheetInfo && (
                <FishSheet
                    area={sheetInfo.area}
                    fish={sheetInfo.fish}
                    index={Math.max(0, sheetIndex)}
                    total={sheetOrder.length}
                    onClose={closeSheet}
                    onPrev={sheetIndex > 0 ? () => stepSheet(-1) : null}
                    onNext={sheetIndex >= 0 && sheetIndex < sheetOrder.length - 1 ? () => stepSheet(1) : null}
                    onEdit={() => {
                        const t = sheetTarget;
                        setSheetTarget(null);
                        setModalTarget(t);
                    }}
                />
            )}

            <PhotoModal
                targetInfo={modalFishInfo}
                onClose={() => setModalTarget(null)}
                onSaveFishDetails={handleSaveFishDetails}
                onUpdateOverride={handleUpdate3DOverride}
                onClearOverrides={handleClear3DOverrides}
                onUploadFile={processImageFileForSlot}
                onApplyUrl={handleApplyUrl}
                onRevertProcedural={handleRevertProcedural}
                onDeleteFish={handleDeleteFish}
            />
            <AddFishModal
                area={addFishArea}
                nextSlot={nextSlotForAddArea}
                onClose={() => setAddFishAreaId(null)}
                onCreateFish={handleCreateFish}
            />
            <SqlModal isOpen={sqlModalOpen} onClose={() => setSqlModalOpen(false)} onCopyToast={showToast} />
            <BucketSyncModal
                isOpen={bucketModalOpen}
                onClose={() => setBucketModalOpen(false)}
                running={bucketSyncRunning}
                progress={bucketProgress}
                onSyncCustom={() => runSyncToBucket(false)}
                onSyncAll176={() => runSyncToBucket(true)}
            />
            <ConfirmResetModal
                isOpen={resetModalOpen}
                onCancel={() => setResetModalOpen(false)}
                onConfirm={handleConfirmReset}
            />
            <ToastContainer toasts={toasts} />
        </div>
    );
}
