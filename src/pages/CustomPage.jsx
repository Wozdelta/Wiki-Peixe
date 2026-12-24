import { Pencil } from 'lucide-react';
import { fillCounts } from '../data/siteContent';
import { openDataEditor } from '../data/siteStore';
import { PageIcon } from '../components/PageIcon';
import { MarkdownSection } from './DevelopersPage';

// Aba criada pelo dono do site no Editor de Dados (Páginas > tipo "Página personalizada").
// O conteúdo é Markdown e aceita {live}, {rods}, {mutations}... (contagens calculadas).
export function CustomPage({ page, onNavigate }) {
    if (!page) {
        return (
            <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
                <h1 className="font-roblox text-2xl font-bold text-white">Página não encontrada</h1>
                <p className="text-sm text-slate-400 mt-2">Essa aba não existe ou foi removida.</p>
                <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="liquid-btn liquid-btn-primary mt-6 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                    Voltar para Peixes
                </button>
            </div>
        );
    }
    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex items-start justify-between gap-3 mb-6">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center shrink-0">
                        <PageIcon name={page.icon} className="w-5 h-5 text-sky-300" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="font-roblox text-2xl sm:text-3xl font-bold text-white break-words">{fillCounts(page.title || page.label)}</h1>
                        {page.description && <p className="text-sm text-slate-400 mt-1">{fillCounts(page.description)}</p>}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => openDataEditor('pages', page.key)}
                    className="liquid-btn liquid-btn-ghost px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                    <Pencil className="w-3.5 h-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Editar página</span>
                </button>
            </div>
            <div className="liquid-card rounded-3xl p-5 sm:p-7">
                {page.content ? (
                    <MarkdownSection body={fillCounts(page.content)} />
                ) : (
                    <p className="text-sm text-slate-400">Esta página ainda não tem conteúdo. Clique em "Editar página" para escrever em Markdown.</p>
                )}
            </div>
        </div>
    );
}
