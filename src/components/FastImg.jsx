import { useEffect, useState } from 'react';

// Larguras geradas pelo otimizador (poucas opções = mais acertos de cache no CDN)
const SIZES = [128, 256, 384, 640, 1080];
const SUPABASE_PUBLIC = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//i;

/**
 * Versão otimizada (WebP redimensionado e cacheado no Netlify Image CDN) de uma imagem do bucket.
 * No `vite dev` o endpoint /.netlify/images não existe, então usa a URL original.
 */
export function optimizedImageUrl(url, width = 256, quality = 75) {
    if (!url || !SUPABASE_PUBLIC.test(url)) return url;
    if (import.meta.env.DEV) return `/__dev-img?url=${encodeURIComponent(url)}`;
    const w = SIZES.find(s => s >= width) || SIZES[SIZES.length - 1];
    return `/.netlify/images?url=${encodeURIComponent(url)}&w=${w}&q=${quality}`;
}

/**
 * <img> que carrega a versão leve da foto do Supabase.
 * Se o otimizador falhar, tenta a URL original; se ela também falhar, chama onError.
 * `width` = largura em CSS px exibida (a resolução 2x é calculada aqui).
 */
export function FastImg({ src, width = 96, quality = 75, eager = false, onError, ...rest }) {
    const optimized = optimizedImageUrl(src, width * 2, quality);
    const [useOriginal, setUseOriginal] = useState(false);

    useEffect(() => setUseOriginal(false), [src]);

    const current = useOriginal ? src : optimized;
    return (
        <img
            {...rest}
            src={current}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={eager ? 'high' : undefined}
            onError={e => {
                if (!useOriginal && optimized !== src) setUseOriginal(true);
                else onError?.(e);
            }}
        />
    );
}
