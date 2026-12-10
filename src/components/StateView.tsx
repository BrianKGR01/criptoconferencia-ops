'use client';

import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';

interface StateViewProps {
  status: 'loading' | 'empty' | 'error' | 'ready';
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  errorMessage?: string;
  onRetry?: () => void;
  children?: ReactNode;
}

export function StateView({
  status,
  emptyTitle = 'Sin elementos por mostrar',
  emptyDescription = 'Cuando existan registros aparecerán aquí automáticamente.',
  emptyActionLabel,
  onEmptyAction,
  errorMessage = 'No pudimos cargar esta sección. Verifica tu conexión.',
  onRetry,
  children,
}: StateViewProps) {
  if (status === 'loading') {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Cargando contenido">
        <div className="h-16 animate-pulse border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-16 animate-pulse border-2 border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="brutal-box flex flex-col items-start gap-3 border-[var(--status-danger)] p-5"
      >
        <div className="flex items-center gap-2 text-[var(--status-danger)]">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="font-display text-base font-bold uppercase">Error de conexión</h3>
        </div>
        <p className="text-sm text-[var(--text-secondary)]">{errorMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="brutal-btn inline-flex min-h-10 items-center gap-2 bg-[var(--accent-primary)] px-4 text-xs font-bold uppercase text-[var(--accent-primary-fg)] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="flex flex-col items-start gap-2 border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2 text-[var(--accent-live)]">
          <Inbox className="h-5 w-5" />
          <h3 className="font-display text-base font-bold uppercase text-[var(--text-primary)]">
            {emptyTitle}
          </h3>
        </div>
        <p className="max-w-md text-xs text-[var(--text-secondary)]">{emptyDescription}</p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="brutal-btn mt-2 inline-flex min-h-10 items-center bg-[var(--accent-warn)] px-4 text-xs font-bold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
