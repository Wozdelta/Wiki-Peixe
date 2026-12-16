import { useState } from 'react';
import robloxIcons from '../data/robloxIcons.json';

export function getRobloxThumb(assetId) {
    if (!assetId) return null;
    return robloxIcons[String(assetId)] || null;
}

export function RobloxAssetImg({ assetId, alt, className = 'w-full h-full object-contain', fallback = null }) {
    const [failed, setFailed] = useState(false);
    const url = getRobloxThumb(assetId);

    if (!url || failed) {
        return fallback;
    }

    return (
        <img
            src={url}
            alt={alt}
            loading="lazy"
            className={className}
            onError={() => setFailed(true)}
        />
    );
}

export function DumbbellStudIcon({ level, className = 'w-10 h-10' }) {
    const hue = Math.round((level * 19) % 360);
    const c1 = `hsl(${hue}, 82%, 62%)`;
    const c2 = `hsl(${(hue + 28) % 360}, 78%, 40%)`;
    const plateW = Math.min(18, 10 + Math.floor(level / 12));
    return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
            <defs>
                <linearGradient id={`db-${level}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={c1} />
                    <stop offset="100%" stopColor={c2} />
                </linearGradient>
            </defs>
            <rect x="20" y="29" width="24" height="6" rx="2" fill="#94a3b8" stroke="#0f172a" strokeWidth="2.5" />
            <rect x={20 - plateW} y="16" width={plateW} height="32" rx="4" fill={`url(#db-${level})`} stroke="#0f172a" strokeWidth="2.5" />
            <rect x="44" y="16" width={plateW} height="32" rx="4" fill={`url(#db-${level})`} stroke="#0f172a" strokeWidth="2.5" />
            <rect x={22 - plateW} y="19" width="4" height="10" rx="2" fill="rgba(255,255,255,0.45)" />
            <rect x="46" y="19" width="4" height="10" rx="2" fill="rgba(255,255,255,0.45)" />
        </svg>
    );
}

export function MutationOrbIcon({ palette = ['#CEDAE9'], className = 'w-10 h-10' }) {
    const c0 = palette[0] || '#38bdf8';
    const c1 = palette[1] || c0;
    const c2 = palette[2] || c1;
    return (
        <div
            className={`${className} rounded-2xl border border-white/20 shadow-inner relative overflow-hidden flex items-center justify-center`}
            style={{
                background: `radial-gradient(circle at 30% 30%, ${c2}, ${c1} 55%, ${c0} 100%)`,
            }}
        >
            <div className="w-2.5 h-2.5 rounded-full bg-white/70 blur-[1px] absolute top-1.5 left-2" />
        </div>
    );
}
