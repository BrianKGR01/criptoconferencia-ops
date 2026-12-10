'use client';

import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

interface StateViewProps {
  status: 'loading' | 'empty' | 'error' | 'ready';
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  errorMessage?: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}

export function StateView({
  status,
  emptyTitle = 'Sin elementos todavía',
  emptyDescription = 'Cuando existan registros aparecerán aquí automáticamente.',
  emptyActionLabel,
  onEmptyAction,
  errorMessage = 'No pudimos cargar los datos. Verifica tu señal en Fexpocruz.',
  onRetry,
  children,
}: StateViewProps) {
  if (status === 'loading') {
    return (
      <div className="space-y-3" role="status" aria-label="Cargando contenido">
        <div className="h-24 animate-pulse rounded-[var(--radius-lg)] bg-[var(--bg-elevated)]" />
        <div className="h-16 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-elevated)]" />
        <div className="h-16 animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-elevated)]" />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="surface-card border-[var(--status-danger)] p-5 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--status-danger)]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Ocurrió un problema</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{errorMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="surface-card p-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--accent-live)]">
          <Inbox className="h-5 w-5" />
        </div>
        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{emptyTitle}</h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{emptyDescription}</p>
        {emptyActionLabel && onEmptyAction && (
          <button
            type="button"
            onClick={onEmptyAction}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-primary-fg)] cursor-pointer"
          >
            {emptyActionLabel}
          </button>
        )}
      </div>
    );
  }

  return <>{children}</>;
}
