import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Link2, Pencil, X } from 'lucide-react';
import { FishCanvas, RARITY_EN } from '../fishEngine';
import { MUTATIONS_DATA } from '../data/gameDocsData';
import {
    FISH_STATUS,
    findActiveFish,
    fishRealRate,
    fishRealSell,
    fishStatusOf,
    fmtMoney,
    fmtNum,
    rarityColor,
    zoneById,
    zoneStuds,
} from '../data/wikiMath';
import { FastImg } from './FastImg';

export function fishSlug(nameEN) {
    return String(nameEN || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

const SHOWCASE_MUTATIONS = ['Normal', 'Golden', 'Diamond', 'Cosmic'];

function Stat({ label, value, accent = 'text-white', small }) {
    return (
        <div className="bg-slate-950/60 border border-white/10 rounded-xl p-2.5 min-w-0">
            <div className="text-[10px] text-slate-400">{label}</div>
            <div className={`${small ? 'text-xs' : 'text-sm'} font-bold font-mono ${accent} break-words`}>{value}</div>
        </div>
    );
}

/** Ficha do peixe para o jogador (janela no computador, tela cheia no celular). */
export function FishSheet({ area, fish, index, total, onClose, onPrev, onNext, onEdit }) {
    const closeRef = useRef(null);

    useEffect(() => {
        closeRef.current?.focus();
        const onKey = e => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowLeft' && onPrev) onPrev();
            else if (e.key === 'ArrowRight' && onNext) onNext();
        };
        window.addEventListener('keydown', onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [onClose, onNext, onPrev]);

    if (!fish) return null;
    const rarityEN = RARITY_EN[fish.rarity] || fish.rarity;
    const color = rarityColor(rarityEN, '#38bdf8');
    const statusKey = fishStatusOf(area?.id, fish.nameEN);
    const status = FISH_STATUS[statusKey];
    const live = statusKey === 'live' ? findActiveFish(fish.nameEN) : null;
    const zones = (live?.regions || []).map(zoneById).filter(Boolean);
    const depthFrom = zones.length ? Math.min(...zones.map(z => zoneStuds(z).from)) : null;
    const depthTo = zones.length ? Math.max(...zones.map(z => zoneStuds(z).to)) : null;
    const showcase = SHOWCASE_MUTATIONS.map(k => MUTATIONS_DATA.find(m => m.key === k)).filter(Boolean);
    const hasImg = Boolean(fish.customImg && fish.customImg.trim());
    const shareUrl = `${window.location.origin}/wiki/fish/${fishSlug(fish.nameEN)}`;

    return createPortal(
        <div
            className="fixed inset-0 z-[70] flex items-stretch sm:items-center justify-center sm:p-4 liquid-backdrop-in"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="fish-sheet-title"
        >
            <div
                onClick={e => e.stopPropagation()}
                className="liquid-glass-panel liquid-modal-in relative w-full sm:max-w-3xl sm:rounded-3xl overflow-y-auto max-h-screen sm:max-h-[92vh]"
            >
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-[#0b1326]/90 backdrop-blur">
                    <div className="flex items-center gap-1.5">
                        <button type="button" onClick={onPrev} disabled={!onPrev} aria-label="Peixe anterior" className="liquid-btn liquid-btn-ghost p-2 rounded-xl disabled:opacity-30 cursor-pointer">
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {index + 1} / {total}
                        </span>
                        <button type="button" onClick={onNext} disabled={!onNext} aria-label="Próximo peixe" className="liquid-btn liquid-btn-ghost p-2 rounded-xl disabled:opacity-30 cursor-pointer">
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => navigator.clipboard?.writeText(shareUrl)}
                            className="liquid-btn liquid-btn-ghost px-2.5 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            title={shareUrl}
                        >
                            <Link2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Copiar link</span>
                        </button>
                        {onEdit && (
                            <button type="button" onClick={onEdit} className="liquid-btn liquid-btn-ghost px-2.5 py-2 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                                <Pencil className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Editar</span>
                            </button>
                        )}
                        <button ref={closeRef} type="button" onClick={onClose} aria-label="Fechar ficha (Esc)" className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-[240px_1fr] gap-5">
                    <div
                        className="rounded-2xl border border-white/15 aspect-square flex items-center justify-center p-4 shadow-inner"
                        style={{ background: `radial-gradient(circle at 50% 40%, ${color}55 0%, ${color}18 55%, #0b1326 100%)` }}
                    >
                        {hasImg ? (
                            <FastImg src={fish.customImg} width={240} eager alt={fish.nameEN} className="max-w-full max-h-full object-contain rounded-xl drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]" />
                        ) : (
                            <FishCanvas fish={fish} width={220} height={220} className="w-full h-full object-contain" />
                        )}
                    </div>

                    <div className="space-y-3 min-w-0">
                        <div>
                            <h2 id="fish-sheet-title" className="font-roblox text-2xl sm:text-3xl font-bold text-white leading-tight break-words">
                                {fish.nameEN}
                            </h2>
                            <p className="text-sm text-slate-300">{fish.namePT}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="px-2.5 py-1 rounded-full border" style={{ color, borderColor: `${color}66`, backgroundColor: `${color}1f` }}>
                                {rarityEN}
                            </span>
                            <span className="px-2.5 py-1 rounded-full border" style={{ color: status.color, borderColor: `${status.color}66`, backgroundColor: `${status.color}1a` }}>
                                {status.label}
                            </span>
                            <span className="px-2.5 py-1 rounded-full border border-white/15 text-slate-300">
                                Área {String(area?.id ?? '').padStart(2, '0')} • {area?.nameEN}
                            </span>
                        </div>

                        {live ? (
                            <>
                                <div className="grid grid-cols-2 gap-2">
                                    <Stat label="Renda real (aquário)" value={`${fmtMoney(fishRealRate(live))}/s`} accent="text-emerald-300" />
                                    <Stat label="Venda real" value={fmtMoney(fishRealSell(live))} accent="text-sky-300" />
                                    <Stat label="Peso (kg)" value={`${fmtNum(live.kg)} kg`} />
                                    <Stat label="Tamanho mín. – máx." value={`${fmtNum(live.minSize)} – ${fmtNum(live.maxSize)}`} />
                                    <Stat label="Zona de pesca" value={zones.map(z => z.name).join(', ') || '—'} small />
                                    <Stat
                                        label="Profundidade"
                                        value={depthFrom === null ? '—' : `${fmtNum(depthFrom)} a ${fmtNum(depthTo)} studs`}
                                        small
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400">Valores de um peixe de tamanho normal.</p>
                                <div className="rounded-xl border border-white/10 overflow-hidden">
                                    <table className="w-full text-xs">
                                        <thead className="bg-slate-950/70 text-slate-400 text-left">
                                            <tr>
                                                <th className="px-3 py-1.5">Mutação</th>
                                                <th className="px-3 py-1.5">Renda</th>
                                                <th className="px-3 py-1.5">Venda</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {showcase.map(m => (
                                                <tr key={m.key} className="border-t border-white/[0.06]">
                                                    <td className="px-3 py-1.5 font-semibold text-white">
                                                        {m.key} <span className="font-mono text-amber-300">{fmtNum(m.multiplier)}×</span>
                                                    </td>
                                                    <td className="px-3 py-1.5 font-mono text-emerald-300">{fmtMoney(fishRealRate(live) * m.multiplier)}/s</td>
                                                    <td className="px-3 py-1.5 font-mono text-sky-300">{fmtMoney(fishRealSell(live) * m.multiplier)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        ) : (
                            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-sm text-amber-100">
                                <strong>Ainda não disponível no jogo.</strong>
                                <p className="text-xs text-amber-100/80 mt-1">
                                    {statusKey === 'prep'
                                        ? 'A espécie já está registrada no jogo, mas ainda não pode ser pescada.'
                                        : 'Espécie planejada para uma atualização futura.'}
                                </p>
                            </div>
                        )}

                        {fish.desc && <p className="text-xs text-slate-400 leading-relaxed">{fish.desc}</p>}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
