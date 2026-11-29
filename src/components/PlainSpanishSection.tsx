import { CheckCircle2, FileCheck2, LogOut } from 'lucide-react';
import { LegalAnalysis } from '../types/legal';

interface PlainSpanishSectionProps {
  plainSpanish: LegalAnalysis['plainSpanish'];
}

export function PlainSpanishSection({ plainSpanish }: PlainSpanishSectionProps) {
  return (
    <section
      id="traduccion"
      aria-labelledby="plain-spanish-heading"
      className="space-y-4"
    >
      <div>
        <h2
          id="plain-spanish-heading"
          className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]"
        >
          Traducción a Español Claro
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Lo que realmente te comprometes a cumplir, tus reglas de salida y los puntos seguros del documento.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Obligations & Cancellation */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-[#0B192C] font-display font-bold text-base mb-4">
              <FileCheck2 className="w-5 h-5 text-[#0B192C] shrink-0" aria-hidden="true" />
              <h3>Tus obligaciones reales</h3>
            </div>
            <ul className="divide-y divide-slate-100">
              {plainSpanish.userObligations.map((item, index) => (
                <li
                  key={index}
                  className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-sm sm:text-base text-slate-700 leading-relaxed"
                >
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums mt-1 shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-slate-200">
            <div className="flex items-center gap-2 text-[#0B192C] font-display font-bold text-base mb-2">
              <LogOut className="w-4 h-4 text-[#0B192C] shrink-0" aria-hidden="true" />
              <h3>Qué pasa si quieres cancelar</h3>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              {plainSpanish.cancellationRules}
            </p>
          </div>
        </div>

        {/* Safe Zones (Emerald) */}
        <div className="lg:col-span-5 bg-emerald-50/60 border border-emerald-200 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center gap-2 text-emerald-900 font-display font-bold text-base mb-4">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <h3>Zonas seguras y puntos claros</h3>
          </div>

          {plainSpanish.safePoints.length > 0 ? (
            <ul className="space-y-3">
              {plainSpanish.safePoints.map((point, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2.5 text-sm sm:text-base text-emerald-950 leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-1"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-emerald-900/80 leading-relaxed">
              Este documento ofrece pocas garantías explícitas a favor del usuario. Revisa las alertas rojas antes de aceptarlo.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
