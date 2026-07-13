#!/usr/bin/env bun

import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { extname, join, resolve } from "node:path";

type Command = "chat" | "research" | "x-search" | "image" | "models";
type JsonObject = Record<string, unknown>;

type QueueEnvelope = {
  success?: boolean;
  data?: {
    queueId?: string;
    status?: string;
    result?: JsonObject;
  };
  error?: string;
  message?: string;
};

type ParsedArgs = {
  command: Command;
  positional: string[];
  values: Map<string, string[]>;
  flags: Set<string>;
};

const booleanOptions = new Set(["json", "dry-run", "reason", "images", "videos"]);
const repeatableOptions = new Set(["focus", "allow-handle", "exclude-handle", "reference"]);

function usage(exitCode = 2): never {
  const output = `Usage:
  canary-ai.ts research [--reason] <query>
  canary-ai.ts x-search [--allow-handle name] [--from YYYY-MM-DD] <query>
  canary-ai.ts chat [--provider name] [--model id] [--system text] <prompt>
  canary-ai.ts image [--provider name] [--model id] [--reference path-or-url] <prompt>
  canary-ai.ts models [provider]`;
  if (exitCode === 0) console.log(output);
  else console.error(output);
  process.exit(exitCode);
}

function parseArgs(argv: string[]): ParsedArgs {
  if (argv.includes("--help") || argv.includes("-h")) usage(0);
  const command = argv.shift() as Command | undefined;
  if (!command || !["chat", "research", "x-search", "image", "models"].includes(command)) usage();

  const positional: string[] = [];
  const values = new Map<string, string[]>();
  const flags = new Set<string>();

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const name = arg.slice(2);
    if (booleanOptions.has(name)) {
      flags.add(name);
      continue;
    }
    const value = argv[++index];
    if (!value || value.startsWith("--")) throw new Error(`--${name} requires a value`);
    if (!repeatableOptions.has(name) && values.has(name)) throw new Error(`--${name} may only be used once`);
    values.set(name, [...(values.get(name) ?? []), value]);
  }

  return { command, positional, values, flags };
}

function option(args: ParsedArgs, name: string): string | undefined {
  return args.values.get(name)?.at(-1);
}

function options(args: ParsedArgs, name: string): string[] {
  return args.values.get(name) ?? [];
}

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`--${name} must be a positive integer`);
  return parsed;
}

function numberOption(value: string | undefined, name: string): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new Error(`--${name} must be a number`);
  return parsed;
}

async function readInput(args: ParsedArgs): Promise<string> {
  const queryFile = option(args, "query-file");
  if (queryFile && args.positional.length > 0) throw new Error("Use either --query-file or positional input");
  let input = queryFile ? await Bun.file(queryFile).text() : args.positional.join(" ");
  if (!input.trim() && !process.stdin.isTTY) input = await Bun.stdin.text();
  input = input.trim();
  if (!input) throw new Error("Input is required");
  return input;
}

function readEnv(...names: string[]): string | undefined {
  for (const name of names) {
    const value = process.env[name];
    if (value) return value;
  }
  return undefined;
}

function baseUrl(): string {
  return (readEnv("CANARY_AI_BASE_URL", "CANARYLLM_URL", "CANARYLLM_BASE_URL") || "https://api.ai.canarycoders.es").replace(/\/$/, "");
}

function apiKey(): string {
  const key = readEnv("CANARY_AI_API_KEY", "CANARYLLM_API_KEY");
  if (!key) throw new Error("CANARY_AI_API_KEY is not set");
  return key;
}

async function parseResponse(response: Response): Promise<JsonObject> {
  const text = await response.text();
  let body: JsonObject;
  try {
    body = JSON.parse(text) as JsonObject;
  } catch {
    throw new Error(`CanaryLLM returned non-JSON (${response.status}): ${text.slice(0, 300)}`);
  }
  if (!response.ok && response.status !== 202) {
    const message = body.message ?? body.error ?? response.statusText;
    throw new Error(`CanaryLLM API error (${response.status}): ${String(message)}`);
  }
  return body;
}

async function post(path: string, payload: JsonObject): Promise<{ status: number; body: JsonObject }> {
  const response = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  return { status: response.status, body: await parseResponse(response) };
}

async function modelCatalogue(): Promise<Record<string, unknown>> {
  const response = await fetch(`${baseUrl()}/api/public/models`);
  const body = await parseResponse(response);
  return (body.data ?? body) as Record<string, unknown>;
}

async function currentModel(
  provider: string,
  capability: string,
  preferred?: (model: Record<string, unknown>) => boolean,
): Promise<string> {
  const catalogue = await modelCatalogue();
  const providerEntry = catalogue[provider];
  if (!providerEntry || typeof providerEntry !== "object") {
    throw new Error(`Provider is absent from the current CanaryLLM catalogue: ${provider}`);
  }
  const models = (providerEntry as Record<string, unknown>).models;
  if (!Array.isArray(models)) throw new Error(`Provider has no model list: ${provider}`);
  const candidates = models.filter((model): model is Record<string, unknown> => {
    if (!model || typeof model !== "object") return false;
    const capabilities = (model as Record<string, unknown>).capabilities;
    return Array.isArray(capabilities) && capabilities.includes(capability);
  });
  const selected = (preferred ? candidates.find(preferred) : undefined) ?? candidates[0];
  if (!selected || typeof selected.id !== "string") {
    throw new Error(`No current ${provider} model supports ${capability}`);
  }
  return selected.id;
}

async function currentModelIds(provider: string, capability: string): Promise<string[]> {
  const catalogue = await modelCatalogue();
  const providerEntry = catalogue[provider];
  const models = providerEntry && typeof providerEntry === "object"
    ? (providerEntry as Record<string, unknown>).models
    : undefined;
  if (!Array.isArray(models)) throw new Error(`Provider has no model list: ${provider}`);
  return models.flatMap((model) => {
    if (!model || typeof model !== "object") return [];
    const candidate = model as Record<string, unknown>;
    const capabilities = candidate.capabilities;
    return typeof candidate.id === "string" && Array.isArray(capabilities) && capabilities.includes(capability)
      ? [candidate.id]
      : [];
  });
}

function isModelUnavailable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /model.*not available|not available.*region|unsupported model|model_not_found/i.test(message);
}

async function enqueue(path: string, payload: JsonObject, args: ParsedArgs): Promise<JsonObject | undefined> {
  if (args.flags.has("dry-run")) {
    console.log(JSON.stringify({ path, payload }, null, 2));
    return undefined;
  }
  const { body } = await post(path, payload);
  const queueId = (body as QueueEnvelope).data?.queueId;
  if (!queueId) throw new Error("CanaryLLM did not return a queueId");
  return poll(queueId, positiveInteger(option(args, "timeout-ms"), 600_000, "timeout-ms"));
}

async function poll(queueId: string, timeoutMs: number): Promise<JsonObject> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const { status, body } = await post("/api/llm/queue/result", { queueId });
    if (status === 200) {
      const envelope = body as QueueEnvelope;
      if (envelope.data?.result) return envelope.data.result;
      if (envelope.data?.status === "error") throw new Error(envelope.error ?? envelope.message ?? "Queue task failed");
    }
    await Bun.sleep(750);
  }
  throw new Error(`CanaryLLM queue timed out after ${timeoutMs}ms`);
}

function defaultChatTarget(): { provider: string; model?: string } {
  const configured = readEnv("CANARY_AI_MODEL", "CANARYLLM_MODEL");
  if (!configured) return { provider: "lmstudio" };
  const separator = configured.indexOf("/");
  if (separator < 0) return { provider: "lmstudio", model: configured };
  return { provider: configured.slice(0, separator), model: configured.slice(separator + 1) };
}

function printResult(result: JsonObject, json: boolean): void {
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const content = result.content;
  console.log(typeof content === "string" ? content : JSON.stringify(result, null, 2));
}

async function runCompletion(args: ParsedArgs): Promise<void> {
  const query = await readInput(args);
  const defaults = defaultChatTarget();
  let provider = option(args, "provider") ?? defaults.provider;
  let model = option(args, "model") ?? defaults.model;
  let fallbackModels: string[] = [];
  let system = option(args, "system");
  let webSearch: JsonObject | undefined;

  if (args.command === "research") {
    provider = "perplexity";
    model = option(args, "model") ?? await currentModel(
      provider,
      "chat",
      args.flags.has("reason")
        ? (candidate) => String(candidate.id).includes("reasoning")
        : (candidate) => String(candidate.id).includes("pro") && !String(candidate.id).includes("reasoning"),
    );
    system ??= "Research the query using current web sources. Keep citations inline and include source URLs.";
  } else if (args.command === "x-search") {
    provider = "xai";
    const explicitModel = option(args, "model");
    if (explicitModel) {
      model = explicitModel;
    } else {
      const candidates = await currentModelIds(provider, "chat");
      model = candidates[0];
      fallbackModels = candidates.slice(1);
    }
    system ??= "Search X and the web for current evidence. Distinguish direct posts from inference and preserve source links.";
    const xSearch: JsonObject = {};
    if (options(args, "allow-handle").length) xSearch.allowedHandles = options(args, "allow-handle");
    if (options(args, "exclude-handle").length) xSearch.excludedHandles = options(args, "exclude-handle");
    if (option(args, "from")) xSearch.fromDate = option(args, "from");
    if (option(args, "to")) xSearch.toDate = option(args, "to");
    if (args.flags.has("images")) xSearch.enableImageUnderstanding = true;
    if (args.flags.has("videos")) xSearch.enableVideoUnderstanding = true;
    webSearch = { enabled: true, xSearch };
  }

  if (!model) model = await currentModel(provider, "chat");

  const messages = [
    ...(system ? [{ role: "system", content: system }] : []),
    { role: "user", content: query },
  ];
  const payload: JsonObject = { provider, messages };
  if (model) payload.model = model;
  const defaultMaxTokens = args.command === "research" ? 4_000 : 2_000;
  const maxTokens = positiveInteger(option(args, "max-tokens"), defaultMaxTokens, "max-tokens");
  payload.maxTokens = maxTokens;
  const temperature = numberOption(option(args, "temperature"), "temperature");
  if (temperature !== undefined) payload.temperature = temperature;
  if (webSearch) payload.webSearch = webSearch;
  if (option(args, "tag")) payload.tag = option(args, "tag");
  if (option(args, "service")) payload.service = option(args, "service");

  let result: JsonObject | undefined;
  const candidates = [model, ...fallbackModels].filter((candidate): candidate is string => Boolean(candidate));
  for (const [index, candidate] of candidates.entries()) {
    payload.model = candidate;
    try {
      result = await enqueue("/api/llm/complete", payload, args);
      break;
    } catch (error) {
      if (index === candidates.length - 1 || !isModelUnavailable(error)) throw error;
      console.error(`CanaryLLM model unavailable, trying current fallback: ${candidates[index + 1]}`);
    }
  }
  if (result) printResult(result, args.flags.has("json"));
}

function mimeFromPath(path: string): string {
  const extension = extname(path).toLowerCase();
  return ({ ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" })[extension] ?? "application/octet-stream";
}

async function referenceValue(value: string): Promise<string> {
  if (/^(https?:|data:)/.test(value)) return value;
  const file = Bun.file(value);
  if (!(await file.exists())) throw new Error(`Reference image not found: ${value}`);
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  return `data:${mimeFromPath(value)};base64,${data}`;
}

function extensionForMime(mime: string): string {
  return ({ "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp" })[mime] ?? ".bin";
}

async function saveImages(result: JsonObject, outputDir: string): Promise<string[]> {
  const images = result.images;
  if (!Array.isArray(images) || images.length === 0) throw new Error("CanaryLLM returned no images");
  await mkdir(outputDir, { recursive: true });
  const paths: string[] = [];

  for (const [index, item] of images.entries()) {
    if (!item || typeof item !== "object") continue;
    const image = item as Record<string, unknown>;
    const data = image.data;
    const mimeType = typeof image.mimeType === "string" ? image.mimeType : "image/png";
    if (typeof data !== "string") continue;
    const target = join(outputDir, `image-${index + 1}${extensionForMime(mimeType)}`);
    if (/^https?:/.test(data)) {
      const response = await fetch(data);
      if (!response.ok) throw new Error(`Could not download generated image (${response.status})`);
      await Bun.write(target, await response.arrayBuffer());
    } else {
      const base64 = data.startsWith("data:") ? data.slice(data.indexOf(",") + 1) : data;
      await Bun.write(target, Buffer.from(base64, "base64"));
    }
    paths.push(target);
  }
  if (!paths.length) throw new Error("CanaryLLM returned images in an unsupported shape");
  return paths;
}

async function runImage(args: ParsedArgs): Promise<void> {
  const prompt = await readInput(args);
  const provider = option(args, "provider") ?? "gemini";
  const payload: JsonObject = {
    provider,
    prompt,
    n: positiveInteger(option(args, "count"), 1, "count"),
  };
  for (const name of ["model", "size", "aspect-ratio", "quality", "tag", "service"] as const) {
    const value = option(args, name);
    if (value !== undefined) payload[name === "aspect-ratio" ? "aspectRatio" : name] = value;
  }
  if (!payload.model) payload.model = await currentModel(provider, "image-generation");
  const references = await Promise.all(options(args, "reference").map(referenceValue));
  if (references.length) payload.referenceImages = references;

  const result = await enqueue("/api/llm/generate-image", payload, args);
  if (!result) return;
  if (args.flags.has("json")) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const configured = option(args, "output-dir");
  const outputDir = configured
    ? resolve(configured.replace(/^~(?=\/)/, homedir()))
    : join(homedir(), "Downloads", `canary-ai-${timestamp}`);
  const paths = await saveImages(result, outputDir);
  paths.forEach((path) => console.log(path));
}

async function runModels(args: ParsedArgs): Promise<void> {
  const provider = args.positional[0];
  const data = await modelCatalogue();
  console.log(JSON.stringify(provider ? data[provider] ?? null : data, null, 2));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.command === "models") await runModels(args);
  else if (args.command === "image") await runImage(args);
  else await runCompletion(args);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
