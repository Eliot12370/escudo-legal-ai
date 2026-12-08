# Escudo Legal AI

Escudo Legal AI ayuda a revisar contratos, términos bancarios, facturas médicas y ofertas comerciales para detectar riesgos antes de firmar, pagar o aceptar condiciones.

## Funcionalidades principales

- Análisis de documentos PDF e imágenes, o texto pegado directamente.
- Termómetro de riesgo y alertas sobre cláusulas, penalidades y costos ocultos.
- Resumen de obligaciones y condiciones en español claro.
- Redacción de un mensaje de reclamo o contraoferta.
- Chat para consultar el documento y ajustar el mensaje de respuesta.

## Stack tecnológico

- React y TypeScript.
- Vite y Tailwind CSS.
- Express y Node.js.
- Google Gemini con `@google/genai` en el servidor.

## Arquitectura

El servidor Express de `server.ts` expone `POST /api/analyze` para analizar documentos y `POST /api/chat` para responder preguntas sobre el documento y su análisis. El frontend solo consume estos endpoints mediante `fetch`; ninguna clave de proveedor se envía al navegador.

Por defecto, el servidor usa Gemini (`gemini-3.8-flash`) y lee la clave del servidor desde `GEMINI_API_KEY` o, como alternativa, `AI_API_KEY`. La función `generateAIResponse` centraliza la comunicación con el proveedor.

## Instalación y ejecución local

Requiere Node.js y npm.

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` a `.env` y coloca tu propia clave de API. Para Gemini, define `GEMINI_API_KEY`; si adaptas el backend a otro proveedor, puedes usar `AI_API_KEY`:

   ```env
   GEMINI_API_KEY=tu_clave_de_api
   # AI_API_KEY=tu_clave_de_api
   ```

   En PowerShell puedes copiar el archivo con:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Inicia el servidor de desarrollo, que integra Express con Vite:

   ```bash
   npm run dev
   ```

4. Abre `http://localhost:3000`.

### Conectar otro proveedor de IA

Edita `server.ts`, específicamente la función `generateAIResponse`, para adaptar la solicitud y la respuesta al proveedor elegido (por ejemplo OpenAI, Claude/Anthropic, Groq u otro endpoint compatible con OpenAI). Esa función recibe el contenido y la configuración estructurada del análisis o chat y devuelve el texto generado. Configura la credencial en `AI_API_KEY` y, si corresponde, el modelo en `AI_MODEL`. No pongas claves en el código ni en variables `VITE_*`.

Para generar los archivos estáticos de producción:

```bash
npm run build
```

En modo producción, `server.ts` sirve la compilación desde `dist/`. Define `NODE_ENV=production` y configura la clave del proveedor en el entorno del servidor.

> Escudo Legal AI ofrece información preventiva y no sustituye la asesoría de un profesional del derecho.
