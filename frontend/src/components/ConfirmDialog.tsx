'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

type ConfirmInput = string | ConfirmOptions;

interface ConfirmContextValue {
  confirm: (input: ConfirmInput) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface ConfirmProviderProps {
  children: ReactNode;
}

export function ConfirmProvider({ children }: ConfirmProviderProps) {
  const [state, setState] = useState<ConfirmState | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const confirm = useCallback<ConfirmContextValue['confirm']>((input) => {
    const opts = typeof input === 'string' ? { message: input } : input;
    return new Promise<boolean>((resolve) => {
      if (typeof document !== 'undefined') {
        previouslyFocused.current = document.activeElement as HTMLElement | null;
      }
      setState({ ...opts, resolve });
    });
  }, []);

  const close = useCallback(
    (result: boolean) => {
      setState((current) => {
        if (current) current.resolve(result);
        return null;
      });
    },
    []
  );

  useEffect(() => {
    if (!state) {
      previouslyFocused.current?.focus?.();
      return;
    }
    const focusTarget = state.danger ? cancelBtnRef.current : confirmBtnRef.current;
    focusTarget?.focus();

    function onKey(e: KeyboardEvent): void {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state, close]);

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      {state && (
        <div
          className="confirm-backdrop"
          role="presentation"
          onClick={() => close(false)}
        >
          <div
            className="confirm-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-title" className="confirm-title">
              {state.title ?? '确认操作'}
            </h3>
            <p id="confirm-message" className="confirm-message">
              {state.message}
            </p>
            <div className="confirm-actions">
              <button
                ref={cancelBtnRef}
                type="button"
                className="confirm-btn confirm-btn-cancel"
                onClick={() => close(false)}
              >
                {state.cancelLabel ?? '取消'}
              </button>
              <button
                ref={confirmBtnRef}
                type="button"
                className={
                  state.danger
                    ? 'confirm-btn confirm-btn-danger'
                    : 'confirm-btn confirm-btn-primary'
                }
                onClick={() => close(true)}
              >
                {state.confirmLabel ?? '确认'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue['confirm'] {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx.confirm;
}
