import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Search, Terminal } from 'lucide-react';
import mermaid from 'mermaid';
import { EditDataButton, ExportMdMenu } from '../components/DataActions';
import { slugify } from '../utils/exportMarkdown';

mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' });

function MermaidBlock({ code }) {
    const ref = useRef(null);
    useEffect(() => {
        let mounted = true;
        const id = `mermaid-${Math.random().toString(36).slice(2, 9)}`;
        mermaid
            .render(id, code)
            .then(({ svg }) => {
                if (mounted && ref.current) ref.current.innerHTML = svg;
            })
            .catch(() => {
                if (mounted && ref.current) ref.current.textContent = code;
            });
        return () => {
            mounted = false;
        };
    }, [code]);
    return <div ref={ref} className="my-4 p-4 rounded-2xl bg-slate-950/75 border border-white/10 overflow-x-auto" />;
}

function CodeBlock({ lang, code }) {
    const [copied, setCopied] = useState(false);
    if (lang === 'mermaid') return <MermaidBlock code={code} />;
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            // ignore
        }
    };
    return (
        <div className="my-4 rounded-2xl bg-[#050a14] border border-white/10 overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-white/[0.02]">
                <span className="text-[10px] font-mono uppercase text-sky-300">{lang || 'code'}</span>
                <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
            </div>
            <pre className="p-3.5 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">{code}</pre>
        </div>
    );
}

function renderInline(text) {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((p, i) => {
        if (p.startsWith('`') && p.endsWith('`')) {
            return (
                <code key={i} className="px-1.5 py-0.5 rounded bg-slate-900 border border-white/10 font-mono text-[11px] text-sky-300">
                    {p.slice(1, -1)}
                </code>
            );
        }
        if (p.startsWith('**') && p.endsWith('**')) {
            return <strong key={i} className="text-white font-semibold">{p.slice(2, -2)}</strong>;
        }
        return p;
    });
}

export function MarkdownSection({ body }) {
    const blocks = useMemo(() => {
        const lines = body.split(/\r?\n/);
        const out = [];
        let i = 0;
        while (i < lines.length) {
            const line = lines[i];
            if (line.startsWith('```')) {
                const lang = line.slice(3).trim();
                const codeLines = [];
                i++;
                while (i < lines.length && !lines[i].startsWith('```')) {
                    codeLines.push(lines[i]);
                    i++;
                }
                out.push({ type: 'code', lang, code: codeLines.join('\n') });
                i++;
                continue;
            }
            if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].includes('---')) {
                const headers = line.split('|').slice(1, -1).map(s => s.trim());
                i += 2;
                const rows = [];
                while (i < lines.length && lines[i].startsWith('|')) {
                    rows.push(lines[i].split('|').slice(1, -1).map(s => s.trim()));
                    i++;
                }
                out.push({ type: 'table', headers, rows });
                continue;
            }
            if (line.startsWith('### ')) {
                const text = line.slice(4).trim();
                out.push({ type: 'h3', text, id: text.toLowerCase().replace(/[^a-z0-9]+/g, '-') });
            } else if (line.startsWith('> ')) {
                out.push({ type: 'quote', text: line.slice(2).trim() });
            } else if (/^[-*] /.test(line) || /^\d+\. /.test(line)) {
                const items = [];
                while (i < lines.length && (/^[-*] /.test(lines[i]) || /^\d+\. /.test(lines[i]))) {
                    items.push(lines[i].replace(/^([-*]|\d+\.)\s+/, ''));
                    i++;
                }
                out.push({ type: 'list', items });
                continue;
            } else if (line.trim() && line.trim() !== '---') {
                out.push({ type: 'p', text: line });
            }
            i++;
        }
        return out;
    }, [body]);

    return (
        <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            {blocks.map((b, idx) => {
                if (b.type === 'code') return <CodeBlock key={idx} lang={b.lang} code={b.code} />;
                if (b.type === 'h3') {
                    return (
                        <h3 key={idx} id={b.id} className="text-base sm:text-lg font-bold text-white pt-4 scroll-mt-24">
                            {b.text}
                        </h3>
                    );
                }
                if (b.type === 'quote') {
                    return (
                        <div key={idx} className="rounded-2xl bg-sky-500/10 border border-sky-400/25 px-4 py-3 text-xs text-sky-100">
                            {renderInline(b.text)}
                        </div>
                    );
                }
                if (b.type === 'list') {
                    return (
                        <ul key={idx} className="list-disc pl-5 space-y-1.5">
                            {b.items.map((it, k) => (
                                <li key={k}>{renderInline(it)}</li>
                            ))}
                        </ul>
                    );
                }
                if (b.type === 'table') {
                    return (
                        <div key={idx} className="my-3 overflow-x-auto rounded-2xl border border-white/10 bg-slate-950/60">
                            <table className="w-full text-left border-collapse text-xs">
                                <thead className="bg-white/[0.04] border-b border-white/10 text-[11px] uppercase text-slate-400">
                                    <tr>
                                        {b.headers.map((h, k) => (
                                            <th key={k} className="py-2.5 px-3">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {b.rows.map((r, rk) => (
                                        <tr key={rk} className="border-b border-white/[0.06] hover:bg-white/[0.03]">
                                            {r.map((c, ck) => (
                                                <td key={ck} className="py-2 px-3 align-top">{renderInline(c)}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    );
                }
                return <p key={idx}>{renderInline(b.text)}</p>;
            })}
        </div>
    );
}

export function DevelopersPage({ doc = '', onDownloadMarkdown }) {
    const [filter, setFilter] = useState('');
    const sections = useMemo(() => {
        const parts = doc.split(/\r?\n## /);
        return parts.slice(1).map((part, idx) => {
            const nl = part.indexOf('\n');
            const title = (nl >= 0 ? part.slice(0, nl) : part).trim();
            const body = nl >= 0 ? part.slice(nl + 1) : '';
            return { id: `doc-sec-${idx}`, title, body };
        });
    }, [doc]);

    const [activeSecId, setActiveSecId] = useState(sections[0]?.id || 'doc-sec-0');

    const filteredSections = useMemo(() => {
        const q = filter.trim().toLowerCase();
        if (!q) return sections;
        return sections.filter(s => s.title.toLowerCase().includes(q) || s.body.toLowerCase().includes(q));
    }, [filter, sections]);

    const currentSection = sections.find(s => s.id === activeSecId) || filteredSections[0] || sections[0];
    const subHeadings = useMemo(() => {
        if (!currentSection) return [];
        return currentSection.body
            .split(/\r?\n/)
            .filter(l => l.startsWith('### '))
            .map(l => {
                const text = l.slice(4).trim();
                return { text, id: text.toLowerCase().replace(/[^a-z0-9]+/g, '-') };
            });
    }, [currentSection]);

    return (
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[270px_1fr_220px] gap-6">
            {/* Sidebar Esquerda */}
            <aside className="liquid-surface rounded-2xl p-3 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] overflow-y-auto space-y-3">
                <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5" />
                        Docs Técnicos
                    </span>
                    <button
                        type="button"
                        onClick={onDownloadMarkdown}
                        className="text-[11px] text-emerald-300 hover:text-emerald-200 flex items-center gap-1 cursor-pointer"
                        title="Baixar GAME_DOCUMENTATION.md"
                    >
                        <Download className="w-3.5 h-3.5" />
                        .MD
                    </button>
                </div>
                <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        placeholder="Filtrar seção..."
                        className="liquid-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs"
                    />
                </div>
                <nav className="space-y-1">
                    {filteredSections.map(s => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={() => setActiveSecId(s.id)}
                            className={`w-full text-left px-2.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                                currentSection?.id === s.id
                                    ? 'bg-sky-500/20 text-sky-200 font-semibold border-l-2 border-sky-400'
                                    : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
                            }`}
                        >
                            {s.title}
                        </button>
                    ))}
                </nav>
            </aside>

            {/* Conteúdo Central */}
            <main className="liquid-surface rounded-3xl p-6 sm:p-8 min-w-0">
                {currentSection && (
                    <>
                        <div className="border-b border-white/10 pb-4 mb-5 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <span className="text-[11px] font-mono text-sky-400">GAME_DOCUMENTATION.md</span>
                                <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white mt-1">
                                    {currentSection.title}
                                </h1>
                            </div>
                            <div className="flex items-center gap-2">
                                <EditDataButton dataset="documents" rowKey="GAME_DOCUMENTATION" label="Editar documento" />
                                <ExportMdMenu
                                    options={[
                                        {
                                            label: 'Esta seção (.md)',
                                            filename: `doc-${slugify(currentSection.title)}`,
                                            build: () => `## ${currentSection.title}\n${currentSection.body}`,
                                        },
                                        {
                                            label: `Seções filtradas (${filteredSections.length})`,
                                            filename: 'doc-secoes-filtradas',
                                            build: () => filteredSections.map(s => `## ${s.title}\n${s.body}`).join('\n'),
                                        },
                                        {
                                            label: 'Documento completo',
                                            filename: 'GAME_DOCUMENTATION',
                                            build: () => doc,
                                        },
                                    ]}
                                />
                            </div>
                        </div>
                        <MarkdownSection body={currentSection.body} />
                    </>
                )}
            </main>

            {/* Sidebar Direita: Nesta Página */}
            <aside className="hidden lg:block liquid-surface rounded-2xl p-4 sticky top-20 h-fit space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Nesta página</div>
                {subHeadings.length === 0 ? (
                    <p className="text-xs text-slate-500">Seção única</p>
                ) : (
                    <ul className="space-y-1.5 text-xs">
                        {subHeadings.map(h => (
                            <li key={h.id}>
                                <a href={`#${h.id}`} className="text-slate-400 hover:text-sky-300 transition-colors block truncate">
                                    {h.text}
                                </a>
                            </li>
                        ))}
                    </ul>
                )}
            </aside>
        </div>
    );
}
