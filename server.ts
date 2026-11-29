import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(res: Response, error: unknown) {
  console.error('Gemini API Error:', error);
  const message = error instanceof Error ? error.message : String(error);

  if (message === 'GEMINI_API_KEY_MISSING') {
    return res.status(500).json({
      error:
        'No se encontró la clave de API de Gemini en el servidor. Configura GEMINI_API_KEY en el panel Secrets.',
    });
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('403') || message.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error:
        'La clave de API de Gemini no es válida o no tiene permisos. Verifica tu clave en Settings > Secrets.',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error:
        'Se alcanzó el límite temporal de solicitudes. Espera unos segundos e inténtalo nuevamente.',
    });
  }
  return res.status(500).json({
    error: 'No pudimos completar el análisis del documento. Verifica el archivo o texto e inténtalo de nuevo.',
  });
}

interface UploadedFilePayload {
  name: string;
  mimeType: string;
  data: string;
}

interface ChatMessagePayload {
  role: 'user' | 'model';
  text: string;
}

const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    documentType: {
      type: Type.STRING,
      description:
        'Tipo de documento identificado en español (ej. Contrato de servicios, Términos bancarios, Factura médica, Oferta comercial).',
    },
    riskThermometer: {
      type: Type.OBJECT,
      properties: {
        level: {
          type: Type.STRING,
          description: 'Nivel de riesgo exacto: "Bajo", "Medio" o "Alto".',
        },
        score: {
          type: Type.INTEGER,
          description: 'Calificación numérica entera del 1 (muy seguro) al 10 (riesgo extremo).',
        },
        summary: {
          type: Type.STRING,
          description:
            'Resumen directo de máximo 2 líneas en español explicando qué tan seguro es firmar, pagar o aceptar el documento.',
        },
      },
      required: ['level', 'score', 'summary'],
    },
    redAlerts: {
      type: Type.ARRAY,
      description:
        'Lista de cláusulas peligrosas, letras pequeñas, penalidades abusivas, renovaciones automáticas ocultas o cobros indebidos. Si el documento es completamente seguro, devuelve un arreglo vacío.',
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            description: 'Gravedad de la alerta: "alta" (abusiva/costosa) o "media" (precaución/ambigua).',
          },
          title: {
            type: Type.STRING,
            description: 'Título claro y corto del problema o costo oculto detectado.',
          },
          exactQuote: {
            type: Type.STRING,
            description:
              'Cita textual exacta extraída del documento (o concepto exacto de cobro) donde aparece la cláusula o monto.',
          },
          plainExplanation: {
            type: Type.STRING,
            description:
              'Explicación en español simple y cotidiano de por qué esto perjudica al usuario.',
          },
          impact: {
            type: Type.STRING,
            description:
              'Consecuencia práctica concreta (ej. "Multa del 30% por cancelar antes de 12 meses" o "Cargo duplicado de $180").',
          },
        },
        required: ['severity', 'title', 'exactQuote', 'plainExplanation', 'impact'],
      },
    },
    plainSpanish: {
      type: Type.OBJECT,
      properties: {
        userObligations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Lista clara de las obligaciones reales que asume el usuario (pagos, plazos, compromisos).',
        },
        cancellationRules: {
          type: Type.STRING,
          description:
            'Explicación directa de qué pasa si el usuario quiere cancelar, desistir o reclamar (preavisos, penalizaciones o gratuidad).',
        },
        safePoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Aspectos justos, transparentes o favorables para el usuario presentes en el documento (zonas seguras).',
        },
      },
      required: ['userObligations', 'cancellationRules', 'safePoints'],
    },
    responseShield: {
      type: Type.OBJECT,
      properties: {
        subject: {
          type: Type.STRING,
          description: 'Asunto sugerido para enviar por correo o chat formal.',
        },
        toneLabel: {
          type: Type.STRING,
          description: 'Descripción corta del tono del mensaje (ej. "Firme, formal y preventivo").',
        },
        message: {
          type: Type.STRING,
          description:
            'Mensaje completo, profesional, firme y listo para copiar y enviar, redactado en español para exigir la eliminación o corrección de cláusulas abusivas, o reclamar cobros indebidos. Si el documento es de riesgo bajo, redacta una confirmación cuidadosa solicitando aclaración de puntos menores o constancia por escrito.',
        },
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
    reply: {
      type: Type.STRING,
      description:
        'Respuesta clara, precisa y directa en español basada estrictamente en el documento proporcionado.',
    },
    updatedClaimMessage: {
      type: Type.STRING,
      description:
        'Solo inclúyelo si el usuario pidió modificar, suavizar, endurecer o reescribir el mensaje de reclamo/contraoferta. Debe contener el mensaje completo listo para copiar. Si no aplica, devuelve cadena vacía "".',
    },
  },
  required: ['reply', 'updatedClaimMessage'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const { text, file } = req.body as {
        text?: string;
        file?: UploadedFilePayload;
      };

      const cleanText = typeof text === 'string' ? text.trim() : '';

      if (!cleanText && !file) {
        return res.status(400).json({
          error: 'Sube una imagen o PDF, o pega el texto del documento para analizarlo.',
        });
      }

      if (file) {
        const normalizedMime = file.mimeType === 'image/jpg' ? 'image/jpeg' : file.mimeType;
        if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
          return res.status(400).json({
            error: 'Formato no compatible. Usa imágenes JPG, PNG, WebP o archivos PDF.',
          });
        }
        if (!file.data || typeof file.data !== 'string') {
          return res.status(400).json({
            error: 'El archivo adjunto está vacío o dañado.',
          });
        }
      }

      const ai = getAiClient();
      const parts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [];

      if (file) {
        const normalizedMime = file.mimeType === 'image/jpg' ? 'image/jpeg' : file.mimeType;
        parts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: file.data,
          },
        });
      }

      if (cleanText) {
        parts.push({
          text: `Texto del documento proporcionado por el usuario:\n\n${cleanText}`,
        });
      }

      parts.push({
        text: 'Analiza el documento completo de forma exhaustiva y genera el diagnóstico estructurado en español.',
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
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

      const raw = (response.text ?? '').trim();
      if (!raw) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }

      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (error) {
      return handleGeminiError(res, error);
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const { message, history, documentContext } = req.body as {
        message?: string;
        history?: ChatMessagePayload[];
        documentContext?: {
          text?: string;
          file?: UploadedFilePayload;
          analysis?: unknown;
        };
      };

      const cleanMessage = typeof message === 'string' ? message.trim() : '';
      if (!cleanMessage) {
        return res.status(400).json({ error: 'Escribe una pregunta para el agente.' });
      }

      if (!documentContext || (!documentContext.text && !documentContext.file)) {
        return res.status(400).json({
          error: 'No hay un documento activo en esta sesión. Escanea un documento primero.',
        });
      }

      const ai = getAiClient();

      const contextParts: Array<
        | { inlineData: { mimeType: string; data: string } }
        | { text: string }
      > = [];

      if (documentContext.file?.data) {
        const normalizedMime =
          documentContext.file.mimeType === 'image/jpg'
            ? 'image/jpeg'
            : documentContext.file.mimeType;
        contextParts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: documentContext.file.data,
          },
        });
      }

      if (documentContext.text) {
        contextParts.push({
          text: `Contenido textual del documento:\n${documentContext.text}`,
        });
      }

      if (documentContext.analysis) {
        contextParts.push({
          text: `Diagnóstico previo realizado:\n${JSON.stringify(documentContext.analysis)}`,
        });
      }

      const formattedHistory = [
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
        ...(Array.isArray(history) ? history : []).map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
      ];

      const chat = ai.chats.create({
        model: MODEL_NAME,
        history: formattedHistory,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `Eres el agente interactivo de Escudo Legal AI conectado al documento que el usuario acaba de analizar.
Responde en español claro, directo y práctico, basándote estrictamente en el contenido del documento y sus cláusulas.
- Si algo no aparece especificado en el documento, indícalo con honestidad y explica qué riesgo implica esa omisión.
- Si el usuario pide modificar el mensaje de reclamo o contraoferta (por ejemplo, "hazlo más amable", "hazlo más firme", "agrega que pagaré el viernes"), responde brevemente en "reply" y coloca el nuevo mensaje completo listo para copiar en "updatedClaimMessage".
- Si no pidió cambiar el mensaje, deja "updatedClaimMessage" como "".`,
          responseMimeType: 'application/json',
          responseSchema: chatSchema,
        },
      });

      const response = await chat.sendMessage({ message: cleanMessage });
      const raw = (response.text ?? '').trim();
      const parsed = JSON.parse(raw);

      return res.json({
        reply: parsed.reply ?? '',
        updatedClaimMessage: parsed.updatedClaimMessage || undefined,
      });
    } catch (error) {
      return handleGeminiError(res, error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Escudo Legal AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
