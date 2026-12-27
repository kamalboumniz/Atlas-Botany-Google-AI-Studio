import React, { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let openDialogCount = 0;

interface AccessibleDialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  variant?: 'modal' | 'drawer-end' | 'drawer-start';
  maxWidthClass?: string;
  className?: string;
  scrollResetKey?: string | number | null;
  children: React.ReactNode;
}

export function AccessibleDialog({
  open,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  variant = 'modal',
  maxWidthClass = 'max-w-lg',
  className = '',
  scrollResetKey,
  children,
}: AccessibleDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (open && scrollResetKey !== undefined && panelRef.current) {
      panelRef.current.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [open, scrollResetKey]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openDialogCount += 1;

    const mainShell = document.getElementById('app-main-shell');
    const prevOverflow = document.body.style.overflow;
    if (openDialogCount === 1) {
      document.body.style.overflow = 'hidden';
      mainShell?.setAttribute('inert', '');
    }

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const firstFocusable = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (firstFocusable || panel).focus({ preventScroll: true });
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null || el === document.activeElement
        );
        if (focusables.length === 0) {
          event.preventDefault();
          panel.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || active === panel || !panel.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (active === last || !panel.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      openDialogCount = Math.max(0, openDialogCount - 1);
      if (openDialogCount === 0) {
        document.body.style.overflow = prevOverflow;
        mainShell?.removeAttribute('inert');
        const prevEl = previousFocusRef.current;
        if (prevEl && prevEl.isConnected && typeof prevEl.focus === 'function') {
          window.setTimeout(() => {
            if (openDialogCount === 0 && prevEl.isConnected) {
              prevEl.focus({ preventScroll: true });
            }
          }, 0);
        }
      }
    };
  }, [open]);

  if (!open) return null;

  if (variant === 'drawer-end' || variant === 'drawer-start') {
    const alignClass = variant === 'drawer-end' ? 'justify-end' : 'justify-start';
    const borderClass = variant === 'drawer-end' ? 'border-s' : 'border-e';
    const animClass = variant === 'drawer-end' ? 'animate-drawer-end' : 'animate-drawer-start';
    return (
      <div
        className={`fixed inset-0 z-50 flex ${alignClass} bg-[#181D15]/48 backdrop-blur-xs animate-backdrop-in`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className={`w-full ${maxWidthClass} bg-[#E5ECE0] h-full flex flex-col shadow-[0_24px_64px_rgba(24,29,21,0.3)] ${borderClass} border-[#BAC6B0] outline-none ${animClass} ${className}`}
        >
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#181D15]/54 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-backdrop-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={`bg-[#E5ECE0] w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto border border-[#BAC6B0] shadow-[0_28px_72px_rgba(24,29,21,0.32)] relative outline-none animate-modal-in ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
