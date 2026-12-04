"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Alert, type AlertTone } from "./alert";
import { IconButton } from "./button";

export interface ToastOptions {
  readonly title: string;
  readonly description?: string;
  readonly tone?: AlertTone;
  /** Milliseconds before auto-dismiss. Errors stay until dismissed (WCAG 2.2.1). */
  readonly duration?: number;
}

interface ToastEntry extends ToastOptions {
  readonly id: number;
}

interface ToastContextValue {
  readonly toast: (options: ToastOptions) => number;
  readonly dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const DEFAULT_TOAST_DURATION = 6000;
/**
 * Accessible name of the live region. Deliberately not "Notifications", which names the
 * candidate shell's notifications link (IMP-039).
 */
export const TOAST_REGION_LABEL = "Status messages";

/**
 * Toast notifications. Messages are announced through a polite live region
 * that exists before any toast is added (so screen readers register it), and
 * every toast has a dismiss button. Auto-dismiss pauses while hovered or
 * focused; error toasts never auto-dismiss.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = nextId.current;
    nextId.current += 1;
    setToasts((current) => [...current, { ...options, id }]);
    return id;
  }, []);

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <section
        aria-label={TOAST_REGION_LABEL}
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2 sm:start-auto sm:end-4 sm:w-96"
      >
        {toasts.map((entry) => (
          <ToastItem key={entry.id} entry={entry} onDismiss={dismiss} />
        ))}
      </section>
    </ToastContext.Provider>
  );
}

function ToastItem({ entry, onDismiss }: { entry: ToastEntry; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const tone = entry.tone ?? "info";
  const duration = tone === "error" ? null : (entry.duration ?? DEFAULT_TOAST_DURATION);

  useEffect(() => {
    if (duration === null || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss(entry.id);
    }, duration);
    return () => {
      window.clearTimeout(timer);
    };
  }, [duration, paused, entry.id, onDismiss]);

  return (
    // Pointer and focus handlers only pause auto-dismiss; they are not interactions.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="pointer-events-auto w-full shadow-lg"
      onPointerEnter={() => {
        setPaused(true);
      }}
      onPointerLeave={() => {
        setPaused(false);
      }}
      onFocus={() => {
        setPaused(true);
      }}
      onBlur={() => {
        setPaused(false);
      }}
    >
      <Alert
        tone={tone}
        title={entry.title}
        action={
          <IconButton
            label="Dismiss notification"
            icon="x"
            size="sm"
            onClick={() => {
              onDismiss(entry.id);
            }}
          />
        }
        className="bg-popover"
      >
        {entry.description}
      </Alert>
    </div>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
