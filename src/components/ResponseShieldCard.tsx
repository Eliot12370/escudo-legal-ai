import { useState } from 'react';
import { Check, Copy, RotateCcw, Shield } from 'lucide-react';
import { LegalAnalysis } from '../types/legal';

interface ResponseShieldCardProps {
  shield: LegalAnalysis['responseShield'];
  onReset: () => void;
}

export function copyTextToClipboard(value: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard
      .writeText(value)
      .then(() => true)
      .catch(() => fallbackCopy(value));
  }
  return Promise.resolve(fallbackCopy(value));
}

function fallbackCopy(value: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ResponseShieldCard({ shield, onReset }: ResponseShieldCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const fullText = `Asunto: ${shield.subject}\n\n${shield.message}`;
    const success = await copyTextToClipboard(fullText);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section
      id="escudo"
      aria-labelledby="shield-heading"
      className="bg-[#0B192C] text-white rounded-2xl p-6 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 mb-1.5">
            <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{shield.toneLabel}</span>
          </div>
          <h2
            id="shield-heading"
            className="font-display text-xl sm:text-2xl font-bold text-white"
          >
            Escudo de Respuesta (Contraoferta / Reclamo)
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Mensaje profesional listo para copiar y enviar por correo o chat corporativo.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] ${
            copied
              ? 'bg-emerald-500 text-white'
              : 'bg-white text-[#0B192C] hover:bg-slate-100'
          }`}
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>¡Copiado!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Copiar mensaje</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-6 bg-white text-slate-900 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-slate-200 text-sm">
          <span className="font-semibold text-slate-500">Asunto: </span>
          <span className="font-semibold text-[#0B192C]">{shield.subject}</span>
        </div>
        <div className="text-sm sm:text-base text-slate-800 whitespace-pre-wrap leading-relaxed">
          {shield.message}
        </div>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          ¿Necesitas otro tono? Pídele al agente de abajo que lo haga más amable o más estricto.
        </p>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white border border-white/20 rounded-xl hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Analizar otro documento</span>
        </button>
      </div>
    </section>
  );
}
