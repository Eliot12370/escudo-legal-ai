import { RotateCcw } from 'lucide-react';

interface HeaderProps {
  hasReport: boolean;
  onReset: () => void;
  onFocusScanner: () => void;
}

export function Header({ hasReport, onReset, onFocusScanner }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0B192C] text-white border-b border-white/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            if (hasReport) {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-md py-1"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M16 3L5 7.5V15.2C5 22.15 9.69 28.58 16 30.2C22.31 28.58 27 22.15 27 15.2V7.5L16 3Z"
              fill="#132B4C"
              stroke="#10B981"
              strokeWidth="2"
            />
            <path
              d="M11.5 16.2L14.5 19.2L20.8 12.8"
              stroke="#10B981"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Escudo Legal AI
          </span>
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          {hasReport ? (
            <>
              <a
                href="#termometro"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Termómetro
              </a>
              <a
                href="#alertas"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Alertas Rojas
              </a>
              <a
                href="#traduccion"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Español Claro
              </a>
              <a
                href="#escudo"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Escudo
              </a>
              <a
                href="#agente"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Asistente
              </a>
            </>
          ) : (
            <>
              <a
                href="#escaner"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Escáner
              </a>
              <a
                href="#que-detecta"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Qué detecta
              </a>
              <a
                href="#como-funciona"
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Cómo funciona
              </a>
            </>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          {hasReport ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B192C] bg-white rounded-lg hover:bg-slate-100 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Analizar otro documento</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onFocusScanner}
              className="inline-flex items-center px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B192C] bg-white rounded-lg hover:bg-slate-100 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Escanear documento
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
