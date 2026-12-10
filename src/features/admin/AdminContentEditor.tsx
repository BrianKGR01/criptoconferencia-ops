'use client';

import {
  CalendarClock,
  Check,
  Image as ImageIcon,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  BookOpen,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useOps } from '@/features/ops/OpsProvider';
import type { DirectoryEntry, DynamicItem, ScheduleItem, ScheduleTrack, Zone } from '@/lib/types/ops';

type ContentSection = 'schedule_items' | 'zones' | 'dynamics' | 'directory_entries';

export function AdminContentEditor({
  onFeedback,
}: {
  onFeedback: (fb: { kind: 'ok' | 'err'; text: string }) => void;
}) {
  const {
    zones,
    scheduleItems,
    dynamics,
    directory,
    setZones,
    setScheduleItems,
    setDynamics,
    setDirectory,
  } = useOps();

  const [section, setSection] = useState<ContentSection>('schedule_items');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  function startEdit(item: Record<string, unknown>) {
    setCreating(false);
    setEditingId(String(item.id));
    setDraft({ ...item });
  }

  function startCreate() {
    setEditingId(null);
    setCreating(true);
    if (section === 'schedule_items') {
      setDraft({
        track: 'staff',
        event_day: '2026-12-12',
        start_time: '09:00:00',
        end_time: '09:30:00',
        title: '',
        speaker: '',
        org: '',
        category: 'Operativo',
        is_sponsor_priority: false,
        notes: '',
        details: '',
        image_url: '',
        sort_order: 99,
      });
    } else if (section === 'directory_entries') {
      setDraft({
        category: 'sponsor',
        name: '',
        subtitle: '',
        zone_id: 'Z7',
        stand_code: '',
        summary: '',
        highlight: '',
        social_handle: '',
        maps_url: '',
        details: '',
        image_url: '',
        sort_order: 99,
      });
    } else if (section === 'dynamics') {
      setDraft({
        code: `D${dynamics.length + 1}`,
        title: '',
        badge: '',
        description: '',
        details: '',
        image_url: '',
        props: [],
        active: true,
      });
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setCreating(false);
    setDraft({});
  }

  async function handleFileUpload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('folder', section);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        onFeedback({ kind: 'err', text: data.error || 'No se pudo subir la foto.' });
        return;
      }
      setDraft((prev) => ({ ...prev, image_url: data.url }));
      onFeedback({ kind: 'ok', text: 'Foto subida a Supabase Storage. Guarda los cambios para publicar.' });
    } catch {
      onFeedback({ kind: 'err', text: 'Error de red al subir la imagen.' });
    } finally {
      setUploading(false);
    }
  }

  async function handleRemovePhoto() {
    const oldUrl = String(draft.image_url || '');
    setDraft((prev) => ({ ...prev, image_url: '' }));
    if (oldUrl) {
      await fetch(`/api/admin/upload?url=${encodeURIComponent(oldUrl)}`, { method: 'DELETE' });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/content', {
        method: creating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          creating ? { entity: section, data: draft } : { entity: section, id: editingId, data: draft }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        onFeedback({ kind: 'err', text: data.error || 'No se pudo guardar.' });
        return;
      }

      const saved = data.item;
      if (section === 'schedule_items') {
        const s = saved as ScheduleItem;
        setScheduleItems((prev) => (creating ? [...prev, s] : prev.map((x) => (x.id === s.id ? s : x))));
      } else if (section === 'zones') {
        const z = saved as Zone;
        setZones((prev) => prev.map((x) => (x.id === z.id ? z : x)));
      } else if (section === 'dynamics') {
        const d = saved as DynamicItem;
        setDynamics((prev) => (creating ? [...prev, d] : prev.map((x) => (x.id === d.id ? d : x))));
      } else if (section === 'directory_entries') {
        const d = saved as DirectoryEntry;
        setDirectory((prev) => (creating ? [...prev, d] : prev.map((x) => (x.id === d.id ? d : x))));
      }

      onFeedback({ kind: 'ok', text: creating ? 'Contenido creado y publicado.' : 'Contenido actualizado en vivo.' });
      cancelEdit();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (section === 'zones') return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/content?entity=${section}&id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        onFeedback({ kind: 'err', text: data.error || 'No se pudo eliminar.' });
        return;
      }
      if (section === 'schedule_items') setScheduleItems((prev) => prev.filter((x) => x.id !== id));
      if (section === 'dynamics') setDynamics((prev) => prev.filter((x) => x.id !== id));
      if (section === 'directory_entries') setDirectory((prev) => prev.filter((x) => x.id !== id));
      onFeedback({ kind: 'ok', text: 'Registro eliminado.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Selector de sección de contenido */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'schedule_items' as const, label: `Cronogramas (${scheduleItems.length})`, icon: CalendarClock },
            { id: 'zones' as const, label: `Áreas Z1–Z8 (${zones.length})`, icon: MapPin },
            { id: 'dynamics' as const, label: `Dinámicas (${dynamics.length})`, icon: Sparkles },
            { id: 'directory_entries' as const, label: `Directorio (${directory.length})`, icon: BookOpen },
          ].map((s) => {
            const Icon = s.icon;
            const active = section === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSection(s.id);
                  cancelEdit();
                }}
                className={`brutal-btn inline-flex min-h-10 items-center gap-1.5 px-3 text-xs font-extrabold uppercase cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {s.label}
              </button>
            );
          })}
        </div>

        {section !== 'zones' && (
          <button
            type="button"
            onClick={startCreate}
            className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--status-ok)] px-3.5 text-xs font-black uppercase text-[#090F24] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo registro
          </button>
        )}
      </div>

      {/* Formulario de Edición / Creación + Upload Supabase Storage */}
      {(editingId || creating) && (
        <form onSubmit={handleSave} className="brutal-box space-y-3 border-[var(--accent-warn)] p-4">
          <div className="flex items-center justify-between border-b-2 border-[var(--border-subtle)] pb-2">
            <h3 className="font-display text-sm font-extrabold uppercase text-[var(--accent-warn)]">
              {creating ? 'Crear nuevo contenido' : 'Editando registro + Foto'}
            </h3>
            <button
              type="button"
              onClick={cancelEdit}
              className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Bloque de Foto (Supabase Storage `event-media`) */}
          <div className="elevated-box flex flex-wrap items-center gap-3 p-3">
            {draft.image_url ? (
              <div className="relative h-20 w-28 shrink-0 overflow-hidden border-2 border-[var(--border-ink)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={String(draft.image_url)}
                  alt="Vista previa"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-20 w-28 shrink-0 items-center justify-center border-2 border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
                <ImageIcon className="h-6 w-6" />
              </div>
            )}

            <div className="flex-1 space-y-2 text-xs">
              <div className="font-mono-num font-extrabold uppercase text-[var(--text-primary)]">
                Fotografía (Supabase Storage · máx 5 MB)
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="brutal-btn inline-flex min-h-9 items-center gap-1.5 bg-[var(--accent-primary)] px-3 text-xs font-extrabold uppercase text-[var(--accent-primary-fg)] cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Subiendo...' : draft.image_url ? 'Cambiar foto' : 'Subir foto'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleFileUpload(f);
                    }}
                  />
                </label>
                {Boolean(draft.image_url) && (
                  <button
                    type="button"
                    onClick={() => void handleRemovePhoto()}
                    className="brutal-btn inline-flex min-h-9 items-center gap-1 bg-[var(--status-danger)] px-3 text-xs font-extrabold uppercase text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Quitar foto
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Campos según sección */}
          {section === 'schedule_items' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={String(draft.title || '')}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Título del bloque / charla"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)] sm:col-span-2"
              />
              <select
                value={String(draft.track || 'staff')}
                onChange={(e) => setDraft((p) => ({ ...p, track: e.target.value as ScheduleTrack }))}
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <option value="staff">Operativo Staff</option>
                <option value="main_stage">Charlas (Principal)</option>
                <option value="workshops">Talleres (~250)</option>
              </select>
              <input
                type="text"
                value={String(draft.event_day || '2026-12-12')}
                onChange={(e) => setDraft((p) => ({ ...p, event_day: e.target.value }))}
                placeholder="YYYY-MM-DD (ej. 2026-12-12)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.start_time || '')}
                onChange={(e) => setDraft((p) => ({ ...p, start_time: e.target.value }))}
                placeholder="Inicio (ej. 09:00:00)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.end_time || '')}
                onChange={(e) => setDraft((p) => ({ ...p, end_time: e.target.value }))}
                placeholder="Fin (ej. 09:45:00)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.speaker || '')}
                onChange={(e) => setDraft((p) => ({ ...p, speaker: e.target.value }))}
                placeholder="Speaker / Responsable"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.org || '')}
                onChange={(e) => setDraft((p) => ({ ...p, org: e.target.value }))}
                placeholder="Empresa / Sponsor / Organización"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.notes || '')}
                onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Indicación corta visible en la línea de tiempo"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <textarea
                rows={4}
                value={String(draft.details || '')}
                onChange={(e) => setDraft((p) => ({ ...p, details: e.target.value }))}
                placeholder="Información detallada completa (se muestra al hacer clic en el bloque)..."
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <label className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={Boolean(draft.is_sponsor_priority)}
                  onChange={(e) => setDraft((p) => ({ ...p, is_sponsor_priority: e.target.checked }))}
                />
                Marcar como PRIORIDAD SPONSOR (llenar sala)
              </label>
            </div>
          )}

          {section === 'zones' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={String(draft.name || '')}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="Nombre del área"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)] sm:col-span-2"
              />
              <input
                type="text"
                value={String(draft.location || '')}
                onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                placeholder="Ubicación física"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.staff_target || '')}
                onChange={(e) => setDraft((p) => ({ ...p, staff_target: e.target.value }))}
                placeholder="Dotación objetivo"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.access_rule || '')}
                onChange={(e) => setDraft((p) => ({ ...p, access_rule: e.target.value }))}
                placeholder="Regla de credenciales / acceso"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <input
                type="text"
                value={String(draft.golden_rule || '')}
                onChange={(e) => setDraft((p) => ({ ...p, golden_rule: e.target.value }))}
                placeholder="Regla de oro"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <textarea
                rows={3}
                value={String(draft.details || '')}
                onChange={(e) => setDraft((p) => ({ ...p, details: e.target.value }))}
                placeholder="Notas detalladas extra para el mapa..."
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
            </div>
          )}

          {section === 'dynamics' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={String(draft.code || '')}
                onChange={(e) => setDraft((p) => ({ ...p, code: e.target.value }))}
                placeholder="Código (ej. D1)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.badge || '')}
                onChange={(e) => setDraft((p) => ({ ...p, badge: e.target.value }))}
                placeholder="Badge (ej. 2x Doble Chance)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                required
                value={String(draft.title || '')}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Título de la dinámica"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)] sm:col-span-2"
              />
              <textarea
                rows={3}
                required
                value={String(draft.description || '')}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Descripción principal"
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <textarea
                rows={3}
                value={String(draft.details || '')}
                onChange={(e) => setDraft((p) => ({ ...p, details: e.target.value }))}
                placeholder="Instrucciones extendidas (visible al abrir detalle)"
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
            </div>
          )}

          {section === 'directory_entries' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={String(draft.name || '')}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="Nombre (ej. Binance)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--text-primary)]"
              />
              <select
                value={String(draft.category || 'sponsor')}
                onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-2 text-xs font-bold text-[var(--text-primary)]"
              >
                <option value="sponsor">Sponsor</option>
                <option value="speaker">Speaker</option>
                <option value="influencer">Influencer</option>
                <option value="community">Comunidad</option>
                <option value="logistics">Almuerzo / Logística</option>
              </select>
              <input
                type="text"
                value={String(draft.subtitle || '')}
                onChange={(e) => setDraft((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Subtítulo / Rol"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.stand_code || '')}
                onChange={(e) => setDraft((p) => ({ ...p, stand_code: e.target.value }))}
                placeholder="Stand (ej. P1)"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={String(draft.summary || '')}
                onChange={(e) => setDraft((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Resumen corto"
                className="h-10 border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
              <textarea
                rows={3}
                value={String(draft.details || '')}
                onChange={(e) => setDraft((p) => ({ ...p, details: e.target.value }))}
                placeholder="Detalles completos..."
                className="border-2 border-[var(--border-ink)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)] sm:col-span-2"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              disabled={saving || uploading}
              className="brutal-btn inline-flex min-h-10 items-center gap-1.5 bg-[var(--status-ok)] px-5 text-xs font-black uppercase text-[#090F24] disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Guardando...' : 'Guardar y publicar'}
            </button>
            <button
              type="button"
              onClick={cancelEdit}
              className="brutal-btn min-h-10 bg-[var(--bg-elevated)] px-4 text-xs font-extrabold uppercase text-[var(--text-primary)] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Lista de registros editables */}
      <div className="brutal-box divide-y-2 divide-[var(--border-subtle)] overflow-hidden">
        {section === 'schedule_items' &&
          scheduleItems.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="brutal-stamp bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                    {item.track} · {item.start_time.slice(0, 5)}
                  </span>
                  <strong className="text-[var(--text-primary)]">{item.title}</strong>
                  {item.image_url && (
                    <span className="font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                      [FOTO]
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(item as unknown as Record<string, unknown>)}
                  className="brutal-btn h-8 bg-[var(--accent-warn)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
                >
                  Editar / Foto
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label="Eliminar bloque"
                  className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-elevated)] text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

        {section === 'zones' &&
          zones.map((z) => (
            <div key={z.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
              <div>
                <span
                  className="brutal-stamp mr-2 px-1.5 py-0.5 text-[10px] font-black text-[#090F24]"
                  style={{ backgroundColor: z.color_hex }}
                >
                  {z.id}
                </span>
                <strong className="text-[var(--text-primary)]">{z.name}</strong>
                {z.image_url && (
                  <span className="ml-2 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                    [FOTO]
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => startEdit(z as unknown as Record<string, unknown>)}
                className="brutal-btn h-8 bg-[var(--accent-warn)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
              >
                Editar / Foto
              </button>
            </div>
          ))}

        {section === 'dynamics' &&
          dynamics.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
              <div>
                <span className="brutal-stamp mr-2 bg-[var(--zone-z6)] px-1.5 py-0.5 text-[10px] font-black text-[#090F24]">
                  {d.code}
                </span>
                <strong className="text-[var(--text-primary)]">{d.title}</strong>
                {d.image_url && (
                  <span className="ml-2 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                    [FOTO]
                  </span>
                )}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(d as unknown as Record<string, unknown>)}
                  className="brutal-btn h-8 bg-[var(--accent-warn)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
                >
                  Editar / Foto
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(d.id)}
                  aria-label="Eliminar dinámica"
                  className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-elevated)] text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

        {section === 'directory_entries' &&
          directory.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
              <div>
                <span className="brutal-stamp mr-2 bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                  {d.category}
                </span>
                <strong className="text-[var(--text-primary)]">{d.name}</strong>
                {d.stand_code && (
                  <span className="ml-1.5 text-[var(--accent-warn)]">({d.stand_code})</span>
                )}
                {d.image_url && (
                  <span className="ml-2 font-mono-num text-[10px] font-bold text-[var(--accent-live)]">
                    [FOTO]
                  </span>
                )}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => startEdit(d as unknown as Record<string, unknown>)}
                  className="brutal-btn h-8 bg-[var(--accent-warn)] px-3 text-[11px] font-extrabold uppercase text-[var(--accent-warn-fg)] cursor-pointer"
                >
                  Editar / Foto
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(d.id)}
                  aria-label="Eliminar registro"
                  className="brutal-btn inline-flex h-8 w-8 items-center justify-center bg-[var(--bg-elevated)] text-[var(--status-danger)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
