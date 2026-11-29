import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';
import { LegalAnalysis } from '../types/legal';

interface RiskThermometerCardProps {
  documentType: string;
  alertCount: number;
  thermometer: LegalAnalysis['riskThermometer'];
}

export function RiskThermometerCard({
  documentType,
  alertCount,
  thermometer,
}: RiskThermometerCardProps) {
  const clampedScore = Math.max(1, Math.min(10, Math.round(thermometer.score)));
  const level = thermometer.level;

  const config =
    level === 'Alto'
      ? {
          label: 'Riesgo Alto',
          surfaceClass: 'bg-rose-50/70 border-rose-200',
          textClass: 'text-rose-700',
          scoreBgClass: 'bg-rose-600 text-white',
          Icon: ShieldAlert,
        }
      : level === 'Medio'
      ? {
          label: 'Riesgo Medio',
          surfaceClass: 'bg-amber-50/70 border-amber-200',
          textClass: 'text-amber-700',
          scoreBgClass: 'bg-amber-600 text-white',
          Icon: AlertTriangle,
        }
      : {
          label: 'Riesgo Bajo',
          surfaceClass: 'bg-emerald-50/70 border-emerald-200',
          textClass: 'text-emerald-700',
          scoreBgClass: 'bg-emerald-600 text-white',
          Icon: ShieldCheck,
        };

  const { Icon } = config;

  return (
    <section
      id="termometro"
      aria-labelledby="thermometer-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
            <span>{documentType}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {alertCount === 1 ? '1 alerta detectada' : `${alertCount} alertas detectadas`}
            </span>
          </div>
          <h2
            id="thermometer-heading"
            className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]"
          >
            Termómetro de Riesgo
          </h2>
          <p className="text-base text-slate-700 leading-relaxed">
            {thermometer.summary}
          </p>
        </div>

        <div
          className={`flex items-center gap-4 px-5 py-4 rounded-xl border shrink-0 ${config.surfaceClass}`}
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center font-mono text-xl font-bold tabular-nums shrink-0 ${config.scoreBgClass}`}
          >
            {clampedScore}
          </div>
          <div>
            <div className={`flex items-center gap-1.5 font-display font-bold text-base ${config.textClass}`}>
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{config.label}</span>
            </div>
            <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
              Índice {clampedScore} de 10
            </p>
          </div>
        </div>
      </div>

      {/* 10-step visual thermometer scale */}
      <div className="mt-7 pt-6 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-2.5">
          <span>Seguro (1–3)</span>
          <span>Precaución (4–6)</span>
          <span>Peligroso (7–10)</span>
        </div>
        <div
          className="grid grid-cols-10 gap-1.5"
          role="img"
          aria-label={`Termómetro de riesgo: ${clampedScore} sobre 10, nivel ${level}`}
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const step = idx + 1;
            const isActive = step <= clampedScore;
            let barColor = 'bg-slate-100';
            if (isActive) {
              if (step <= 3) barColor = 'bg-emerald-500';
              else if (step <= 6) barColor = 'bg-amber-500';
              else barColor = 'bg-rose-500';
            }
            return (
              <div key={step} className="space-y-1.5">
                <div
                  className={`h-3 rounded-sm transition-colors ${barColor}`}
                />
                <span
                  className={`block text-center text-[11px] font-mono tabular-nums ${
                    step === clampedScore
                      ? 'font-bold text-[#0B192C]'
                      : 'text-slate-400'
                  }`}
                >
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
