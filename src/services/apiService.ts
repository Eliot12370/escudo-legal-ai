import type { LegalAnalysis, UploadedFileData } from '../types/legal';

interface ChatRequest {
  message: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  documentContext: {
    text?: string;
    file?: UploadedFileData | null;
    analysis: LegalAnalysis;
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      'No pudimos conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.'
    );
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error('El servidor devolvió una respuesta no válida. Inténtalo de nuevo.');
  }

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'error' in data &&
      typeof data.error === 'string'
        ? data.error
        : 'No pudimos completar la solicitud. Inténtalo de nuevo.';
    throw new Error(message);
  }

  return data as T;
}

export function analyzeDocument(params: {
  text?: string;
  file?: UploadedFileData | null;
}): Promise<LegalAnalysis> {
  return postJson<LegalAnalysis>('/api/analyze', params);
}

export function chatWithDocumentAgent(
  params: ChatRequest
): Promise<{ reply: string; updatedClaimMessage?: string }> {
  return postJson<{ reply: string; updatedClaimMessage?: string }>(
    '/api/chat',
    params
  );
}
