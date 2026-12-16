import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export function LiquidSelect({
    value,
    onChange,
    options,
    placeholder = 'Selecionar...',
    className = '',
    menuClassName = '',
    buttonClassName = '',
    align = 'left',
    disabled = false,
}) {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, width: 180, openUp: false });
    const triggerRef = useRef(null);
    const menuRef = useRef(null);

    const selected = options.find(opt => String(opt.value) === String(value));

    const updatePosition = useCallback(() => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const viewportH = window.innerHeight;
        const viewportW = window.innerWidth;
        const estimatedMenuH = Math.min(options.length * 36 + 16, 260);
        const spaceBelow = viewportH - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const openUp = spaceBelow < estimatedMenuH && spaceAbove > spaceBelow;

        const minWidth = Math.max(rect.width, 180);
        let left = align === 'right' ? rect.right - minWidth : rect.left;
        if (left + minWidth > viewportW - 12) {
            left = Math.max(12, viewportW - minWidth - 12);
        }
        if (left < 12) left = 12;

        setCoords({
            top: openUp ? rect.top - 8 : rect.bottom + 8,
            left,
            width: rect.width,
            openUp,
        });
    }, [align, options.length]);

    useLayoutEffect(() => {
        if (!open) return;
        updatePosition();
    }, [open, updatePosition]);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = e => {
            const insideTrigger = triggerRef.current && triggerRef.current.contains(e.target);
            const insideMenu = menuRef.current && menuRef.current.contains(e.target);
            if (!insideTrigger && !insideMenu) {
                setOpen(false);
            }
        };
        const onKeyDown = e => {
            if (e.key === 'Escape') setOpen(false);
        };
        const onScrollOrResize = () => updatePosition();

        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        window.addEventListener('scroll', onScrollOrResize, true);
        window.addEventListener('resize', onScrollOrResize);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('scroll', onScrollOrResize, true);
            window.removeEventListener('resize', onScrollOrResize);
        };
    }, [open, updatePosition]);

    const menuNode = open
        ? createPortal(
              <div
                  ref={menuRef}
                  role="listbox"
                  onClick={e => e.stopPropagation()}
                  style={{
                      position: 'fixed',
                      top: coords.openUp ? undefined : coords.top,
                      bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
                      left: coords.left,
                      minWidth: Math.max(coords.width, 180),
                      maxWidth: '300px',
                  }}
                  className={`liquid-dropdown-menu max-h-64 overflow-y-auto p-1.5 rounded-2xl z-[9999] ${menuClassName}`}
              >
                  {options.map(opt => {
                      const active = String(opt.value) === String(value);
                      return (
                          <button
                              key={String(opt.value)}
                              type="button"
                              role="option"
                              aria-selected={active}
                              onClick={() => {
                                  onChange(opt.value);
                                  setOpen(false);
                              }}
                              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-left transition-all duration-200 cursor-pointer ${
                                  active
                                      ? 'bg-sky-500/20 text-sky-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] border border-sky-400/30'
                                      : 'text-slate-300 hover:text-white hover:bg-white/[0.07] border border-transparent'
                              }`}
                          >
                              <span className="flex items-center gap-2 min-w-0 truncate">
                                  {opt.dotColor && (
                                      <span
                                          className="w-2 h-2 rounded-full shrink-0 ring-1 ring-white/20"
                                          style={{ backgroundColor: opt.dotColor }}
                                      />
                                  )}
                                  <span className="truncate">{opt.label}</span>
                              </span>
                              {active && (
                                  <svg
                                      className="w-3.5 h-3.5 text-sky-400 shrink-0"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.5"
                                      viewBox="0 0 24 24"
                                  >
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                              )}
                          </button>
                      );
                  })}
              </div>,
              document.body
          )
        : null;

    return (
        <div onClick={e => e.stopPropagation()} className={`relative ${className}`}>
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen(prev => !prev)}
                className={`liquid-select-trigger w-full flex items-center justify-between gap-2.5 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    open ? 'liquid-select-trigger-open' : ''
                } ${buttonClassName}`}
            >
                <span className="flex items-center gap-2 min-w-0 truncate">
                    {selected?.dotColor && (
                        <span
                            className="w-2 h-2 rounded-full shrink-0 ring-1 ring-white/25"
                            style={{ backgroundColor: selected.dotColor }}
                        />
                    )}
                    <span className="truncate">{selected ? selected.label : placeholder}</span>
                </span>
                <svg
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        open ? 'rotate-180 text-sky-300' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </button>
            {menuNode}
        </div>
    );
}
