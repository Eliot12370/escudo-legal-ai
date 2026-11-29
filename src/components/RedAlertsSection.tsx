import { AlertOctagon, AlertTriangle, ShieldCheck } from 'lucide-react';
import { RedAlert } from '../types/legal';

interface RedAlertsSectionProps {
  alerts: RedAlert[];
}

export function RedAlertsSection({ alerts }: RedAlertsSectionProps) {
  return (
    <section id="alertas" aria-labelledby="alerts-heading" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2
            id="alerts-heading"
            className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]"
          >
            Cláusulas Peligrosas y Costos Ocultos
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Fragmentos textuales detectados que pueden generar cobros inesperados o pérdida de derechos.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0">
          {alerts.length === 0
            ? 'Sin alertas rojas'
            : `${alerts.length} ${alerts.length === 1 ? 'alerta identificada' : 'alertas identificadas'}`}
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-6 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-display font-bold text-base text-emerald-900">
              No se detectaron cláusulas abusivas ni cobros ocultos
            </h3>
            <p className="mt-1 text-sm text-emerald-800 leading-relaxed">
              Las condiciones analizadas mantienen términos razonables. Revisa de todas formas la traducción a español claro para confirmar fechas y montos.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {alerts.map((alert, idx) => {
            const isHigh = alert.severity === 'alta';
            const cardStyle = isHigh
              ? 'bg-rose-50/50 border-rose-200'
              : 'bg-amber-50/50 border-amber-200';
            const labelColor = isHigh ? 'text-rose-700' : 'text-amber-700';
            const quoteBorder = isHigh ? 'border-rose-200/80' : 'border-amber-200/80';
            const Icon = isHigh ? AlertOctagon : AlertTriangle;

            return (
              <article
                key={`${alert.title}-${idx}`}
                className={`border rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 ${cardStyle}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className={`inline-flex items-center gap-1.5 ${labelColor}`}>
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{isHigh ? 'Alerta Roja' : 'Precaución'}</span>
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-[#0B192C]">
                    {alert.title}
                  </h3>

                  <blockquote
                    className={`bg-white border ${quoteBorder} rounded-xl p-3.5 text-xs sm:text-sm text-slate-700 italic leading-relaxed`}
                  >
                    “{alert.exactQuote}”
                  </blockquote>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {alert.plainExplanation}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 text-xs font-medium text-[#0B192C]">
                  <span className="text-slate-500">Impacto directo: </span>
                  <span>{alert.impact}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
