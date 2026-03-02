import { useState, useRef, useCallback, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';

type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

interface TooltipProps {
  /** Text shown in the tooltip popup */
  content: string;
  children: ReactNode;
  /** Where the tooltip appears relative to the wrapped element */
  position?: TooltipPosition;
  /** Delay in ms before showing (default 200ms to prevent flicker) */
  delay?: number;
}

const GAP = 6; // px between trigger and tooltip

/**
 * Portal-based tooltip that renders at document.body level.
 * Uses fixed positioning and getBoundingClientRect() to escape
 * all overflow containers. Auto-flips when near viewport edges.
 */
export function Tooltip({
  content,
  children,
  position = 'top',
  delay = 200,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [resolvedPosition, setResolvedPosition] = useState<TooltipPosition>(position);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    timeoutRef.current = setTimeout(() => setVisible(true), delay);
  }, [delay]);

  const hide = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setVisible(false);
  }, []);

  // Calculate position after tooltip is rendered (needs its dimensions)
  useLayoutEffect(() => {
    if (!visible || !triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let finalPos = position;
    let top = 0;
    let left = 0;

    // Try preferred position, flip if it would go off-screen
    const fits = (pos: TooltipPosition): boolean => {
      switch (pos) {
        case 'top':
          return triggerRect.top - tooltipRect.height - GAP >= 0;
        case 'bottom':
          return triggerRect.bottom + tooltipRect.height + GAP <= vh;
        case 'left':
          return triggerRect.left - tooltipRect.width - GAP >= 0;
        case 'right':
          return triggerRect.right + tooltipRect.width + GAP <= vw;
      }
    };

    const opposites: Record<TooltipPosition, TooltipPosition> = {
      top: 'bottom',
      bottom: 'top',
      left: 'right',
      right: 'left',
    };

    if (!fits(position)) {
      finalPos = opposites[position];
      // If opposite doesn't fit either, fall back to bottom
      if (!fits(finalPos)) {
        finalPos = 'bottom';
      }
    }

    // Calculate coordinates based on resolved position
    switch (finalPos) {
      case 'top':
        top = triggerRect.top - tooltipRect.height - GAP;
        left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        break;
      case 'bottom':
        top = triggerRect.bottom + GAP;
        left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2;
        break;
      case 'left':
        top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        left = triggerRect.left - tooltipRect.width - GAP;
        break;
      case 'right':
        top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2;
        left = triggerRect.right + GAP;
        break;
    }

    // Clamp to viewport edges
    left = Math.max(4, Math.min(left, vw - tooltipRect.width - 4));
    top = Math.max(4, Math.min(top, vh - tooltipRect.height - 4));

    setCoords({ top, left });
    setResolvedPosition(finalPos);
  }, [visible, position]);

  return (
    <div
      ref={triggerRef}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      {children}
      {visible &&
        createPortal(
          <div
            ref={tooltipRef}
            className="fixed z-[10000] px-2 py-1 text-[10px] text-white bg-slate-900 rounded shadow-lg whitespace-nowrap pointer-events-none"
            style={{ top: coords.top, left: coords.left }}
            data-tooltip-position={resolvedPosition}
          >
            {content}
          </div>,
          document.body,
        )}
    </div>
  );
}
