'use client';

import { ArrowLeft, Download, Printer } from 'lucide-react';
import Link from 'next/link';

export function PrintScheduleToolbar({ scope }: { scope: 'all' | 'main_stage' | 'workshops' }) {
  const pdfHref =
    scope === 'main_stage'
      ? '/docs/Cronograma-Charlas-CriptoConferencia-2026.pdf'
      : scope === 'workshops'
        ? '/docs/Cronograma-Talleres-CriptoConferencia-2026.pdf'
        : '/docs/Cronograma-Completo-CriptoConferencia-2026.pdf';

  return (
    <div className="print:hidden sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 bg-[#090F24] px-4 py-2.5 text-white">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a Ops
        </Link>
        <div className="hidden items-center gap-1.5 text-xs sm:flex">
          <Link
            href="/cronograma/imprimir?scope=all"
            className={`rounded px-2.5 py-1 font-bold ${scope === 'all' ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-white/10'}`}
          >
            Completo
          </Link>
          <Link
            href="/cronograma/imprimir?scope=main_stage"
            className={`rounded px-2.5 py-1 font-bold ${scope === 'main_stage' ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-white/10'}`}
          >
            Charlas
          </Link>
          <Link
            href="/cronograma/imprimir?scope=workshops"
            className={`rounded px-2.5 py-1 font-bold ${scope === 'workshops' ? 'bg-[#2563EB] text-white' : 'text-slate-300 hover:bg-white/10'}`}
          >
            Talleres
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <a
          href={pdfHref}
          download
          className="inline-flex items-center gap-1.5 rounded border border-cyan-400/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
        >
          <Download className="h-3.5 w-3.5" />
          PDF Oficial
        </a>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded bg-[#F58220] px-3.5 py-1.5 text-xs font-extrabold text-[#090F24] hover:opacity-90 cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" />
          Imprimir / Guardar PDF en vivo
        </button>
      </div>
    </div>
  );
}
