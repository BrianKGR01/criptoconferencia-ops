'use client';

import { ChevronRight, ExternalLink, Image as ImageIcon, MapPin, Search, X } from 'lucide-react';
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
  const [selected, setSelected] = useState<DirectoryEntry | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return directory.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      return [
        item.name,
        item.subtitle,
        item.stand_code,
        item.summary,
        item.highlight,
        item.social_handle,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [directory, query, cat]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-extrabold uppercase text-[var(--text-primary)]">
            Directorio de Bolsillo
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Guía rápida de sponsors, stands, speakers, influencers y restaurante aliado. Toca cualquier registro para ver ficha y foto.
          </p>
        </div>
        <span className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-extrabold text-[var(--text-primary)]">
          {filtered.length} REGISTROS
        </span>
      </div>

      {/* Buscador + Filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar Binance, OKX, Meru, Mesa de Pagos, Kaplex..."
            className="h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] pl-10 pr-4 text-sm font-semibold text-[var(--text-primary)] outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`brutal-btn min-h-10 shrink-0 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                cat === c.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista editorial tabular (sin card soup) */}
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
        <div className="brutal-box divide-y-2 divide-[var(--border-subtle)] overflow-hidden">
          {filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group flex w-full items-center justify-between gap-3 bg-[var(--bg-surface)] px-4 py-3 text-left transition hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)] group-hover:text-[var(--accent-live)]">
                    {item.name}
                  </h3>
                  {item.stand_code && (
                    <span className="brutal-stamp bg-[var(--accent-warn)] px-1.5 py-0.5 text-[10px] font-black text-[var(--accent-warn-fg)]">
                      {item.stand_code}
                    </span>
                  )}
                  {item.zone_id && (
                    <span className="font-mono-num text-[10px] font-bold uppercase text-[var(--accent-live)]">
                      <MapPin className="mr-0.5 inline h-3 w-3" />
                      {item.zone_id}
                    </span>
                  )}
                  {item.image_url && (
                    <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                      <ImageIcon className="h-3 w-3" /> FOTO
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
                  {item.subtitle ? `${item.subtitle} — ` : ''}
                  {item.summary}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
            </button>
          ))}
        </div>
      </StateView>

      {/* Modal Detalle de Directorio */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Detalle del directorio"
        >
          <div className="brutal-box flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--bg-elevated)] px-4 py-3">
              <span className="font-mono-num text-xs font-black uppercase text-[var(--accent-live)]">
                {selected.category} {selected.stand_code ? `· ${selected.stand_code}` : ''}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Cerrar detalle"
                className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {selected.image_url && (
                <div className="overflow-hidden border-2 border-[var(--border-ink)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.image_url}
                    alt={selected.name}
                    className="max-h-60 w-full object-cover"
                  />
                </div>
              )}

              <div>
                <h2 className="font-display text-xl font-extrabold uppercase text-[var(--text-primary)]">
                  {selected.name}
                </h2>
                {selected.subtitle && (
                  <p className="text-xs font-bold text-[var(--accent-live)]">{selected.subtitle}</p>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-primary)]">{selected.summary}</p>

              {selected.highlight && (
                <div className="border-l-4 border-[var(--accent-warn)] bg-[var(--bg-elevated)] p-3 text-xs font-bold text-[var(--text-primary)]">
                  {selected.highlight}
                </div>
              )}

              {selected.details && (
                <p className="whitespace-pre-line border-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                  {selected.details}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                {selected.zone_id && (
                  <span className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 font-bold text-[var(--text-primary)]">
                    Ubicación: Área {selected.zone_id}
                  </span>
                )}
                {selected.social_handle && (
                  <span className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 font-bold text-[var(--accent-live)]">
                    {selected.social_handle}
                  </span>
                )}
                {selected.maps_url && (
                  <a
                    href={selected.maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brutal-btn inline-flex h-8 items-center gap-1 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)]"
                  >
                    Google Maps <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
