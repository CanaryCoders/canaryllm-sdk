---
name: canary-ai
description: Use CanaryLLM (CanaryCoders AI) as an on-demand AI gateway without resident MCP servers. Use for Perplexity web research, Grok/X (Twitter) search, ordinary multi-provider LLM calls, model discovery, or image generation and editing through CanaryLLM.
---

# CanaryAI

Run `scripts/canary-ai.ts` with Bun. Every command submits one request, waits for the CanaryLLM queue result, prints or saves it, and exits.

## Commands

```bash
# Perplexity web research
bun run <skill-dir>/scripts/canary-ai.ts research "query"
bun run <skill-dir>/scripts/canary-ai.ts research --reason "complex query"

# Grok with X/Twitter search
bun run <skill-dir>/scripts/canary-ai.ts x-search --allow-handle openai "query"

# Generic LLM call
bun run <skill-dir>/scripts/canary-ai.ts chat --provider anthropic --model claude-sonnet-5 "prompt"

# Image generation or editing
bun run <skill-dir>/scripts/canary-ai.ts image --provider gemini --output-dir ~/Downloads "prompt"
bun run <skill-dir>/scripts/canary-ai.ts image --provider xai --reference image.png "edit prompt"

# Current provider/model catalogue
bun run <skill-dir>/scripts/canary-ai.ts models xai
```

Use `--query-file <path>` or stdin for long input. Add `--json` for the complete result object and `--dry-run` to inspect a request without submitting it.

## Model selection

- Honor an explicit user model first.
- Otherwise fetch `/api/public/models` at call time and select the first current model with the required capability.
- If a current model is region-locked or unavailable at runtime, retry the next current matching model.
- Research filters Perplexity chat models; `--reason` prefers a reasoning model.
- X search filters current xAI chat models.
- Generic chat uses `CANARY_AI_MODEL` when configured, otherwise the current provider catalogue.
- Images filter `image-generation` models for the chosen provider; files go to `~/Downloads/canary-ai-<timestamp>/`.

Run `models [provider]` when comparing options or explaining the selection. Never rely on remembered model IDs when no explicit model was requested.

## Cost policy

- Use CanaryAI whenever it materially helps; cost awareness is not a reason to avoid a useful call.
- Compare current `inputCostPer1k`, `outputCostPer1k`, `costPerImage`, or other unit prices before selecting among suitable models.
- Default to the least expensive current model that can reliably meet the required quality, context, modality, and reasoning needs.
- Use premium, reasoning, pro, quality, or ultra variants for complex, high-stakes, final-quality, or explicitly accuracy-first work.
- Use cheaper or fast variants for discovery, drafts, retries, and broad filtering, then escalate only if needed.
- Keep `maxTokens` proportional to the expected answer and generate one image by default. Avoid duplicate calls when an existing result is sufficient.
- Never downgrade below the user's requested quality or explicit model to save money.

## Requirements

- Read `CANARY_AI_API_KEY` (legacy `CANARYLLM_API_KEY` also read) from the inherited environment. `CANARY_AI_BASE_URL` (legacy `CANARYLLM_URL`/`CANARYLLM_BASE_URL`) overrides the default gateway host for self-hosted deployments.
- Never print, persist, or pass the API key as an argument.
- Preserve citations returned by Perplexity or X search.
- Report queue and provider failures directly.
- Read [API Reference](references/canaryllm-api.md) when changing payloads or adding commands.

This is the official copy of the skill; it ships from the `@canarycoders/ai` SDK repo (`skills/canary-ai/`) so every install tracks the same source. See the "AI Agent Skill" docs page for install/update/uninstall steps.
