// Camada de movimento do site: fundo animado, ripple, spotlight, revelação ao rolar,
// contador odômetro e pílula deslizante do menu.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------------------
// Fundo "Mesh Gradient": 4 blobs com blend screen derivando devagar + bolhas
// ---------------------------------------------------------------------------
const BLOBS = [
    { c: '#168BFF', a: 0.55, size: '62vmax', top: '-18%', left: '-12%', dur: '26s', delay: '0s', d: ['8vw', '6vh', '-4vw', '10vh', '6vw', '-4vh'] },
    { c: '#28DFFF', a: 0.42, size: '48vmax', top: '30%', left: '58%', dur: '30s', delay: '-6s', d: ['-10vw', '-6vh', '-4vw', '8vh', '-12vw', '2vh'] },
    { c: '#7C5CFF', a: 0.4, size: '52vmax', top: '58%', left: '-8%', dur: '34s', delay: '-12s', d: ['12vw', '-8vh', '6vw', '-14vh', '10vw', '-2vh'] },
    { c: '#FF5CA8', a: 0.18, size: '38vmax', top: '-8%', left: '62%', dur: '38s', delay: '-18s', d: ['-6vw', '12vh', '4vw', '6vh', '-8vw', '14vh'] },
];

export function MeshBackground() {
    const bubbles = useMemo(
        () =>
            Array.from({ length: 14 }, (_, i) => {
                const size = 4 + ((i * 7) % 12);
                return {
                    left: `${(i * 37) % 100}%`,
                    size,
                    dur: `${16 + ((i * 5) % 14)}s`,
                    delay: `${-((i * 3.7) % 20)}s`,
                    sway: `${((i % 2 ? 1 : -1) * (10 + ((i * 11) % 30)))}px`,
                };
            }),
        []
    );
    return (
        <div className="mesh-bg" aria-hidden="true">
            {BLOBS.map((b, i) => (
                <span
                    key={i}
                    className="mesh-blob"
                    style={{
                        '--c': b.c,
                        '--a': b.a,
                        '--size': b.size,
                        '--dur': b.dur,
                        '--delay': b.delay,
                        '--dx1': b.d[0],
                        '--dy1': b.d[1],
                        '--dx2': b.d[2],
                        '--dy2': b.d[3],
                        '--dx3': b.d[4],
                        '--dy3': b.d[5],
                        top: b.top,
                        left: b.left,
                    }}
                />
            ))}
            {bubbles.map((b, i) => (
                <span
                    key={`b${i}`}
                    className="mesh-bubble"
                    style={{ left: b.left, width: b.size, height: b.size, '--dur': b.dur, '--delay': b.delay, '--sway': b.sway }}
                />
            ))}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Efeitos globais: ripple nos botões, spotlight nos cards, revelação ao rolar,
// sombra + barra de progresso no header.
// ---------------------------------------------------------------------------
export function useGlobalMotion(routeKey) {
    // Ripple + spotlight (delegados, valem para qualquer elemento criado depois)
    useEffect(() => {
        const onDown = e => {
            const btn = e.target.closest?.('.liquid-btn');
            if (!btn || btn.disabled || prefersReducedMotion()) return;
            const rect = btn.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height) * 2.2;
            const ink = document.createElement('span');
            ink.className = 'ripple-ink';
            ink.style.width = ink.style.height = `${size}px`;
            ink.style.left = `${e.clientX - rect.left}px`;
            ink.style.top = `${e.clientY - rect.top}px`;
            btn.appendChild(ink);
            setTimeout(() => ink.remove(), 700);
        };
        let raf = 0;
        let last = null;
        const onMove = e => {
            last = e;
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                const el = last.target.closest?.('.liquid-surface');
                if (!el) return;
                const r = el.getBoundingClientRect();
                el.style.setProperty('--mx', `${last.clientX - r.left}px`);
                el.style.setProperty('--my', `${last.clientY - r.top}px`);
            });
        };
        document.addEventListener('pointerdown', onDown, { passive: true });
        document.addEventListener('pointermove', onMove, { passive: true });
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('pointermove', onMove);
            cancelAnimationFrame(raf);
        };
    }, []);

    // Revelação ao rolar: seções e cards aparecem em sequência
    useEffect(() => {
        if (prefersReducedMotion() || !('IntersectionObserver' in window)) return undefined;
        // mostra e, depois da animação, remove as classes para não interferir no hover
        const show = el => {
            el.classList.add('in-view');
            const delay = Math.min(Number(el.style.getPropertyValue('--i')) || 0, 10) * 45;
            setTimeout(() => el.classList.remove('reveal', 'in-view'), 800 + delay);
        };
        const io = new IntersectionObserver(
            entries => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        show(entry.target);
                        io.unobserve(entry.target);
                    }
                }
            },
            { rootMargin: '0px 0px -6% 0px', threshold: 0.06 }
        );
        const tag = root => {
            const targets = root.querySelectorAll(
                'main .liquid-surface, .page-root .liquid-surface, .page-root section, .page-root .roblox-fish-card'
            );
            const counters = new Map();
            targets.forEach(el => {
                if (el.dataset.revealed || el.closest('.liquid-dropdown-menu, .liquid-glass-panel, aside')) return;
                el.dataset.revealed = '1';
                const parent = el.parentElement;
                const n = counters.get(parent) || 0;
                counters.set(parent, n + 1);
                el.style.setProperty('--i', n);
                const r = el.getBoundingClientRect();
                if (r.top < window.innerHeight * 0.95 && r.bottom > 0) {
                    // já visível: anima na próxima frame
                    el.classList.add('reveal');
                    requestAnimationFrame(() => requestAnimationFrame(() => show(el)));
                } else {
                    el.classList.add('reveal');
                    io.observe(el);
                }
            });
        };
        const root = document.querySelector('.page-root');
        if (!root) return () => io.disconnect();
        tag(root);
        let pending = 0;
        const mo = new MutationObserver(() => {
            if (pending) return;
            pending = requestAnimationFrame(() => {
                pending = 0;
                tag(root);
            });
        });
        mo.observe(root, { childList: true, subtree: true });
        return () => {
            io.disconnect();
            mo.disconnect();
            cancelAnimationFrame(pending);
        };
    }, [routeKey]);
}

export function useScrollHeader(ref) {
    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const el = ref.current;
            if (!el) return;
            const y = window.scrollY;
            el.classList.toggle('scrolled', y > 8);
            const max = document.documentElement.scrollHeight - window.innerHeight;
            el.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            cancelAnimationFrame(raf);
        };
    }, [ref]);
}

// ---------------------------------------------------------------------------
// Pílula deslizante: posiciona um indicador sob o botão ativo de um container
// ---------------------------------------------------------------------------
export function SlidingPill({ containerRef, activeSelector = '[data-active="true"]', deps = [] }) {
    const [style, setStyle] = useState({ opacity: 0 });
    useLayoutEffect(() => {
        const measure = () => {
            const container = containerRef.current;
            const active = container?.querySelector(activeSelector);
            if (!container || !active) {
                setStyle(s => ({ ...s, opacity: 0 }));
                return;
            }
            // posição relativa ao container (o botão pode estar dentro de outro elemento "relative")
            const left = active.getBoundingClientRect().left - container.getBoundingClientRect().left + container.scrollLeft;
            setStyle({
                opacity: 1,
                width: active.offsetWidth,
                transform: `translateX(${left}px)`,
            });
        };
        measure();
        window.addEventListener('resize', measure);
        const t = setTimeout(measure, 120); // fontes carregadas podem mudar a largura
        return () => {
            window.removeEventListener('resize', measure);
            clearTimeout(t);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return <span className="nav-pill" style={style} aria-hidden="true" />;
}

// ---------------------------------------------------------------------------
// Odometer Roll: cada dígito rola como um hodômetro (coluna da direita primeiro)
// ---------------------------------------------------------------------------
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function Odometer({ value, className = '', format = v => Number(v).toLocaleString('pt-BR') }) {
    const text = format(value);
    const [shown, setShown] = useState(() => (prefersReducedMotion() ? text : text.replace(/\d/g, '0')));
    const ref = useRef(null);

    useEffect(() => {
        if (prefersReducedMotion()) {
            setShown(text);
            return undefined;
        }
        // só começa a rolar quando o contador aparece na tela
        const el = ref.current;
        if (!el || !('IntersectionObserver' in window)) {
            setShown(text);
            return undefined;
        }
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setShown(text);
                    io.disconnect();
                }
            },
            { threshold: 0.3 }
        );
        io.observe(el);
        return () => io.disconnect();
    }, [text]);

    const chars = shown.split('');
    const digitCount = chars.filter(c => /\d/.test(c)).length;
    let digitIdx = 0;
    return (
        <span ref={ref} className={`odometer ${className}`}>
            <span className="odo-copy">{text}</span>
            <span className="odo-visual" aria-hidden="true">
            {chars.map((ch, i) => {
                if (!/\d/.test(ch)) {
                    return (
                        <span key={`s${i}`} aria-hidden="true">
                            {ch}
                        </span>
                    );
                }
                const fromRight = digitCount - 1 - digitIdx;
                digitIdx++;
                return (
                    <span key={`d${i}`} className="odo-col" aria-hidden="true">
                        <span
                            className="odo-strip"
                            style={{
                                transform: `translateY(-${Number(ch) * 1.1}em)`,
                                transitionDelay: `${fromRight * 70}ms`,
                            }}
                        >
                            {DIGITS.map(d => (
                                <span key={d}>{d}</span>
                            ))}
                        </span>
                    </span>
                );
            })}
            </span>
        </span>
    );
}
