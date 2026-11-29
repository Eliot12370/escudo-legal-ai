import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  MessageSquare,
  Send,
  AlertCircle,
} from 'lucide-react';
import { ChatMessage, LegalAnalysis, UploadedFileData } from '../types/legal';
import { copyTextToClipboard } from './ResponseShieldCard';

interface DocumentChatAgentProps {
  documentText: string;
  file: UploadedFileData | null;
  analysis: LegalAnalysis;
  onUpdateShieldMessage?: (newMessage: string) => void;
}

const SUGGESTED_PROMPTS = [
  '¿Qué pasa si me atraso 5 días?',
  'Haz el mensaje de reclamo más amable',
  'Haz el mensaje más firme citando derechos del consumidor',
  '¿Cuál es el costo total real incluyendo extras?',
];

export function DocumentChatAgent({
  documentText,
  file,
  analysis,
  onUpdateShieldMessage,
}: DocumentChatAgentProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isSending]);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map((m) => ({
            role: m.role,
            text:
              m.role === 'model'
                ? JSON.stringify({
                    reply: m.text,
                    updatedClaimMessage: m.updatedClaimMessage || '',
                  })
                : m.text,
          })),
          documentContext: {
            text: documentText || undefined,
            file: file
              ? {
                  name: file.name,
                  mimeType: file.mimeType,
                  data: file.data,
                }
              : undefined,
            analysis,
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || 'No se pudo obtener respuesta del agente.'
        );
      }

      const botMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: data.reply,
        updatedClaimMessage: data.updatedClaimMessage || undefined,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error de conexión al consultar al agente.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleCopyUpdated = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <section
      id="agente"
      aria-labelledby="agent-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8"
    >
      <div className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[#0B192C]">
            <MessageSquare className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h2
              id="agent-heading"
              className="font-display text-xl sm:text-2xl font-bold text-[#0B192C]"
            >
              Agente Interactivo del Documento
            </h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Pregunta dudas específicas sobre tu archivo o pide ajustar el tono del mensaje de reclamo.
          </p>
        </div>
        <span className="text-xs text-slate-500 shrink-0">
          Conectado a: {file ? file.name : analysis.documentType}
        </span>
      </div>

      {/* Suggested quick questions */}
      <div className="pt-5">
        <p className="text-xs font-medium text-slate-500 mb-2.5">
          Preguntas frecuentes rápidas:
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => sendMessage(prompt)}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0B192C] bg-slate-100 hover:bg-slate-200/80 disabled:opacity-50 rounded-lg transition-colors cursor-pointer min-h-[38px] text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation thread */}
      {messages.length > 0 && (
        <div className="mt-6 space-y-4 max-h-[480px] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-4 py-3.5 text-sm sm:text-base leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0B192C] text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {msg.updatedClaimMessage && (
                  <div className="mt-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3 text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <span className="text-xs font-semibold text-[#0B192C]">
                        Mensaje de reclamo actualizado
                      </span>
                      <div className="flex items-center gap-2">
                        {onUpdateShieldMessage && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateShieldMessage(msg.updatedClaimMessage!)
                            }
                            className="px-3 py-1.5 text-xs font-medium text-[#0B192C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Aplicar al Escudo
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyUpdated(msg.id, msg.updatedClaimMessage!)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            copiedId === msg.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#0B192C] text-white hover:bg-[#132B4C]'
                          }`}
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>¡Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copiar mensaje</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed text-slate-700">
                      {msg.updatedClaimMessage}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex justify-start">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm text-slate-600 flex items-center gap-2.5">
                <Loader2 className="w-4 h-4 animate-spin text-[#0B192C]" aria-hidden="true" />
                <span>Consultando el documento...</span>
              </div>
            </div>
          )}
          <div ref={threadEndRef} />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-sm text-rose-800"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {/* Input form */}
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
        <label htmlFor="agent-chat-input" className="sr-only">
          Escribe tu pregunta sobre el documento
        </label>
        <input
          id="agent-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
          placeholder="Ej. ¿Qué pasa si me atraso 5 días? o Haz el mensaje más amable..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#0B192C]/15 min-h-[46px]"
        />
        <button
          type="submit"
          disabled={isSending || input.trim().length === 0}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B192C] rounded-xl hover:bg-[#132B4C] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[46px]"
        >
          {isSending ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>Preguntar</span>
        </button>
      </form>
    </section>
  );
}
