import { AlertTriangle, RefreshCw } from 'lucide-react';

// Cartões cinza enquanto os dados reais chegam do banco (evita mostrar número antigo por alguns segundos)
export function SkeletonPage({ cards = 8 }) {
    return (
        <div className="max-w-[1480px] mx-auto px-4 sm:px-6 py-8" role="status" aria-live="polite">
            <span className="sr-only">Carregando dados do jogo…</span>
            <div className="skeleton h-8 w-64 rounded-xl mb-3" />
            <div className="skeleton h-4 w-96 max-w-full rounded-lg mb-8" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: cards }, (_, i) => (
                    <div key={i} className="skeleton h-40 rounded-3xl" />
                ))}
            </div>
        </div>
    );
}

export function LoadError({ message, onRetry, onShowAnyway }) {
    return (
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-16" role="alert">
            <div className="liquid-card rounded-3xl p-6 text-center">
                <AlertTriangle className="w-8 h-8 text-amber-300 mx-auto" aria-hidden="true" />
                <h1 className="font-roblox text-xl font-bold text-white mt-3">Não consegui carregar os dados</h1>
                <p className="text-sm text-slate-400 mt-2 break-words">{message}</p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
                    <button
                        type="button"
                        onClick={onRetry}
                        className="liquid-btn liquid-btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Tentar de novo
                    </button>
                    {onShowAnyway && (
                        <button
                            type="button"
                            onClick={onShowAnyway}
                            className="liquid-btn liquid-btn-ghost px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                        >
                            Ver dados guardados (podem estar desatualizados)
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
