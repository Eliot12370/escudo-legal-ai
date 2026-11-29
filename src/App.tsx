import { useRef, useState } from 'react';
import { RotateCcw, FileText } from 'lucide-react';
import { Header } from './components/Header';
import { DocumentInputPanel } from './components/DocumentInputPanel';
import { RiskThermometerCard } from './components/RiskThermometerCard';
import { RedAlertsSection } from './components/RedAlertsSection';
import { PlainSpanishSection } from './components/PlainSpanishSection';
import { ResponseShieldCard } from './components/ResponseShieldCard';
import { DocumentChatAgent } from './components/DocumentChatAgent';
import { LegalAnalysis, UploadedFileData } from './types/legal';

export default function App() {
  const [file, setFile] = useState<UploadedFileData | null>(null);
  const [text, setText] = useState<string>('');
  const [analysis, setAnalysis] = useState<LegalAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const inputSectionRef = useRef<HTMLElement | null>(null);

  const handleScan = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim() || undefined,
          file: file
            ? {
                name: file.name,
                mimeType: file.mimeType,
                data: file.data,
              }
            : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || 'Ocurrió un error al analizar el documento.'
        );
      }

      setAnalysis(data as LegalAnalysis);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos conectar con el servicio de análisis.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setFile(null);
    setText('');
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFocusScanner = () => {
    inputSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleUpdateShieldMessage = (newMessage: string) => {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            responseShield: {
              ...prev.responseShield,
              message: newMessage,
            },
          }
        : prev
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        hasReport={Boolean(analysis)}
        onReset={handleReset}
        onFocusScanner={handleFocusScanner}
      />

      <main className="flex-1">
        {!analysis ? (
          <DocumentInputPanel
            file={file}
            text={text}
            isLoading={isLoading}
            error={error}
            onFileChange={setFile}
            onTextChange={setText}
            onScan={handleScan}
            inputSectionRef={inputSectionRef}
          />
        ) : (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
            {/* Report Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  <span>{file ? file.name : 'Texto pegado para auditoría'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{analysis.documentType}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B192C] mt-1">
                  Diagnóstico del Documento
                </h1>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B192C] bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Analizar otro documento</span>
              </button>
            </div>

            {/* 1. Termómetro de Riesgo */}
            <RiskThermometerCard
              documentType={analysis.documentType}
              alertCount={analysis.redAlerts.length}
              thermometer={analysis.riskThermometer}
            />

            {/* 2. Cláusulas Peligrosas y Costos Ocultos */}
            <RedAlertsSection alerts={analysis.redAlerts} />

            {/* 3. Traducción a Español Claro */}
            <PlainSpanishSection plainSpanish={analysis.plainSpanish} />

            {/* 4. Escudo de Respuesta */}
            <ResponseShieldCard
              shield={analysis.responseShield}
              onReset={handleReset}
            />

            {/* 5. Agente Interactivo */}
            <DocumentChatAgent
              documentText={text}
              file={file}
              analysis={analysis}
              onUpdateShieldMessage={handleUpdateShieldMessage}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6 mt-auto">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Escudo Legal AI · Diagnóstico preventivo informativo</span>
          <span>
            Este análisis orientativo no sustituye asesoría jurídica formal ante litigios.
          </span>
        </div>
      </footer>
    </div>
  );
}
