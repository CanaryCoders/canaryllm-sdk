# CanaryLLM API Reference

Source: `https://api.ai.canarycoders.es/api/public/openapi.yaml` (legacy host `https://canaryllm.canarycoders.es` serves the same API).

All private endpoints use `Authorization: Bearer $CANARY_AI_API_KEY`.

## Queue flow

1. Submit to `POST /api/llm/complete` or `POST /api/llm/generate-image`.
2. Read `data.queueId`.
3. Poll `POST /api/llm/queue/result` with `{ "queueId": "..." }`.
4. HTTP 202 means queued or processing. HTTP 200 returns `data.result`.

## Completion

Required fields: `provider`, `messages`. Supported providers include `openai`, `gemini`, `vertex`, `anthropic`, `xai`, `lmstudio`, `perplexity`, and `zhipu`.

For Grok search, add:

```json
{
  "webSearch": {
    "enabled": true,
    "xSearch": {
      "allowedHandles": [],
      "excludedHandles": [],
      "fromDate": "YYYY-MM-DD",
      "toDate": "YYYY-MM-DD",
      "enableImageUnderstanding": false,
      "enableVideoUnderstanding": false
    }
  }
}
```

## Images

`POST /api/llm/generate-image` requires `provider` and `prompt`. Providers: `openai`, `gemini`, `vertex`, `xai`, `ollama`. Optional fields: `model`, `n`, `size`, `aspectRatio`, `quality`, `referenceImages`, `tag`, `service`.

The result contains `images[]` entries with base64 `data`, `mimeType`, and optional `revisedPrompt`.

Use `GET /api/public/models` for current model IDs, capabilities, and prices. Cost fields depend on modality: token, image, second, character, hour, or analysis.

Provider model arrays are ordered by the gateway's current catalogue preference. Filter by capability first, then balance currentness, required quality, context, and unit cost. Do not automatically choose the most expensive model or always choose the cheapest one.
