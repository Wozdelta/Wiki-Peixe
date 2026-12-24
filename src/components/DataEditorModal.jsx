// Editor global de todos os dados do site. Tudo que é salvo aqui vai para as tabelas wiki_* do Supabase.
import { useEffect, useMemo, useState } from 'react';
import {
    ArrowDown,
    ArrowUp,
    CloudUpload,
    Copy,
    Database,
    Pencil,
    Plus,
    RotateCcw,
    Save,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import {
    closeDataEditor,
    DATASET_KEYS,
    getDataset,
    pushAllToDatabase,
    restoreDefault,
    saveDataset,
    SITE_SCHEMA,
    useDataEditorState,
    useSiteStatus,
} from '../data/siteStore';
import { ExportMdMenu } from './DataActions';
import { datasetToMarkdown, rowToMarkdown, slugify } from '../utils/exportMarkdown';

function emptyValue(field) {
    if (field.type === 'int' || field.type === 'float') return 0;
    if (field.type === 'bool') return false;
    if (field.type === 'list' || field.type === 'numlist') return [];
    if (field.type === 'bignum') return '0';
    return '';
}

function toInputValue(field, value) {
    if (field.type === 'list' || field.type === 'numlist') return Array.isArray(value) ? value.join(', ') : value || '';
    if (value === undefined || value === null) return '';
    return String(value);
}

function colorForPicker(value) {
    const v = String(value || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) return v;
    const m = /rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(v);
    if (m) return `#${[m[1], m[2], m[3]].map(n => Number(n).toString(16).padStart(2, '0')).join('')}`;
    return '#38bdf8';
}

function FieldInput({ field, value, onChange }) {
    const base = 'liquid-input w-full rounded-xl px-3 py-2 text-xs';
    if (field.type === 'select') {
        return (
            <select value={value ?? ''} onChange={e => onChange(e.target.value)} className={base}>
                {(field.options || []).map(opt => {
                    const o = typeof opt === 'string' ? { value: opt, label: opt } : opt;
                    return (
                        <option key={o.value} value={o.value}>
                            {o.label}
                        </option>
                    );
                })}
            </select>
        );
    }
    if (field.type === 'bool') {
        return (
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
                <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={e => onChange(e.target.checked)}
                    className="w-4 h-4 accent-sky-400"
                />
                <span>{value ? 'Sim' : 'Não'}</span>
            </label>
        );
    }
    if (field.type === 'markdown') {
        return (
            <textarea
                value={value || ''}
                onChange={e => onChange(e.target.value)}
                spellCheck={false}
                className={`${base} font-mono min-h-[55vh] leading-relaxed`}
            />
        );
    }
    if (field.type === 'longtext') {
        return <textarea value={value || ''} onChange={e => onChange(e.target.value)} rows={3} className={base} />;
    }
    if (field.type === 'color' || field.name === 'color') {
        return (
            <div className="flex items-center gap-2">
                <input
                    type="color"
                    value={colorForPicker(value)}
                    onChange={e => onChange(e.target.value.toUpperCase())}
                    className="w-10 h-9 rounded-lg bg-transparent border border-white/15 cursor-pointer shrink-0"
                />
                <input type="text" value={toInputValue(field, value)} onChange={e => onChange(e.target.value)} className={base} />
            </div>
        );
    }
    if (field.type === 'list' && /paleta/i.test(field.label)) {
        const colors = Array.isArray(value) ? value : String(value || '').split(',').map(s => s.trim()).filter(Boolean);
        return (
            <div className="space-y-2">
                <input type="text" value={toInputValue(field, value)} onChange={e => onChange(e.target.value)} className={base} />
                <div className="flex gap-1">
                    {colors.map((c, i) => (
                        <span key={`${c}-${i}`} className="w-6 h-6 rounded-md border border-white/20" style={{ background: c }} />
                    ))}
                </div>
            </div>
        );
    }
    const numeric = field.type === 'int' || field.type === 'float';
    return (
        <input
            type={numeric ? 'number' : 'text'}
            step={field.type === 'float' ? 'any' : undefined}
            inputMode={field.type === 'bignum' ? 'numeric' : undefined}
            value={toInputValue(field, value)}
            onChange={e => onChange(e.target.value)}
            className={`${base} ${field.type === 'bignum' ? 'font-mono' : ''}`}
        />
    );
}

export function DataEditorModal() {
    const editor = useDataEditorState();
    const status = useSiteStatus();
    const [dataset, setDataset] = useState(editor.dataset);
    const [rows, setRows] = useState([]);
    const [deletedKeys, setDeletedKeys] = useState([]);
    const [dirty, setDirty] = useState(false);
    const [editingIndex, setEditingIndex] = useState(null);
    const [draft, setDraft] = useState(null);
    const [search, setSearch] = useState('');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const def = SITE_SCHEMA[dataset];

    const loadRows = key => {
        setRows(getDataset(key).map(r => ({ ...r })));
        setDeletedKeys([]);
        setDirty(false);
        setEditingIndex(null);
        setDraft(null);
        setSearch('');
    };

    useEffect(() => {
        if (!editor.open) return;
        setDataset(editor.dataset);
        const list = getDataset(editor.dataset).map(r => ({ ...r }));
        setRows(list);
        setDeletedKeys([]);
        setDirty(false);
        setSearch('');
        setMessage(null);
        if (editor.rowKey != null) {
            const pk = SITE_SCHEMA[editor.dataset].pk;
            const idx = list.findIndex(r => String(r[pk]) === editor.rowKey);
            setEditingIndex(idx >= 0 ? idx : null);
            setDraft(idx >= 0 ? { ...list[idx] } : null);
        } else if (editor.dataset === 'documents' && list.length === 1) {
            setEditingIndex(0);
            setDraft({ ...list[0] });
        } else {
            setEditingIndex(null);
            setDraft(null);
        }
    }, [editor]);

    useEffect(() => {
        if (!editor.open) return undefined;
        const onKey = e => {
            if (e.key === 'Escape') {
                if (draft) {
                    setDraft(null);
                    setEditingIndex(null);
                } else closeDataEditor();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [editor.open, draft]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows
            .map((r, i) => ({ r, i }))
            .filter(({ r }) => !q || Object.values(r).some(v => typeof v !== 'bigint' && String(v).toLowerCase().includes(q)));
    }, [rows, search]);

    if (!editor.open || !def) return null;

    const switchDataset = key => {
        if (dirty && !window.confirm('Há alterações não salvas. Descartar?')) return;
        setDataset(key);
        loadRows(key);
        setMessage(null);
    };

    const persist = async (nextRows, nextDeleted, okText) => {
        setBusy(true);
        setMessage(null);
        try {
            await saveDataset(dataset, nextRows, nextDeleted);
            setRows(getDataset(dataset).map(r => ({ ...r })));
            setDeletedKeys([]);
            setDirty(false);
            setMessage({ type: 'ok', text: okText || `${def.label} salvo no Supabase!` });
            return true;
        } catch (err) {
            setRows(nextRows);
            setDeletedKeys(nextDeleted);
            setDirty(true);
            setMessage({ type: 'error', text: `Erro ao salvar: ${err.message}` });
            return false;
        } finally {
            setBusy(false);
        }
    };

    const saveDraft = async () => {
        const pk = def.pk;
        const next = [...rows];
        const nextDeleted = [...deletedKeys];
        if (editingIndex === -1) next.push(draft);
        else {
            const oldKey = rows[editingIndex][pk];
            if (String(oldKey) !== String(draft[pk])) nextDeleted.push(oldKey);
            next[editingIndex] = draft;
        }
        const ok = await persist(next, nextDeleted);
        if (ok) {
            setDraft(null);
            setEditingIndex(null);
        }
    };

    const startNew = () => {
        const blank = Object.fromEntries(def.fields.map(f => [f.name, emptyValue(f)]));
        const pkField = def.fields.find(f => f.name === def.pk);
        if (pkField.type === 'int') blank[def.pk] = rows.reduce((mx, r) => Math.max(mx, Number(r[def.pk]) || 0), 0) + 1;
        const numberField = def.fields.find(f => f.name === 'number' || f.name === 'rank');
        if (numberField && numberField.name !== def.pk) {
            blank[numberField.name] = rows.reduce((mx, r) => Math.max(mx, Number(r[numberField.name]) || 0), 0) + 1;
        }
        setEditingIndex(-1);
        setDraft(blank);
    };

    const duplicate = i => {
        const copy = { ...rows[i] };
        const pkField = def.fields.find(f => f.name === def.pk);
        copy[def.pk] =
            pkField.type === 'int'
                ? rows.reduce((mx, r) => Math.max(mx, Number(r[def.pk]) || 0), 0) + 1
                : `${copy[def.pk]}_copia`;
        setEditingIndex(-1);
        setDraft(copy);
    };

    const removeRow = i => {
        const row = rows[i];
        if (!window.confirm(`Excluir "${row[def.titleField] || row[def.pk]}" do banco?`)) return;
        const next = rows.filter((_, idx) => idx !== i);
        persist(next, [...deletedKeys, row[def.pk]], 'Item excluído do Supabase.');
    };

    const move = (i, dir) => {
        const j = i + dir;
        if (j < 0 || j >= rows.length) return;
        const next = [...rows];
        [next[i], next[j]] = [next[j], next[i]];
        setRows(next);
        setDirty(true);
    };

    const tableFields = def.fields.filter(f => f.type !== 'markdown' && f.type !== 'longtext').slice(0, 6);

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center liquid-backdrop-in p-2 sm:p-4"
            onMouseDown={e => {
                if (e.target === e.currentTarget && !dirty && !draft) closeDataEditor();
            }}
        >
            <div className="liquid-glass-panel liquid-modal-in rounded-3xl w-full max-w-[1200px] h-[92vh] flex flex-col overflow-hidden">
                {/* Cabeçalho */}
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shrink-0">
                            <Database className="w-5 h-5 text-slate-950" />
                        </div>
                        <div className="min-w-0">
                            <h2 className="font-roblox text-lg font-bold text-white">Editor de Dados do Site</h2>
                            <p className={`text-[11px] truncate ${status.state === 'ok' ? 'text-emerald-300' : 'text-amber-300'}`}>
                                {status.text}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                                if (!window.confirm('Enviar TODOS os dados exibidos no site para o Supabase (sobrescreve o banco)?')) return;
                                setBusy(true);
                                try {
                                    await pushAllToDatabase();
                                    loadRows(dataset);
                                    setMessage({ type: 'ok', text: 'Todos os dados do site foram salvos no Supabase!' });
                                } catch (err) {
                                    setMessage({ type: 'error', text: `Erro: ${err.message}` });
                                } finally {
                                    setBusy(false);
                                }
                            }}
                            className="liquid-btn liquid-btn-ghost px-3 py-2 rounded-xl text-xs font-bold hidden md:flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            title="Salva todos os conjuntos de dados no banco"
                        >
                            <CloudUpload className="w-4 h-4 text-sky-300" />
                            <span>Salvar tudo no banco</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                if (dirty && !window.confirm('Há alterações não salvas. Fechar mesmo assim?')) return;
                                closeDataEditor();
                            }}
                            className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer"
                            title="Fechar (Esc)"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                <div className="flex flex-1 min-h-0">
                    {/* Lista de datasets */}
                    <aside className="w-52 shrink-0 border-r border-white/10 overflow-y-auto p-2 space-y-1 hidden sm:block">
                        {DATASET_KEYS.map(key => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => switchDataset(key)}
                                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition ${
                                    key === dataset ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30' : 'text-slate-300 hover:bg-white/[0.06]'
                                }`}
                            >
                                <span className="truncate">{SITE_SCHEMA[key].label}</span>
                                <span className="text-[10px] font-mono text-slate-500">{getDataset(key).length}</span>
                            </button>
                        ))}
                    </aside>

                    <div className="flex-1 min-w-0 flex flex-col">
                        {/* Seletor mobile */}
                        <div className="sm:hidden p-2 border-b border-white/10">
                            <select
                                value={dataset}
                                onChange={e => switchDataset(e.target.value)}
                                className="liquid-input w-full rounded-xl px-3 py-2 text-xs"
                            >
                                {DATASET_KEYS.map(k => (
                                    <option key={k} value={k}>
                                        {SITE_SCHEMA[k].label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {message && (
                            <div
                                className={`mx-4 mt-3 px-3 py-2 rounded-xl text-xs font-medium border ${
                                    message.type === 'ok'
                                        ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                                        : 'bg-rose-500/10 border-rose-400/30 text-rose-200'
                                }`}
                            >
                                {message.text}
                            </div>
                        )}

                        {draft ? (
                            /* Formulário de edição */
                            <div className="flex-1 min-h-0 flex flex-col">
                                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10">
                                    <h3 className="text-sm font-bold text-white truncate">
                                        {editingIndex === -1 ? `Novo item — ${def.label}` : `Editando: ${draft[def.titleField] || draft[def.pk]}`}
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <ExportMdMenu
                                            compact
                                            options={[
                                                {
                                                    label: 'Exportar este item (.md)',
                                                    filename: `${slugify(def.label)}-${slugify(draft[def.titleField] || draft[def.pk])}`,
                                                    build: () => (dataset === 'documents' ? draft.content : rowToMarkdown(dataset, draft)),
                                                },
                                            ]}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDraft(null);
                                                setEditingIndex(null);
                                            }}
                                            className="liquid-btn liquid-btn-ghost px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={saveDraft}
                                            className="liquid-btn liquid-btn-emerald px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                        >
                                            <Save className="w-4 h-4" />
                                            <span>{busy ? 'Salvando...' : 'Salvar no banco'}</span>
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-y-auto p-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {def.fields.map(field => (
                                            <label
                                                key={field.name}
                                                className={`block space-y-1 ${
                                                    field.type === 'markdown' || field.type === 'longtext' || field.type === 'list' ? 'md:col-span-2' : ''
                                                }`}
                                            >
                                                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                                                    {field.label}
                                                    {field.name === def.pk && (
                                                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/25">
                                                            chave
                                                        </span>
                                                    )}
                                                </span>
                                                <FieldInput
                                                    field={field}
                                                    value={draft[field.name]}
                                                    onChange={v => setDraft(d => ({ ...d, [field.name]: v }))}
                                                />
                                                {field.help && <span className="block text-[10px] text-slate-500 leading-snug">{field.help}</span>}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Lista de itens */
                            <div className="flex-1 min-h-0 flex flex-col">
                                <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-white/10">
                                    <div className="relative flex-1 min-w-[180px]">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={e => setSearch(e.target.value)}
                                            placeholder={`Buscar em ${def.label}...`}
                                            className="liquid-input w-full rounded-xl pl-9 pr-3 py-2 text-xs"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={startNew}
                                        className="liquid-btn liquid-btn-primary px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Novo</span>
                                    </button>
                                    {dirty && (
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => persist(rows, deletedKeys, 'Nova ordem salva no Supabase!')}
                                            className="liquid-btn liquid-btn-emerald px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                        >
                                            <Save className="w-4 h-4" />
                                            <span>Salvar ordem</span>
                                        </button>
                                    )}
                                    <ExportMdMenu
                                        options={[
                                            {
                                                label: `${def.label} completo (.md)`,
                                                filename: `pesca-rng-${slugify(def.label)}`,
                                                build: () => datasetToMarkdown(dataset, rows),
                                            },
                                            search && {
                                                label: `Somente resultados da busca (${filtered.length})`,
                                                filename: `pesca-rng-${slugify(def.label)}-filtrado`,
                                                build: () => datasetToMarkdown(dataset, filtered.map(x => x.r)),
                                            },
                                        ]}
                                    />
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={async () => {
                                            if (!window.confirm(`Restaurar ${def.label} para os valores originais do jogo? Isso sobrescreve o banco.`)) return;
                                            setBusy(true);
                                            try {
                                                await restoreDefault(dataset);
                                                loadRows(dataset);
                                                setMessage({ type: 'ok', text: `${def.label} restaurado para o padrão.` });
                                            } catch (err) {
                                                setMessage({ type: 'error', text: `Erro: ${err.message}` });
                                            } finally {
                                                setBusy(false);
                                            }
                                        }}
                                        className="liquid-btn liquid-btn-ghost p-2 rounded-xl cursor-pointer disabled:opacity-50"
                                        title="Restaurar padrão"
                                    >
                                        <RotateCcw className="w-4 h-4 text-rose-300" />
                                    </button>
                                </div>

                                <div className="flex-1 overflow-auto">
                                    <table className="w-full text-xs">
                                        <thead className="sticky top-0 bg-[#0b1527] z-10">
                                            <tr className="text-left text-slate-400">
                                                <th className="px-3 py-2 w-8">#</th>
                                                {tableFields.map(f => (
                                                    <th key={f.name} className="px-3 py-2 font-semibold whitespace-nowrap">
                                                        {f.label}
                                                    </th>
                                                ))}
                                                <th className="px-3 py-2 text-right">Ações</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filtered.map(({ r, i }) => (
                                                <tr
                                                    key={`${String(r[def.pk])}-${i}`}
                                                    className="border-t border-white/[0.06] hover:bg-white/[0.04] cursor-pointer"
                                                    onDoubleClick={() => {
                                                        setEditingIndex(i);
                                                        setDraft({ ...r });
                                                    }}
                                                >
                                                    <td className="px-3 py-2 text-slate-500 font-mono">{i + 1}</td>
                                                    {tableFields.map(f => {
                                                        const v = r[f.name];
                                                        const isColor = f.type === 'color';
                                                        return (
                                                            <td key={f.name} className="px-3 py-2 text-slate-200 max-w-[220px] truncate">
                                                                {isColor && (
                                                                    <span
                                                                        className="inline-block w-3 h-3 rounded mr-1.5 align-middle border border-white/20"
                                                                        style={{ background: v }}
                                                                    />
                                                                )}
                                                                {f.type === 'bool' ? (v ? 'Sim' : 'Não') : Array.isArray(v) ? v.join(', ') : String(v ?? '')}
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="px-3 py-2">
                                                        <div className="flex items-center justify-end gap-1">
                                                            {!search && (
                                                                <>
                                                                    <button type="button" onClick={() => move(i, -1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer" title="Subir">
                                                                        <ArrowUp className="w-3.5 h-3.5" />
                                                                    </button>
                                                                    <button type="button" onClick={() => move(i, 1)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] cursor-pointer" title="Descer">
                                                                        <ArrowDown className="w-3.5 h-3.5" />
                                                                    </button>
                                                                </>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setEditingIndex(i);
                                                                    setDraft({ ...r });
                                                                }}
                                                                className="p-1.5 rounded-lg text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                                                                title="Editar"
                                                            >
                                                                <Pencil className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button type="button" onClick={() => duplicate(i)} className="p-1.5 rounded-lg text-sky-300 hover:bg-sky-500/15 cursor-pointer" title="Duplicar">
                                                                <Copy className="w-3.5 h-3.5" />
                                                            </button>
                                                            <button type="button" onClick={() => removeRow(i)} className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/15 cursor-pointer" title="Excluir">
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {filtered.length === 0 && (
                                        <p className="text-center text-xs text-slate-500 py-10">Nenhum item encontrado.</p>
                                    )}
                                </div>
                                <div className="px-4 py-2 border-t border-white/10 text-[10px] text-slate-500">
                                    Tabela no Supabase: <code className="text-sky-300">{def.table}</code> • Duplo clique numa linha para editar
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
