import 'dotenv/config';
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import type { Content, GenerateContentConfig } from '@google/genai';
import process from 'node:process';
import { createServer as createViteServer } from 'vite';
import type { LegalAnalysis, UploadedFileData } from './src/types/legal.ts';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

interface AnalyzeRequest {
  text: string;
  file: UploadedFileData | null;
}

interface ChatRequest {
  message: string;
  history: ChatHistoryItem[];
  documentContext: {
    text: string;
    file: UploadedFileData | null;
    analysis: LegalAnalysis;
  };
}

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    documentType: { type: Type.STRING },
    riskThermometer: {
      type: Type.OBJECT,
      properties: {
        level: { type: Type.STRING },
        score: { type: Type.INTEGER },
        summary: { type: Type.STRING },
      },
      required: ['level', 'score', 'summary'],
    },
    redAlerts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          severity: { type: Type.STRING },
          title: { type: Type.STRING },
          exactQuote: { type: Type.STRING },
          plainExplanation: { type: Type.STRING },
          impact: { type: Type.STRING },
        },
        required: ['severity', 'title', 'exactQuote', 'plainExplanation', 'impact'],
      },
    },
    plainSpanish: {
      type: Type.OBJECT,
      properties: {
        userObligations: { type: Type.ARRAY, items: { type: Type.STRING } },
        cancellationRules: { type: Type.STRING },
        safePoints: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['userObligations', 'cancellationRules', 'safePoints'],
    },
    responseShield: {
      type: Type.OBJECT,
      properties: {
        subject: { type: Type.STRING },
        toneLabel: { type: Type.STRING },
        message: { type: Type.STRING },
      },
      required: ['subject', 'toneLabel', 'message'],
    },
  },
  required: [
    'documentType',
    'riskThermometer',
    'redAlerts',
    'plainSpanish',
    'responseShield',
  ],
};

const chatSchema = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    updatedClaimMessage: { type: Type.STRING },
  },
  required: ['reply', 'updatedClaimMessage'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateFile(value: unknown): UploadedFileData | null {
  if (value == null) return null;
  if (!isRecord(value)) {
    throw new HttpError(400, 'El archivo adjunto no tiene un formato válido.');
  }

  const { name, mimeType, size, data } = value;
  if (
    typeof name !== 'string' ||
    typeof mimeType !== 'string' ||
    typeof size !== 'number' ||
    typeof data !== 'string' ||
    data.length === 0
  ) {
    throw new HttpError(400, 'El archivo adjunto está vacío o dañado.');
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new HttpError(
      400,
      'Formato no compatible. Usa imágenes JPG, PNG, WebP o archivos PDF.'
    );
  }

  return { name, mimeType, size, data };
}

function parseAnalyzeRequest(body: unknown): AnalyzeRequest {
  if (!isRecord(body)) {
    throw new HttpError(400, 'Envía un texto o un archivo para analizar.');
  }
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const file = validateFile(body.file);
  if (!text && !file) {
    throw new HttpError(
      400,
      'Sube una imagen o PDF, o pega el texto del documento para analizarlo.'
    );
  }
  return { text, file };
}

function parseChatRequest(body: unknown): ChatRequest {
  if (
    !isRecord(body) ||
    typeof body.message !== 'string' ||
    !isRecord(body.documentContext) ||
    !Array.isArray(body.history)
  ) {
    throw new HttpError(400, 'La solicitud del chat no tiene un formato válido.');
  }

  const message = body.message.trim();
  if (!message) throw new HttpError(400, 'Escribe una pregunta para el agente.');

  const context = body.documentContext;
  const text = typeof context.text === 'string' ? context.text : '';
  const file = validateFile(context.file);
  if (!text && !file) {
    throw new HttpError(
      400,
      'No hay un documento activo en esta sesión. Escanea un documento primero.'
    );
  }
  if (!isRecord(context.analysis)) {
    throw new HttpError(400, 'No se encontró el diagnóstico del documento.');
  }

  const history = body.history.map((item): ChatHistoryItem => {
    if (
      !isRecord(item) ||
      (item.role !== 'user' && item.role !== 'model') ||
      typeof item.text !== 'string'
    ) {
      throw new HttpError(400, 'El historial de conversación no tiene un formato válido.');
    }
    return { role: item.role, text: item.text };
  });

  return {
    message,
    history,
    documentContext: {
      text,
      file,
      analysis: context.analysis as unknown as LegalAnalysis,
    },
  };
}

function getProviderStatus(error: unknown): number | undefined {
  if (!isRecord(error)) return undefined;
  const status = error.status ?? error.statusCode ?? error.code;
  if (typeof status === 'number') return status;
  if (typeof status === 'string' && /^\d{3}$/.test(status)) {
    return Number(status);
  }

  const message =
    error instanceof Error ? error.message : String(error.message ?? '');
  const match = message.match(/\b(401|403|404|429|500|503)\b/);
  if (match) return Number(match[1]);
  if (message.includes('RESOURCE_EXHAUSTED')) return 429;
  if (
    message.includes('PERMISSION_DENIED') ||
    message.includes('API_KEY_INVALID')
  ) {
    return 403;
  }
  return undefined;
}

function getApiError(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) {
    return { status: error.status, message: error.message };
  }

  const status = getProviderStatus(error);
  if (status === 401 || status === 403) {
    return {
      status,
      message: 'La clave del proveedor de IA no es válida o no tiene permisos. Revisa la configuración del servidor.',
    };
  }
  if (status === 429) {
    return {
      status,
      message: 'El proveedor de IA está temporalmente saturado o se alcanzó el límite de cuota. Espera unos segundos e inténtalo de nuevo.',
    };
  }
  if (status === 503) {
    return {
      status,
      message: 'El proveedor de IA está temporalmente saturado. Espera unos segundos e inténtalo de nuevo.',
    };
  }
  if (status === 404) {
    return {
      status,
      message: 'El modelo de IA no está disponible. Verifica la configuración del servidor.',
    };
  }
  return {
    status: 500,
    message: 'No pudimos completar la solicitud con el proveedor de IA. Inténtalo de nuevo más tarde.',
  };
}

function sendApiError(response: Response, error: unknown): void {
  if (!(error instanceof HttpError)) {
    console.error('Error en la API de Escudo Legal:', error);
  }
  const apiError = getApiError(error);
  response.status(apiError.status).json({ error: apiError.message });
}

interface AIResponseRequest {
  contents: Content[];
  config: GenerateContentConfig;
}

// Provider adapter: replace this function to connect another compatible AI API.
async function generateAIResponse(request: AIResponseRequest): Promise<string> {
  const apiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      500,
      'Configura GEMINI_API_KEY o AI_API_KEY en el entorno del servidor.'
    );
  }

  const model = process.env.AI_MODEL?.trim() || DEFAULT_MODEL;
  const response = await withGeminiRetry(() =>
    new GoogleGenAI({ apiKey }).models.generateContent({
      model,
      contents: request.contents,
      config: request.config,
    })
  );
  return response.text ?? '';
}

async function withGeminiRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const status = getProviderStatus(error);
      if ((status !== 429 && status !== 503) || attempt >= 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }
}

function parseModelJson<T>(text: string): T {
  if (!text.trim()) {
    throw new HttpError(500, 'El proveedor de IA no devolvió un resultado. Inténtalo de nuevo.');
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(
      500,
      'No pudimos interpretar la respuesta del proveedor de IA. Inténtalo de nuevo.'
    );
  }
}

async function analyzeDocument(params: AnalyzeRequest): Promise<LegalAnalysis> {
  const parts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  > = [];
  if (params.file) {
    parts.push({
      inlineData: {
        mimeType:
          params.file.mimeType === 'image/jpg'
            ? 'image/jpeg'
            : params.file.mimeType,
        data: params.file.data,
      },
    });
  }
  if (params.text) {
    parts.push({
      text: `Texto del documento proporcionado por el usuario:\n\n${params.text}`,
    });
  }
  parts.push({
    text: 'Analiza el documento completo de forma exhaustiva y genera el diagnóstico estructurado en español.',
  });

  const raw = await generateAIResponse({
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction: `Eres Escudo Legal AI, un auditor experto en defensa del consumidor, contratos comerciales, términos bancarios y facturación médica.
Tu objetivo es proteger al usuario identificando riesgos reales, cláusulas abusivas, letras pequeñas, renovaciones automáticas trampa, renuncias de derechos, cobros inflados o duplicados y penalidades desproporcionadas.

Reglas estrictas:
1. Responde SIEMPRE en español claro, directo y accesible, sin tecnicismos innecesarios.
2. En "riskThermometer.level" usa únicamente uno de estos tres valores exactos: "Bajo", "Medio" o "Alto".
3. En "riskThermometer.score" asigna un entero del 1 al 10 coherente con el nivel (1-3 Bajo, 4-6 Medio, 7-10 Alto).
4. En "riskThermometer.summary" escribe máximo 2 líneas claras sobre qué tan seguro es firmar, aceptar o pagar.
5. En "redAlerts", cita textualmente los fragmentos exactos del documento que representan riesgo o cobro oculto. No inventes citas que no existan en el archivo o texto.
6. En "plainSpanish", resume las obligaciones reales, qué ocurre exactamente si el usuario quiere cancelar, y destaca puntos seguros o transparentes si los hay.
7. En "responseShield.message", redacta un mensaje profesional, firme y listo para enviarse por correo o WhatsApp corporativo, solicitando eliminación/modificación de cláusulas abusivas o impugnando cobros indebidos específicos del documento.`,
      responseMimeType: 'application/json',
      responseSchema: analysisSchema,
    },
  });
  return parseModelJson<LegalAnalysis>(raw);
}

async function chatWithDocument(
  params: ChatRequest
): Promise<{ reply: string; updatedClaimMessage?: string }> {
  const { documentContext } = params;
  const contextParts: Array<
    | { inlineData: { mimeType: string; data: string } }
    | { text: string }
  > = [];

  if (documentContext.file?.data) {
    contextParts.push({
      inlineData: {
        mimeType:
          documentContext.file.mimeType === 'image/jpg'
            ? 'image/jpeg'
            : documentContext.file.mimeType,
        data: documentContext.file.data,
      },
    });
  }
  if (documentContext.text) {
    contextParts.push({
      text: `Contenido textual del documento:\n${documentContext.text}`,
    });
  }
  contextParts.push({
    text: `Diagnóstico previo realizado:\n${JSON.stringify(documentContext.analysis)}`,
  });

  const history: Content[] = [
    {
      role: 'user' as const,
      parts: [
        ...contextParts,
        {
          text: 'Usa este documento y el diagnóstico previo como contexto único para responder mis preguntas específicas.',
        },
      ],
    },
    {
      role: 'model' as const,
      parts: [
        {
          text: JSON.stringify({
            reply:
              'He revisado el documento completo y su diagnóstico. Pregúntame cualquier duda sobre plazos, pagos, cancelaciones o pídeme ajustar el mensaje de reclamo.',
            updatedClaimMessage: '',
          }),
        },
      ],
    },
    ...params.history.map((item) => ({
      role: item.role,
      parts: [{ text: item.text }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  const raw = await generateAIResponse({
    contents: history,
    config: {
      systemInstruction: `Eres el agente interactivo de Escudo Legal AI conectado al documento que el usuario acaba de analizar.
Responde en español claro, directo y práctico, basándote estrictamente en el contenido del documento y sus cláusulas.
- Si algo no aparece especificado en el documento, indícalo con honestidad y explica qué riesgo implica esa omisión.
- Si el usuario pide modificar el mensaje de reclamo o contraoferta (por ejemplo, "hazlo más amable", "hazlo más firme", "agrega que pagaré el viernes"), responde brevemente en "reply" y coloca el nuevo mensaje completo listo para copiar en "updatedClaimMessage".
- Si no pidió cambiar el mensaje, deja "updatedClaimMessage" como "".`,
      responseMimeType: 'application/json',
      responseSchema: chatSchema,
    },
  });

  const result = parseModelJson<{
    reply?: string;
    updatedClaimMessage?: string;
  }>(raw);
  return {
    reply: result.reply ?? '',
    updatedClaimMessage: result.updatedClaimMessage || undefined,
  };
}

const app = express();
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.post('/api/analyze', async (request, response) => {
  try {
    response.json(await analyzeDocument(parseAnalyzeRequest(request.body)));
  } catch (error) {
    sendApiError(response, error);
  }
});

app.post('/api/chat', async (request, response) => {
  try {
    response.json(await chatWithDocument(parseChatRequest(request.body)));
  } catch (error) {
    sendApiError(response, error);
  }
});

const jsonErrorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (isRecord(error) && error.type === 'entity.too.large') {
    response
      .status(413)
      .json({ error: 'El archivo supera el límite permitido para esta solicitud.' });
    return;
  }
  if (error instanceof SyntaxError) {
    response.status(400).json({ error: 'El cuerpo de la solicitud no es JSON válido.' });
    return;
  }
  next(error);
};
app.use(jsonErrorHandler);

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
    });
    app.use(vite.middlewares);
  } else {
    const { default: path } = await import('node:path');
    const { existsSync } = await import('node:fs');
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_request: Request, response: Response) => {
      const indexPath = path.join(distPath, 'index.html');
      if (!existsSync(indexPath)) {
        response.status(404).send('No se encontró la compilación de la aplicación.');
        return;
      }
      response.sendFile(indexPath);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Escudo Legal AI escuchando en el puerto ${port}.`);
  });
}

startServer().catch((error: unknown) => {
  console.error('No se pudo iniciar Escudo Legal AI:', error);
  process.exitCode = 1;
});
