# Persona Studio

A single-page, SVG portrait character creator with optional server-side AI generation.

## Run

```bash
./start.sh
```

The app is available on `http://localhost:3002` by default.

## Optional AI provider

Set these server environment variables to enable AI-crafted characters:

```bash
AI_API_KEY=your-key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
./start.sh
```

`AI_BASE_URL` is the OpenAI-compatible API root (for example, `https://api.openai.com/v1`). `AI_API_KEY` and provider credentials are only read by `server.mjs`; they are never sent to browser code. If credentials are absent or generation fails, the app safely keeps working with its local character renderer.

The browser sends prompts only to the same-origin `/api/generate` endpoint. Prompts are limited to 260 characters.
