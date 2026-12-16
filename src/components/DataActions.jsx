// Botões reutilizáveis: "Exportar .md" (com menu de opções) e "Editar dados".
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, FileDown, Pencil } from 'lucide-react';
import { openDataEditor } from '../data/siteStore';
import { copyMarkdown, downloadMarkdown } from '../utils/exportMarkdown';

// options: [{ label, filename, build: () => string, hint? }]
export function ExportMdMenu({ options, label = 'Exportar .md', className = '', align = 'right', compact = false, labelClass = '' }) {
    const [open, setOpen] = useState(false);
    const [copied, setCopied] = useState(null);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = e => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, [open]);

    const list = options.filter(Boolean);
    if (list.length === 1) {
        const only = list[0];
        return (
            <button
                type="button"
                onClick={e => {
                    e.stopPropagation();
                    downloadMarkdown(only.filename, only.build());
                }}
                className={`liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${className}`}
                title={only.hint || only.label}
            >
                <FileDown className="w-4 h-4 text-emerald-300" />
                {!compact && <span className={labelClass}>{label}</span>}
            </button>
        );
    }

    return (
        <div className={`relative ${className}`} ref={ref} onClick={e => e.stopPropagation()}>
            <button
                type="button"
                onClick={() => setOpen(p => !p)}
                className="liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
                <FileDown className="w-4 h-4 text-emerald-300" />
                {!compact && <span className={labelClass}>{label}</span>}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
                <div
                    className={`liquid-dropdown-menu absolute ${align === 'left' ? 'left-0' : 'right-0'} mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl p-1.5 space-y-0.5 z-50`}
                >
                    {list.map((opt, i) => (
                        <div key={opt.label} className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    downloadMarkdown(opt.filename, opt.build());
                                    setOpen(false);
                                }}
                                className="flex-1 text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:bg-white/[0.07] cursor-pointer"
                            >
                                <div className="flex items-center gap-2">
                                    <FileDown className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                                    <span>{opt.label}</span>
                                </div>
                                {opt.hint && <div className="text-[10px] text-slate-500 mt-0.5 ml-5">{opt.hint}</div>}
                            </button>
                            <button
                                type="button"
                                title="Copiar Markdown"
                                onClick={async () => {
                                    if (await copyMarkdown(opt.build())) {
                                        setCopied(i);
                                        setTimeout(() => setCopied(null), 1400);
                                    }
                                }}
                                className="p-2 rounded-lg text-slate-400 hover:text-sky-300 hover:bg-white/[0.07] cursor-pointer"
                            >
                                {copied === i ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export function EditDataButton({ dataset, rowKey = null, label = 'Editar dados', className = '', compact = false }) {
    return (
        <button
            type="button"
            onClick={e => {
                e.stopPropagation();
                e.preventDefault();
                openDataEditor(dataset, rowKey);
            }}
            className={`liquid-btn liquid-btn-ghost px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${className}`}
            title={label}
        >
            <Pencil className="w-4 h-4 text-amber-300" />
            {!compact && <span>{label}</span>}
        </button>
    );
}
