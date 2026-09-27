/** Every provider the gateway can route to. */
export type ProviderType =
  | "gemini"
  | "vertex"
  | "openai"
  | "anthropic"
  | "xai"
  | "lmstudio"
  | "ollama"
  | "perplexity"
  | "elevenlabs"
  | "mlxaudio"
  | "vision"
  | "gcvision"
  | "zhipu"
  | "moonshot"
  | "ocr"
  | "ltx"
  | "laya";

/** Providers that serve text chat / completion. */
export type ChatProvider =
  | "gemini"
  | "vertex"
  | "openai"
  | "anthropic"
  | "xai"
  | "lmstudio"
  | "ollama"
  | "perplexity"
  | "zhipu"
  | "moonshot";

export type ModelCapability =
  | "chat"
  | "vision"
  | "image-generation"
  | "video-generation"
  | "text-to-speech"
  | "speech-to-text"
  | "image-recognition"
  | "face-detection"
  | "web-detection"
  | "conversation"
  | "sound-effect"
  | "music-generation"
  | "dialogue"
  | "realtime-voice"
  | "realtime-translate"
  | "realtime-transcribe"
  | "embeddings"
  | "typed-decision"
  | "reasoning";

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  /** Cache-read tokens (subset of inputTokens), billed at the cached-input rate. */
  cachedTokens?: number;
  /** Anthropic only: cache-write tokens (billed at 1.25x input). */
  cacheCreationTokens?: number;
  reasoningTokens?: number;
}

export interface ModelInfo {
  id: string;
  name: string;
  contextWindow: number;
  maxOutputTokens: number;
  provider: string;
  capabilities: ModelCapability[];
  inputCostPer1k?: number;
  outputCostPer1k?: number;
  costPerImage?: number;
  costPerSecond?: number;
  costPerCharacter?: number;
  costPerHour?: number;
  costPerAnalysis?: number;
  costPerMinute?: number;
  higherContextThreshold?: number;
  higherContextInputCostPer1k?: number;
  higherContextOutputCostPer1k?: number;
  deprecated?: boolean;
  shutdownDate?: string;
  replacedBy?: string;
}

export interface VoiceInfo {
  id: string;
  name: string;
  gender?: string;
  accent?: string;
  age?: string;
  language?: string;
  description?: string;
  preview_url?: string;
  labels?: Record<string, string>;
}

export interface Citation {
  url?: string;
  title?: string;
  text?: string;
  startIndex?: number;
  endIndex?: number;
}

/** The standard CanaryCoders AI success envelope: `{ success: true, data: T }`. */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
}

/**
 * What a call cost you. Present on every task result (chat and media) and on
 * the final chunk of a stream. Absent only on results from older gateways.
 */
export interface CostInfo {
  /** Customer price in USD for this call; 0 when it ran on your own provider key (BYOK). */
  customerPrice: number;
  /**
   * What the call would cost at list rates. Equals `customerPrice` on metered
   * calls; on BYOK calls it is the price you avoided by bringing your own key.
   * Absent on gateways older than 2026-09.
   */
  listPrice?: number;
  currency: "USD";
  billing: "metered" | "byok";
  /** True when served from the completion cache. */
  cached?: boolean;
}
