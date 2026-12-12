'use client';

import { Check, ChevronRight, Copy, Image as ImageIcon, Lightbulb, Lock, Send, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import type { DynamicItem, DynamicSuggestion } from '@/lib/types/ops';

export function MarketingView() {
  const { dynamics, suggestions, settings, profiles, setSuggestions } = useOps();
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedDyn, setSelectedDyn] = useState<DynamicItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function copyTag(tag: string) {
    void navigator.clipboard?.writeText(tag);
    setCopied(tag);
    setTimeout(() => setCopied(null), 1600);
  }

  async function submitSuggestion(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/dynamics/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo enviar la sugerencia.');
        return;
      }
      if (data.suggestion) {
        setSuggestions((prev) => [data.suggestion as DynamicSuggestion, ...prev]);
        setTitle('');
        setDescription('');
      }
    } catch {
      setError('Error de red al enviar sugerencia.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Encabezado Estratégico */}
      <section className="brutal-box overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b-2 border-[var(--border-ink)] bg-[var(--zone-z6)] px-3 py-2 text-[#090F24] sm:gap-2 sm:px-4">
          <span className="font-mono-num text-[11px] font-black uppercase sm:text-xs">
            PLAYBOOK DE MARKETING · 5 DINÁMICAS
          </span>
          <span className="font-mono-num border border-[#090F24] bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase">
            SORTEO 18:30 · 2 JADE + 2 TREZOR
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:gap-4 sm:p-5">
          <div className="max-w-2xl">
            <h1 className="font-display text-base font-extrabold uppercase text-[var(--text-primary)] sm:text-xl">
              Impulsar Posts, Reels, X e Historias
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Historia etiquetando <strong>@cripto_conf + @criptoPP1</strong> = <strong>1x ticket</strong> ·{' '}
              <strong>Post en Feed, Reel o Post en X</strong> = <strong>2x doble oportunidad</strong>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {['@cripto_conf', '@criptoPP1'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => copyTag(tag)}
                className="brutal-btn font-mono-num inline-flex min-h-10 items-center gap-1.5 bg-[var(--bg-elevated)] px-3.5 text-xs font-extrabold text-[var(--accent-live)] cursor-pointer"
              >
                {copied === tag ? (
                  <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied === tag ? `Copiado ${tag}` : `Copiar ${tag}`}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Layout Desktop 2 columnas: 5 Dinámicas en lista editorial (7 cols) + Buzón (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {/* Lista estructurada SIN sopa de cards */}
          <div className="brutal-box divide-y-2 divide-[var(--border-subtle)] overflow-hidden">
            {dynamics.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedDyn(d)}
                className="group flex w-full items-start justify-between gap-3 bg-[var(--bg-surface)] p-4 text-left transition hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="brutal-stamp bg-[var(--zone-z6)] px-2 py-0.5 text-[11px] font-black text-[#090F24]">
                      {d.code}
                    </span>
                    <h2 className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)] group-hover:text-[var(--accent-live)] sm:text-base">
                      {d.title}
                    </h2>
                    {d.badge && (
                      <span className="font-mono-num text-[10px] font-extrabold uppercase text-[var(--accent-warn)]">
                        [{d.badge}]
                      </span>
                    )}
                    {d.image_url && (
                      <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                        <ImageIcon className="h-3 w-3" /> FOTO
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {d.description}
                  </p>
                  {Array.isArray(d.props) && d.props.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {d.props.map((prop, i) => (
                        <span
                          key={i}
                          className="border border-dashed border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[11px] font-bold text-[var(--text-primary)]"
                        >
                          {prop}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" />
              </button>
            ))}
          </div>

          {/* Regla transversal */}
          <div className="brutal-box flex items-start gap-2.5 border-l-8 border-l-[var(--accent-warn)] p-3.5 text-xs">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
            <p className="text-[var(--text-primary)]">
              <strong>Regla transversal:</strong> El marketing no es solo tarea de Z6; los{' '}
              <strong>25–30 voluntarios</strong> invitan activamente a los asistentes a subir foto/video etiquetando a{' '}
              <strong>@cripto_conf</strong> en Instagram y X durante toda la jornada.
            </p>
          </div>
        </div>

        {/* Buzón de sugerencias */}
        <section className="brutal-box h-fit p-4 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2 border-b-2 border-[var(--border-subtle)] pb-2.5">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-[var(--accent-warn)]" />
              <h3 className="font-display text-sm font-extrabold uppercase text-[var(--text-primary)]">
                Buzón de Ideas / Sugerencias
              </h3>
            </div>
            <span className="brutal-stamp bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[var(--text-primary)]">
              {settings.suggestions_enabled ? 'Abierto' : 'Cerrado'}
            </span>
          </div>

          {settings.suggestions_enabled ? (
            <form onSubmit={submitSuggestion} className="space-y-2.5">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Título corto de tu idea para foto o reel..."
                className="h-11 w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] outline-none"
              />
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="¿Cómo funcionaría en piso o en qué stand?"
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] outline-none"
              />
              {error && <p className="text-xs font-bold text-[var(--status-danger)]">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--accent-primary)] px-4 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {saving ? 'Enviando...' : 'Proponer dinámica'}
              </button>
            </form>
          ) : (
            <div className="elevated-box flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--text-secondary)]">
              <Lock className="h-4 w-4 text-[var(--text-muted)]" />
              El playbook quedó cerrado por coordinación. Sigue las 5 dinámicas oficiales.
            </div>
          )}

          {suggestions.length > 0 && (
            <div className="mt-4 divide-y-2 divide-[var(--border-subtle)] border-t-2 border-[var(--border-subtle)] pt-2">
              {suggestions.map((s) => {
                const author = profiles.find((p) => p.id === s.user_id);
                return (
                  <div key={s.id} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[var(--text-primary)]">{s.title}</strong>
                      <span className="font-mono-num text-[10px] font-bold text-[var(--text-muted)]">
                        @{author?.nickname || 'voluntario'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[var(--text-secondary)]">{s.description}</p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal de Detalle de Dinámica */}
      {selectedDyn && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Detalle de dinámica"
        >
          <div className="brutal-box flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] bg-[var(--zone-z6)] px-4 py-3 text-[#090F24]">
              <span className="font-mono-num text-xs font-black uppercase">
                {selectedDyn.code} · {selectedDyn.badge || 'DINÁMICA OFICIAL'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDyn(null)}
                aria-label="Cerrar detalle de dinámica"
                className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-white text-[#090F24] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {selectedDyn.image_url && (
                <div className="overflow-hidden border-2 border-[var(--border-ink)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedDyn.image_url}
                    alt={selectedDyn.title}
                    className="max-h-60 w-full object-cover"
                  />
                </div>
              )}
              <h3 className="font-display text-xl font-extrabold uppercase text-[var(--text-primary)]">
                {selectedDyn.title}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                {selectedDyn.description}
              </p>
              {selectedDyn.details && (
                <p className="whitespace-pre-line border-2 border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                  {selectedDyn.details}
                </p>
              )}
              {Array.isArray(selectedDyn.props) && selectedDyn.props.length > 0 && (
                <div>
                  <div className="mb-1.5 font-mono-num text-[10px] font-extrabold uppercase text-[var(--text-muted)]">
                    Frases / Materiales clave
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedDyn.props.map((p, idx) => (
                      <span
                        key={idx}
                        className="brutal-stamp bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
