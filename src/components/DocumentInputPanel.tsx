import React, { useRef, useState } from 'react';
import {
  FileText,
  Upload,
  ScanSearch,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { UploadedFileData } from '../types/legal';
import { SAMPLE_DOCUMENTS } from '../data/sampleDocuments';

interface DocumentInputPanelProps {
  file: UploadedFileData | null;
  text: string;
  isLoading: boolean;
  error: string | null;
  onFileChange: (file: UploadedFileData | null) => void;
  onTextChange: (text: string) => void;
  onScan: () => void;
  inputSectionRef: React.RefObject<HTMLElement | null>;
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const ACCEPTED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentInputPanel({
  file,
  text,
  isLoading,
  error,
  onFileChange,
  onTextChange,
  onScan,
  inputSectionRef,
}: DocumentInputPanelProps) {
  const [activeTab, setActiveTab] = useState<'file' | 'text'>(
    text && !file ? 'text' : 'file'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [localFileError, setLocalFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processSelectedFile = (selected: File) => {
    setLocalFileError(null);
    const normalizedType =
      selected.type === 'image/jpg' ? 'image/jpeg' : selected.type;

    if (!ACCEPTED_TYPES.includes(normalizedType)) {
      setLocalFileError(
        'Formato no admitido. Sube una imagen JPG, PNG, WebP o un archivo PDF.'
      );
      return;
    }

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setLocalFileError(
        'El archivo supera el límite de 15 MB. Comprímelo o pega el texto directamente.'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      onFileChange({
        name: selected.name,
        mimeType: normalizedType,
        size: selected.size,
        data: base64,
        previewUrl: normalizedType.startsWith('image/') ? result : undefined,
      });
    };
    reader.onerror = () => {
      setLocalFileError('No se pudo leer el archivo seleccionado.');
    };
    reader.readAsDataURL(selected);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      processSelectedFile(dropped);
    }
  };

  const handleSampleSelect = (sampleText: string) => {
    setLocalFileError(null);
    onTextChange(sampleText);
    setActiveTab('text');
  };

  const canScan = !isLoading && (Boolean(file) || text.trim().length > 0);
  const displayError = localFileError || error;

  return (
    <div id="top" className="bg-slate-50">
      {/* Deep Navy Editorial Band */}
      <section className="bg-[#0B192C] text-white pt-10 pb-20 sm:pt-14 sm:pb-24 px-4 sm:px-6 border-b border-slate-800">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs sm:text-sm font-medium text-emerald-400 tracking-wide mb-3">
              Auditoría preventiva para contratos, bancos y facturas médicas
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.12] text-balance">
              Detecta cláusulas abusivas y costos ocultos antes de firmar
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Sube una foto, captura de pantalla o PDF, o pega el texto de cualquier documento.
              Obtén un diagnóstico en español claro y un mensaje profesional listo para reclamar.
            </p>
          </div>
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 pt-5 lg:pt-0 lg:pl-8 space-y-3 text-sm text-slate-300">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Termómetro de riesgo del 1 al 10 con resumen directo</span>
            </div>
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Citas textuales de letras pequeñas y penalidades ocultas</span>
            </div>
            <div className="flex items-start gap-2.5">
              <FileText className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Carta de reclamo o contraoferta lista para copiar</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Intake Workspace overlapping cleanly */}
      <section
        id="escaner"
        ref={inputSectionRef}
        className="max-w-5xl mx-auto px-4 sm:px-6 -mt-12 pb-12"
      >
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-8">
          {/* Mode Switch + Clear Indicator */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div
              role="tablist"
              aria-label="Método de ingreso del documento"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'file'}
                onClick={() => setActiveTab('file')}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  activeTab === 'file'
                    ? 'bg-white text-[#0B192C] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                Subir imagen o PDF
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'text'}
                onClick={() => setActiveTab('text')}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  activeTab === 'text'
                    ? 'bg-white text-[#0B192C] shadow-sm'
                    : 'text-slate-600 hover:text-[#0B192C]'
                }`}
              >
                Pegar texto
              </button>
            </div>

            <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
              <span>JPG, PNG, WebP o PDF</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Máx. 15 MB</span>
              {file && text.trim().length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 font-medium">
                    Archivo y texto listos
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Tab Panel: File Upload */}
          {activeTab === 'file' && (
            <div className="pt-6">
              {!file ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B192C] ${
                    isDragging
                      ? 'border-[#0B192C] bg-slate-50'
                      : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const selected = e.target.files?.[0];
                      if (selected) processSelectedFile(selected);
                      e.target.value = '';
                    }}
                  />
                  <div className="w-12 h-12 rounded-xl bg-[#0B192C] text-white flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-display text-base sm:text-lg font-semibold text-[#0B192C]">
                    Arrastra tu contrato, factura o captura aquí
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600">
                    O haz clic para seleccionar un archivo desde tu dispositivo
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Admite fotografías de documentos impresos, capturas de pantalla y PDF multipágina
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl p-4 sm:p-5 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {file.previewUrl ? (
                      <img
                        src={file.previewUrl}
                        alt={`Vista previa de ${file.name}`}
                        className="w-16 h-16 object-cover rounded-lg border border-slate-200 bg-white shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[#0B192C] text-white flex items-center justify-center shrink-0">
                        {file.mimeType === 'application/pdf' ? (
                          <FileText className="w-6 h-6" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="w-6 h-6" aria-hidden="true" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-sm sm:text-base text-[#0B192C] truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>
                          {file.mimeType === 'application/pdf'
                            ? 'Documento PDF'
                            : 'Imagen adjunta'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatBytes(file.size)}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onFileChange(null)}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>Quitar archivo</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Tab Panel: Paste Text */}
          {activeTab === 'text' && (
            <div className="pt-6 space-y-4">
              <div>
                <label
                  htmlFor="document-text-input"
                  className="block text-sm font-semibold text-[#0B192C] mb-2"
                >
                  Texto del contrato, términos bancarios, factura médica u oferta
                </label>
                <textarea
                  id="document-text-input"
                  value={text}
                  onChange={(e) => onTextChange(e.target.value)}
                  rows={8}
                  placeholder="Pega aquí las cláusulas, condiciones generales, desglose de cobros o correo comercial que quieras auditar..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/15 transition-shadow leading-relaxed"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="tabular-nums">
                    {text.trim().length.toLocaleString('es-ES')} caracteres
                  </span>
                  {text.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => onTextChange('')}
                      className="text-slate-600 hover:text-rose-700 font-medium cursor-pointer"
                    >
                      Limpiar texto
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick-Test Examples Strip */}
          <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-500 shrink-0">
              Probar con un ejemplo real:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_DOCUMENTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSampleSelect(sample.text)}
                  className="px-3 py-1.5 text-xs font-medium text-[#0B192C] bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[36px]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Error Banner */}
          {displayError && (
            <div
              role="alert"
              className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-sm text-rose-800"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{displayError}</p>
            </div>
          )}

          {/* Primary Scan Action */}
          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Tu documento se procesa únicamente para esta auditoría y responder tus dudas en la sesión.
            </p>
            <button
              type="button"
              onClick={onScan}
              disabled={!canScan}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#0B192C] rounded-xl hover:bg-[#132B4C] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                  <span>Escaneando documento...</span>
                </>
              ) : (
                <>
                  <ScanSearch className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Escanear Documento</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Concise Value Grid below scanner */}
      <section id="que-detecta" className="max-w-5xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              01. Contratos y membresías
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Identifica plazos forzosos, renovaciones automáticas ocultas, penalidades desproporcionadas y trabas presenciales para cancelar.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              02. Términos bancarios y seguros
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Destapa comisiones escondidas, seguros pre-marcados sin tu consentimiento, intereses capitalizables y cambios unilaterales de tarifa.
            </p>
          </div>
          <div id="como-funciona" className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#0B192C]">
              03. Facturas médicas y ofertas
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Detecta cargos duplicados, insumos sobrevalorados, recargos administrativos indebidos y plazos abusivos de impugnación.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
