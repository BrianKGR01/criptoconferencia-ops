import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { formatHm } from '@/lib/time/bolivia';
import type { ScheduleItem } from '@/lib/types/ops';
import { PrintScheduleToolbar } from './PrintScheduleToolbar';

export const dynamic = 'force-dynamic';

type Scope = 'all' | 'main_stage' | 'workshops';

function parseScope(raw?: string | string[]): Scope {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === 'main_stage' || val === 'workshops') return val;
  return 'all';
}

export default async function CronogramaImprimirPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string | string[] }>;
}) {
  const sp = await searchParams;
  const scope = parseScope(sp.scope);

  const admin = createAdminSupabaseClient();
  const { data } = await admin
    .from('schedule_items')
    .select('*')
    .order('event_day', { ascending: true })
    .order('start_time', { ascending: true })
    .order('sort_order', { ascending: true });

  const allItems = (data ?? []) as ScheduleItem[];
  const staff = allItems.filter((i) => i.track === 'staff');
  const mainStage = allItems.filter((i) => i.track === 'main_stage');
  const workshops = allItems.filter((i) => i.track === 'workshops');

  const sections: Array<{
    id: string;
    title: string;
    badge: string;
    note: string;
    items: ScheduleItem[];
  }> = [];

  if (scope === 'all') {
    sections.push({
      id: 'staff',
      title: 'Operativo Staff y Voluntarios',
      badge: 'VIE 11 (18:00) + SÁB 12 (06:30–19:00)',
      note: 'Citación obligatoria 07:00 AM · Almuerzo escalonado afuera en 3 tandas (12:00 / 12:40 / 13:20).',
      items: staff,
    });
  }
  if (scope === 'all' || scope === 'main_stage') {
    sections.push({
      id: 'main_stage',
      title: 'Charlas — Escenario Principal (500 sillas)',
      badge: 'SÁBADO 12 DIC · 08:30 A 19:15',
      note: 'Bloques frontales 150 · 200 · 150 · 2 primeras filas reservadas exclusivamente para Manilla VIP / Speakers / Sponsors.',
      items: mainStage,
    });
  }
  if (scope === 'all' || scope === 'workshops') {
    sections.push({
      id: 'workshops',
      title: 'Talleres Prácticos — Sala de Talleres (260 sillas)',
      badge: 'SÁBADO 12 DIC · 09:40 A 19:00',
      note: 'Puerta única estricta (Z3): acceso exclusivo con Gafete de Talleres o Manilla VIP (120 + 140 sillas).',
      items: workshops,
    });
  }

  const docTitle =
    scope === 'main_stage'
      ? 'Cronograma Oficial de Charlas'
      : scope === 'workshops'
        ? 'Cronograma Oficial de Talleres'
        : 'Cronograma Completo Oficial';

  return (
    <div className="min-h-screen bg-slate-200 pb-10 text-[#141B34] print:bg-white print:pb-0">
      <PrintScheduleToolbar scope={scope} />

      <main className="mx-auto my-6 max-w-[215.9mm] bg-white shadow-xl print:my-0 print:max-w-none print:shadow-none">
        {/* Cabecera Summit Oficial */}
        <header
          className="relative overflow-hidden border-b-4 border-[#F58220] px-7 py-5 text-white"
          style={{
            background: 'linear-gradient(135deg, #090F24 0%, #0F1B3D 55%, #0F468C 100%)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#22D3EE] uppercase">
                DOCUMENTO OFICIAL EN VIVO · CRIPTO CONFERENCIA 2026 (7ª EDICIÓN)
              </div>
              <div className="mt-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/logo-dark.png"
                  alt="Cripto Conferencia 2026"
                  className="h-9 w-auto"
                />
              </div>
            </div>
            <div className="text-right font-mono text-[11px]">
              <div className="inline-block rounded-full border border-cyan-400/40 bg-white/10 px-3 py-1 text-slate-100">
                Sábado <strong>12 DIC 2026 · Pabellón Brasil (Fexpocruz)</strong>
              </div>
              <div className="mt-1.5 text-[10px] text-amber-200">
                Santa Cruz de la Sierra, Bolivia · criptoconferencia.net
              </div>
            </div>
          </div>
        </header>

        <div className="space-y-6 px-7 py-6">
          <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#090F24]">{docTitle}</h1>
              <p className="mt-0.5 text-xs text-slate-600">
                Actualizado en tiempo real desde la plataforma operativa · Pabellón Brasil (81,5 m)
              </p>
            </div>
            <span className="rounded border border-blue-200 bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold text-[#0F468C]">
              {sections.reduce((acc, s) => acc + s.items.length, 0)} BLOQUES
            </span>
          </div>

          {sections.map((sec) => (
            <section key={sec.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-md bg-[#090F24] px-3.5 py-2 text-white">
                <h2 className="font-display text-sm font-bold uppercase tracking-wide">
                  {sec.title}
                </h2>
                <span className="font-mono text-[10px] font-bold text-[#22D3EE]">{sec.badge}</span>
              </div>

              <div className="rounded border border-amber-300 border-l-4 border-l-[#F58220] bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
                {sec.note}
              </div>

              <div className="overflow-hidden rounded-b-md border border-slate-200">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100 font-mono text-[10px] uppercase text-slate-700">
                      <th className="w-24 px-3 py-2">Horario</th>
                      <th className="px-3 py-2">Actividad / Charla</th>
                      <th className="w-48 px-3 py-2">Speaker / Organización</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sec.items.map((item) => (
                      <tr
                        key={item.id}
                        className={
                          item.is_sponsor_priority
                            ? 'bg-orange-50/80'
                            : item.category?.toLowerCase().includes('networking') ||
                                item.category?.toLowerCase().includes('almuerzo')
                              ? 'bg-sky-50/70'
                              : 'odd:bg-white even:bg-slate-50/60'
                        }
                      >
                        <td className="px-3 py-2 align-top font-mono text-[11px] font-bold text-[#0F468C]">
                          {item.event_day === '2026-12-11' ? 'VIE 11 · ' : ''}
                          {formatHm(item.start_time)}
                          <div className="text-[10px] font-normal text-slate-500">
                            a {formatHm(item.end_time)}
                          </div>
                        </td>
                        <td className="px-3 py-2 align-top">
                          <div className="mb-0.5 flex flex-wrap gap-1">
                            {item.is_sponsor_priority && (
                              <span className="rounded bg-[#F58220] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                                SPONSOR
                              </span>
                            )}
                            {item.category && (
                              <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#0F468C]">
                                {item.category}
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-[#090F24]">{item.title}</div>
                          {item.notes && (
                            <div className="mt-0.5 text-[10px] text-slate-600">{item.notes}</div>
                          )}
                        </td>
                        <td className="px-3 py-2 align-top text-[11px] text-slate-800">
                          <div className="font-semibold">{item.speaker || '—'}</div>
                          {item.org && <div className="text-[10px] text-slate-500">{item.org}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-7 py-3 font-mono text-[10px] text-slate-500">
          <span>
            <strong className="text-[#090F24]">criptoconferencia.net</strong> · IG / X:{' '}
            <strong className="text-[#090F24]">@cripto_conf</strong>
          </span>
          <span>Pabellón Brasil · Fexpocruz · Santa Cruz, Bolivia</span>
        </footer>
      </main>
    </div>
  );
}
