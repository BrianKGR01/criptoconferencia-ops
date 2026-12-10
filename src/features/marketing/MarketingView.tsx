'use client';

import { Check, Copy, Lightbulb, Lock, Send, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import type { DynamicSuggestion } from '@/lib/types/ops';

export function MarketingView() {
  const { dynamics, suggestions, settings, profiles, setSuggestions } = useOps();
  const [copied, setCopied] = useState<string | null>(null);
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
    <div className="space-y-4">
      {/* Banner Estratégico */}
      <div className="surface-card overflow-hidden">
        <div className="summit-bar" />
        <div className="p-4 sm:p-5">
          <div className="font-mono-num text-[11px] font-bold uppercase tracking-wider text-[var(--zone-z6)]">
            PLAYBOOK DE MARKETING · 5 DINÁMICAS OBLIGATORIAS
          </div>
          <h2 className="font-display mt-1 text-lg font-bold text-[var(--text-primary)]">
            Impulsar Posts, Reels, X e Historias (NO solo historias)
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Toda publicación participa por el sorteo de las <strong>18:30 (2 Jade Wallet + 2 Trezor)</strong>: Historia = <strong>1x</strong> · Post en Feed, Reel o Post en X = <strong>2x doble chance</strong>.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {['@cripto_conf', '@criptoPP1'].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => copyTag(tag)}
                className="font-mono-num inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-bold text-[var(--accent-live)] cursor-pointer"
              >
                {copied === tag ? <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === tag ? `Copiado ${tag}` : `Copiar ${tag}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Catálogo de 5 Dinámicas */}
      <div className="space-y-3">
        {dynamics.map((d) => (
          <article key={d.id} className="surface-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-num rounded bg-[var(--zone-z6)] px-2 py-0.5 text-xs font-bold text-[var(--brand-midnight)]">
                  {d.code}
                </span>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {d.title}
                </h3>
              </div>
              {d.badge && (
                <span className="font-mono-num rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--accent-warn)]">
                  {d.badge}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{d.description}</p>

            {Array.isArray(d.props) && d.props.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {d.props.map((prop, i) => (
                  <span
                    key={i}
                    className="rounded-[var(--radius-sm)] border border-dashed border-[var(--zone-z6)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-primary)]"
                  >
                    {prop}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Regla transversal */}
      <div className="elevated-box flex items-start gap-2.5 border-l-4 border-l-[var(--accent-warn)] p-3.5 text-xs">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warn)]" />
        <div>
          <strong className="text-[var(--text-primary)]">Regla transversal (Z1–Z8):</strong> El marketing no es solo tarea de Z6; los <strong>25–30 voluntarios</strong> deben invitar a los asistentes a sacarse fotos y etiquetar a <strong>@cripto_conf</strong> en IG y X.
        </div>
      </div>

      {/* Buzón de Sugerencias (con switch de Admin) */}
      <div className="surface-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-[var(--accent-warn)]" />
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
              Buzón de Sugerencias de Dinámicas
            </h3>
          </div>
          <span className="font-mono-num rounded-full bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[var(--text-secondary)]">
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
              className="h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¿Cómo funcionaría en piso o en qué stand?"
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
            {error && <p className="text-xs text-[var(--status-danger)]">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 text-xs font-bold text-[var(--accent-primary-fg)] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {saving ? 'Enviando...' : 'Proponer dinámica'}
            </button>
          </form>
        ) : (
          <div className="elevated-box flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--text-secondary)]">
            <Lock className="h-4 w-4 text-[var(--text-muted)]" />
            El playbook quedó cerrado por coordinación. Sigue las 5 dinámicas oficiales arriba.
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
            {suggestions.map((s) => {
              const author = profiles.find((p) => p.id === s.user_id);
              return (
                <div key={s.id} className="elevated-box px-3 py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-[var(--text-primary)]">{s.title}</strong>
                    <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                      @{author?.nickname || 'voluntario'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--text-secondary)]">{s.description}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
