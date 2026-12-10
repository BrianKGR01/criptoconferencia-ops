'use client';

import { MapPin, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StateView } from '@/components/StateView';
import { useOps } from '@/features/ops/OpsProvider';
import type { DirectoryEntry } from '@/lib/types/ops';

type CatFilter = 'all' | DirectoryEntry['category'];

const CATS: Array<{ id: CatFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'sponsor', label: 'Sponsors' },
  { id: 'speaker', label: 'Speakers' },
  { id: 'influencer', label: 'Influencers' },
  { id: 'community', label: 'Comunidades' },
  { id: 'logistics', label: 'Almuerzo' },
];

export function DirectoryView() {
  const { directory } = useOps();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<CatFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      return [item.name, item.subtitle, item.stand_code, item.summary, item.highlight, item.social_handle]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [directory, query, cat]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          Directorio de Bolsillo
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Guía rápida de sponsors, stands, speakers, influencers y restaurante aliado para responder dudas al instante.
        </p>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar Binance, OKX, Meru, Mesa de Pagos, Kaplex..."
          className="h-11 w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {CATS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={`min-h-9 shrink-0 rounded-full px-3.5 text-xs font-bold transition cursor-pointer ${
              cat === c.id
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <StateView
        status={filtered.length === 0 ? 'empty' : 'ready'}
        emptyTitle="Sin coincidencias"
        emptyDescription="Prueba con otro término o limpia el filtro."
        emptyActionLabel="Ver todo el directorio"
        onEmptyAction={() => {
          setQuery('');
          setCat('all');
        }}
      >
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filtered.map((item) => (
            <div key={item.id} className="surface-card p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {item.name}
                  </h3>
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {item.subtitle}
                  </div>
                </div>
                {item.stand_code && (
                  <span className="font-mono-num inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--accent-live)]">
                    <MapPin className="h-3 w-3" />
                    {item.stand_code}
                  </span>
                )}
              </div>
              {item.summary && (
                <p className="mt-2 text-xs text-[var(--text-secondary)]">{item.summary}</p>
              )}
              {item.highlight && (
                <div className="mt-2 rounded-[var(--radius-sm)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                  {item.highlight}
                </div>
              )}
              {item.social_handle && (
                <div className="font-mono-num mt-1.5 text-[11px] text-[var(--accent-warn)]">
                  {item.social_handle}
                </div>
              )}
            </div>
          ))}
        </div>
      </StateView>
    </div>
  );
}
