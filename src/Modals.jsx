import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    extractFishPalette,
    FishCanvas,
    RARITIES,
    RARITY_EN,
    RARITY_TEXT_COLORS,
    THEMES,
} from './fishEngine';
import { LiquidSelect } from './LiquidSelect';
import SUPABASE_SQL_SCHEMA from '../supabase_schema.sql?raw';
import { INDEX_AREAS_DATA } from './data/gameDocsData';
import { downloadMarkdown, fishToMarkdown, slugify } from './utils/exportMarkdown';
import { FastImg } from './components/FastImg';

const ARCHETYPES = [
    ['auto', 'Automático (IA)'],
    ['fish', 'Peixe Clássico'],
    ['cube', 'Cubo / Baiacu'],
    ['shark', 'Tubarão / Megalodon'],
    ['whale', 'Baleia / Colosso'],
    ['octopus', 'Polvo / Lula / Kraken'],
    ['ray', 'Arraia / Jamanta'],
    ['turtle', 'Tartaruga / Casco'],
    ['dino', 'Dinossauro / Réptil'],
    ['serpent', 'Dragão / Serpente'],
    ['crab', 'Caranguejo / Trilobita'],
    ['jellyfish', 'Água-Viva'],
    ['shell', 'Concha / Amonite'],
    ['seahorse', 'Cavalo-Marinho'],
    ['deity', 'Divindade / Alado'],
];

const ARCHETYPE_OPTIONS = ARCHETYPES.map(([val, label]) => ({ value: val, label }));
const THEME_OPTIONS = THEMES.map(t => ({ value: t, label: t }));
const RARITY_OPTIONS = RARITIES.map(r => ({
    value: r,
    label: `${RARITY_EN[r]} (${r})`,
    dotColor: RARITY_TEXT_COLORS[r] || '#cbd5e1',
}));

function CloseButton({ onClick, disabled = false }) {
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            className="liquid-btn liquid-btn-ghost w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-white cursor-pointer disabled:opacity-40"
            aria-label="Fechar"
        >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    );
}

export function PhotoModal({
    targetInfo,
    onClose,
    onSaveFishDetails,
    onUpdateOverride,
    onClearOverrides,
    onUploadFile,
    onApplyUrl,
    onRevertProcedural,
    onDeleteFish,
}) {
    const [urlInput, setUrlInput] = useState('');
    const [nameEN, setNameEN] = useState('');
    const [namePT, setNamePT] = useState('');
    const [rarity, setRarity] = useState('Comum');
    const [theme, setTheme] = useState('Real');
    const [desc, setDesc] = useState('');
    const [imgFailed, setImgFailed] = useState(false);
    const canvasDownloadRef = useRef(null);

    useEffect(() => {
        if (!targetInfo) return;
        const { fish } = targetInfo;
        const isInternal =
            !fish.customImg ||
            fish.customImg.startsWith('data:') ||
            fish.customImg.includes('/storage/v1/object/') ||
            fish.customImg.includes('/api/image');
        setUrlInput(isInternal ? '' : fish.customImg);
        setNameEN(fish.nameEN || '');
        setNamePT(fish.namePT || '');
        setRarity(fish.rarity || 'Comum');
        setTheme(fish.theme || 'Real');
        setDesc(fish.desc || '');
        setImgFailed(false);
    }, [targetInfo?.area?.id, targetInfo?.fish?.slot, targetInfo?.fish?.customImg]);

    if (!targetInfo) return null;
    const { area, fish } = targetInfo;
    const palette = extractFishPalette(fish);
    const color1 = fish.overrideColor1 || palette[0];
    const color2 = fish.overrideColor2 || palette[1];
    const hasCustom = Boolean(fish.customImg && fish.customImg.trim()) && !imgFailed;

    const handleDownloadPng = () => {
        const modalCanvas = canvasDownloadRef.current?.querySelector('canvas');
        if (!modalCanvas) return;
        const link = document.createElement('a');
        link.download = `${(nameEN || fish.nameEN).replace(/\s+/g, '_')}.png`;
        link.href = modalCanvas.toDataURL('image/png');
        link.click();
    };

    const handleSaveMetadata = () => {
        onSaveFishDetails(area.id, fish.slot, {
            nameEN: nameEN.trim() || fish.nameEN,
            namePT: namePT.trim() || fish.namePT,
            rarity,
            theme,
            desc: desc.trim(),
        });
    };

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center liquid-backdrop-in p-4 overflow-y-auto"
            onClick={onClose}
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-5 my-auto"
            >
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                                {fish.nameEN}{' '}
                                <span className="text-slate-400 font-medium text-sm">({fish.namePT})</span>
                            </h3>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Área {String(area.id).padStart(2, '0')} ({area.nameEN}) • Slot #{fish.slot}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                const meta = INDEX_AREAS_DATA.find(a => a.order === area.id);
                                const areaInfo = meta ? { ...area, nameEN: meta.name, namePT: meta.namePT || area.namePT } : area;
                                downloadMarkdown(`peixe-${slugify(fish.nameEN)}`, fishToMarkdown(areaInfo, fish));
                            }}
                            className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-300 cursor-pointer"
                            title="Exportar ficha deste peixe em Markdown"
                        >
                            Exportar .md
                        </button>
                        <CloseButton onClick={onClose} />
                    </div>
                </div>

                {/* Preview + Dados do Peixe */}
                <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-4">
                    <div className="relative flex flex-col items-center justify-center stud-backdrop rounded-2xl border border-white/10 p-3.5 shadow-inner overflow-hidden">
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-400/5 via-transparent to-indigo-500/5" />
                        <div ref={canvasDownloadRef} className="relative w-36 h-36 flex items-center justify-center">
                            {hasCustom ? (
                                <FastImg
                                    src={fish.customImg}
                                    width={192}
                                    eager
                                    alt={fish.nameEN}
                                    className="w-full h-full object-contain rounded-xl drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)] transition-transform duration-300 hover:scale-105"
                                    onError={() => setImgFailed(true)}
                                />
                            ) : (
                                <FishCanvas
                                    fish={fish}
                                    width={200}
                                    height={200}
                                    className="w-36 h-36 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
                                />
                            )}
                        </div>
                        <span className="relative mt-2.5 text-[10px] font-mono px-2.5 py-1 rounded-lg bg-slate-950/80 text-sky-300 border border-sky-400/25 text-center break-all shadow-sm">
                            {hasCustom
                                ? `${(nameEN || fish.nameEN).replace(/[^a-zA-Z0-9_-]+/g, '_')}.png`
                                : 'Render 3D Stud (Ctrl+V)'}
                        </span>
                    </div>

                    {/* Campos editáveis salvos no Supabase (public.fishes) */}
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                    Nome em Inglês (Bucket)
                                </label>
                                <input
                                    type="text"
                                    value={nameEN}
                                    onChange={e => setNameEN(e.target.value)}
                                    className="liquid-input w-full rounded-xl px-3 py-2 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                    Nome em Português
                                </label>
                                <input
                                    type="text"
                                    value={namePT}
                                    onChange={e => setNamePT(e.target.value)}
                                    className="liquid-input w-full rounded-xl px-3 py-2 text-xs"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-medium text-slate-400 mb-1">Raridade</label>
                                <LiquidSelect
                                    value={rarity}
                                    onChange={setRarity}
                                    options={RARITY_OPTIONS}
                                    buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-400 mb-1">Tema</label>
                                <LiquidSelect
                                    value={theme}
                                    onChange={setTheme}
                                    options={THEME_OPTIONS}
                                    buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[11px] font-medium text-slate-400 mb-1">
                                Descrição / Guia 3D
                            </label>
                            <textarea
                                rows={3}
                                value={desc}
                                onChange={e => setDesc(e.target.value)}
                                className="liquid-input w-full rounded-xl px-3 py-2 text-xs leading-relaxed resize-none"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleSaveMetadata}
                            className="liquid-btn liquid-btn-emerald w-full py-2.5 rounded-xl text-xs font-bold tracking-wide cursor-pointer"
                        >
                            Salvar Informações no Supabase
                        </button>
                    </div>
                </div>

                {/* Customizador Procedural 3D Stud */}
                <div className="liquid-surface rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                            Ajustar Modelo 3D Stud Procedural
                        </span>
                        <button
                            type="button"
                            onClick={() => onClearOverrides(area.id, fish.slot)}
                            className="text-[11px] text-slate-400 hover:text-sky-300 transition-colors cursor-pointer"
                        >
                            Auto-detectar da descrição
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                            <label className="block text-[11px] font-medium text-slate-400 mb-1">Silhueta</label>
                            <LiquidSelect
                                value={fish.overrideArchetype || 'auto'}
                                onChange={val => onUpdateOverride(area.id, fish.slot, { overrideArchetype: val })}
                                options={ARCHETYPE_OPTIONS}
                                buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cor Principal</label>
                            <label className="liquid-input flex items-center gap-2 rounded-xl px-2.5 py-1.5 cursor-pointer">
                                <input
                                    type="color"
                                    value={color1}
                                    onChange={e =>
                                        onUpdateOverride(area.id, fish.slot, {
                                            overrideColor1: e.target.value,
                                            overrideColor2: fish.overrideColor2 || color2,
                                        })
                                    }
                                    className="w-6 h-6 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                                />
                                <span className="text-[11px] font-mono text-slate-200">{color1.toUpperCase()}</span>
                            </label>
                        </div>
                        <div>
                            <label className="block text-[11px] font-medium text-slate-400 mb-1">Cor Secundária</label>
                            <label className="liquid-input flex items-center gap-2 rounded-xl px-2.5 py-1.5 cursor-pointer">
                                <input
                                    type="color"
                                    value={color2}
                                    onChange={e =>
                                        onUpdateOverride(area.id, fish.slot, {
                                            overrideColor2: e.target.value,
                                            overrideColor1: fish.overrideColor1 || color1,
                                        })
                                    }
                                    className="w-6 h-6 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                                />
                                <span className="text-[11px] font-mono text-slate-200">{color2.toUpperCase()}</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* Upload & URL */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="liquid-btn liquid-btn-primary flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs cursor-pointer">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span>Upload Print Local...</span>
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                                const file = e.target.files?.[0];
                                if (file) onUploadFile(file, area.id, fish.slot);
                                e.target.value = '';
                            }}
                        />
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={urlInput}
                            onChange={e => setUrlInput(e.target.value)}
                            placeholder="Ou colar URL https://..."
                            className="liquid-input flex-1 min-w-0 rounded-xl px-3 py-2 text-xs placeholder-slate-500"
                        />
                        <button
                            type="button"
                            onClick={() => onApplyUrl(area.id, fish.slot, urlInput.trim())}
                            className="liquid-btn liquid-btn-ghost text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                        >
                            URL
                        </button>
                    </div>
                </div>

                {/* Rodapé */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onRevertProcedural(area.id, fish.slot)}
                            className="px-2.5 py-1.5 rounded-lg text-xs text-amber-300 hover:text-amber-200 hover:bg-amber-500/10 font-semibold cursor-pointer transition-colors"
                        >
                            Remover Foto
                        </button>
                        {(fish.isCustom || Number(fish.slot) > 8) && (
                            <button
                                type="button"
                                onClick={() => onDeleteFish(area.id, fish.slot)}
                                className="px-2.5 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 font-semibold cursor-pointer transition-colors"
                            >
                                Excluir Peixe
                            </button>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        {!hasCustom && (
                            <button
                                type="button"
                                onClick={handleDownloadPng}
                                className="liquid-btn liquid-btn-primary text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
                            >
                                Baixar PNG
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="liquid-btn liquid-btn-ghost text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                        >
                            Fechar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    , document.body);
}

export function AddFishModal({ area, nextSlot, onClose, onCreateFish }) {
    const [slot, setSlot] = useState(nextSlot || '09');
    const [nameEN, setNameEN] = useState('');
    const [namePT, setNamePT] = useState('');
    const [rarity, setRarity] = useState('Comum');
    const [theme, setTheme] = useState('Real');
    const [desc, setDesc] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!area) return;
        setSlot(nextSlot || '09');
        setNameEN('');
        setNamePT('');
        setRarity('Comum');
        setTheme('Real');
        setDesc('');
        setImageFile(null);
        setPreviewUrl('');
        setSaving(false);
    }, [area?.id, nextSlot]);

    useEffect(() => {
        if (!area) return;
        const onModalPaste = e => {
            const items = e.clipboardData?.items;
            const files = e.clipboardData?.files;
            let file = null;
            if (files && files.length) {
                for (const f of files) {
                    if (f.type && f.type.startsWith('image/')) {
                        file = f;
                        break;
                    }
                }
            }
            if (!file && items) {
                for (const it of items) {
                    if (it.type && it.type.startsWith('image/')) {
                        file = it.getAsFile();
                        if (file) break;
                    }
                }
            }
            if (file) {
                e.preventDefault();
                e.stopPropagation();
                setImageFile(file);
                setPreviewUrl(URL.createObjectURL(file));
            }
        };
        window.addEventListener('paste', onModalPaste, true);
        return () => window.removeEventListener('paste', onModalPaste, true);
    }, [area]);

    if (!area) return null;

    const handleSubmit = async e => {
        e.preventDefault();
        if (!nameEN.trim() && !namePT.trim()) return;
        setSaving(true);
        try {
            await onCreateFish(area.id, {
                slot: slot.trim() || nextSlot,
                nameEN: nameEN.trim() || namePT.trim(),
                namePT: namePT.trim() || nameEN.trim(),
                rarity,
                theme,
                desc: desc.trim() || 'Criatura adicionada manualmente na Wiki.',
                imageFile,
            });
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center liquid-backdrop-in p-4 overflow-y-auto"
            onClick={onClose}
        >
            <form
                onSubmit={handleSubmit}
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 my-auto"
            >
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                            Adicionar Novo Peixe
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Área {String(area.id).padStart(2, '0')} — {area.nameEN} ({area.namePT})
                        </p>
                    </div>
                    <CloseButton onClick={onClose} />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                    <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">Slot</label>
                        <input
                            type="text"
                            value={slot}
                            onChange={e => setSlot(e.target.value)}
                            className="liquid-input w-full rounded-xl px-3 py-2 text-xs font-mono"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                            Nome em Inglês * (nome do arquivo no Bucket)
                        </label>
                        <input
                            type="text"
                            required
                            autoFocus
                            value={nameEN}
                            onChange={e => setNameEN(e.target.value)}
                            placeholder="Ex: Golden Seahorse"
                            className="liquid-input w-full rounded-xl px-3 py-2 text-xs placeholder-slate-500"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">Nome em Português</label>
                        <input
                            type="text"
                            value={namePT}
                            onChange={e => setNamePT(e.target.value)}
                            placeholder="Ex: Cavalo-Marinho"
                            className="liquid-input w-full rounded-xl px-3 py-2 text-xs placeholder-slate-500"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">Raridade</label>
                        <LiquidSelect
                            value={rarity}
                            onChange={setRarity}
                            options={RARITY_OPTIONS}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">Tema</label>
                        <LiquidSelect
                            value={theme}
                            onChange={setTheme}
                            options={THEME_OPTIONS}
                            buttonClassName="rounded-xl px-3 py-2 text-xs font-medium"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">Descrição / Guia 3D</label>
                    <textarea
                        rows={2}
                        value={desc}
                        onChange={e => setDesc(e.target.value)}
                        placeholder="Descrição ou detalhes do peixe..."
                        className="liquid-input w-full rounded-xl px-3 py-2 text-xs placeholder-slate-500 resize-none"
                    />
                </div>

                {/* Área opcional para já colar ou enviar imagem */}
                <div className="stud-backdrop border border-dashed border-sky-400/35 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-slate-950/80 border border-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                            {previewUrl ? (
                                <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
                            ) : (
                                <span className="text-[10px] font-mono text-slate-500">Sem foto</span>
                            )}
                        </div>
                        <div className="text-xs text-slate-300">
                            <p className="font-semibold text-white">Imagem (opcional)</p>
                            <p className="text-[11px] text-slate-400">
                                Dê{' '}
                                <kbd className="px-1.5 py-0.5 rounded-md bg-slate-800/90 border border-white/10 text-sky-300 font-mono">
                                    Ctrl+V
                                </kbd>{' '}
                                aqui ou faça upload.
                            </p>
                        </div>
                    </div>
                    <label className="liquid-btn liquid-btn-primary px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0">
                        Escolher
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                                const f = e.target.files?.[0];
                                if (f) {
                                    setImageFile(f);
                                    setPreviewUrl(URL.createObjectURL(f));
                                }
                            }}
                        />
                    </label>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
                    <button
                        type="button"
                        onClick={onClose}
                        className="liquid-btn liquid-btn-ghost px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="liquid-btn liquid-btn-emerald px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                        {saving ? 'Salvando...' : 'Adicionar Peixe'}
                    </button>
                </div>
            </form>
        </div>
    , document.body);
}

export function SqlModal({ isOpen, onClose, onCopyToast }) {
    if (!isOpen) return null;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
            onCopyToast('SQL copiado! Cole no SQL Editor do Supabase e clique em Run.', 'success');
        } catch {
            onCopyToast('Selecione o SQL e copie com Ctrl+C.', 'info');
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center liquid-backdrop-in p-4 overflow-y-auto"
            onClick={onClose}
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in rounded-3xl max-w-2xl w-full p-5 sm:p-6 space-y-4 my-auto"
            >
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                            SQL Editor — Supabase
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Cole este SQL no <strong>SQL Editor</strong> do seu projeto Supabase e clique em{' '}
                            <strong>Run</strong>.
                        </p>
                    </div>
                    <CloseButton onClick={onClose} />
                </div>
                <pre className="liquid-input rounded-2xl p-3.5 text-[11px] font-mono text-emerald-200 overflow-auto max-h-80 select-all whitespace-pre">
                    {SUPABASE_SQL_SCHEMA}
                </pre>
                <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">
                        Também disponível em <code className="text-sky-300">supabase_schema.sql</code>
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                const blob = new Blob([SUPABASE_SQL_SCHEMA], { type: 'text/sql;charset=utf-8;' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = 'supabase_schema.sql';
                                a.click();
                                setTimeout(() => URL.revokeObjectURL(url), 1000);
                            }}
                            className="liquid-btn liquid-btn-ghost px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Baixar .sql
                        </button>
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="liquid-btn liquid-btn-emerald px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Copiar SQL
                        </button>
                    </div>
                </div>
            </div>
        </div>
    , document.body);
}

export function BucketSyncModal({ isOpen, onClose, running, progress, onSyncCustom, onSyncAll176 }) {
    if (!isOpen) return null;
    const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center liquid-backdrop-in p-4 overflow-y-auto"
            onClick={() => !running && onClose()}
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 my-auto"
            >
                <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                    <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                            Salvar Imagens no Bucket Supabase
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Bucket: <code className="text-sky-300">fish-images</code> (salvas com nome em inglês)
                        </p>
                    </div>
                    <CloseButton disabled={running} onClick={onClose} />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                    Todas as imagens coladas com <strong>Ctrl+V</strong> são salvas automaticamente no bucket{' '}
                    <code className="text-sky-300">fish-images</code> com o nome do peixe em inglês.
                </p>

                {progress.visible && (
                    <div className="liquid-surface rounded-2xl p-3 space-y-2">
                        <div className="flex justify-between text-[11px] text-slate-300">
                            <span>{progress.label}</span>
                            <span className="font-mono text-sky-300">
                                {progress.done} / {progress.total}
                            </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-950/90 overflow-hidden border border-white/10">
                            <div
                                className="h-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                    </div>
                )}

                <div className="flex flex-col gap-2.5 pt-1">
                    <button
                        type="button"
                        disabled={running}
                        onClick={onSyncCustom}
                        className="liquid-btn liquid-btn-primary w-full py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                        Enviar Fotos Customizadas / URLs Pendentes para o Bucket
                    </button>
                    <button
                        type="button"
                        disabled={running}
                        onClick={onSyncAll176}
                        className="liquid-btn liquid-btn-emerald w-full py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                        Salvar TODAS as Imagens do Catálogo no Bucket (inclui 3D Stud)
                    </button>
                </div>
            </div>
        </div>
    , document.body);
}

export function ConfirmResetModal({ isOpen, onCancel, onConfirm }) {
    if (!isOpen) return null;
    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center liquid-backdrop-in p-4"
            onClick={onCancel}
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in rounded-3xl max-w-sm w-full p-5 sm:p-6 space-y-4"
            >
                <h3 className="text-base font-extrabold text-white tracking-tight">
                    Resetar para o Catálogo Padrão?
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                    Isso restaurará as 22 áreas e 176 criaturas originais no Supabase, removendo imagens e peixes
                    adicionados manualmente.
                </p>
                <div className="flex justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="liquid-btn liquid-btn-ghost px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="liquid-btn liquid-btn-rose px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                        Sim, Resetar Tudo
                    </button>
                </div>
            </div>
        </div>
    , document.body);
}

export function ToastContainer({ toasts }) {
    const colorMap = {
        success: 'bg-emerald-950/85 border-emerald-400/35 text-emerald-100 shadow-emerald-950/50',
        warning: 'bg-amber-950/85 border-amber-400/35 text-amber-100 shadow-amber-950/50',
        info: 'bg-slate-900/85 border-sky-400/35 text-sky-100 shadow-sky-950/50',
    };
    const dotMap = {
        success: 'bg-emerald-400',
        warning: 'bg-amber-400',
        info: 'bg-sky-400',
    };
    return createPortal(
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 pointer-events-none">
            {toasts.map(t => (
                <div
                    key={t.id}
                    className={`liquid-toast-in pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border shadow-2xl text-xs font-semibold backdrop-blur-xl transition-all duration-300 ${
                        colorMap[t.type] || colorMap.info
                    } ${t.fading ? 'opacity-0 translate-y-2' : 'opacity-100'}`}
                >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dotMap[t.type] || dotMap.info}`} />
                    <span>{t.message}</span>
                </div>
            ))}
        </div>
    , document.body);
}
