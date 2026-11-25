import type { CostInfo } from "./common";
export interface ImageGenerateParams {
  provider: "openai" | "gemini" | "vertex" | "xai" | "ollama";
  prompt: string;
  model?: string;
  n?: number;
  size?: string;
  aspectRatio?: string;
  quality?: "standard" | "hd" | "ultra";
  /**
   * Reference/input images for image-to-image and subject/style consistency.
   * Each entry is an http(s) URL, a `data:` URI, or a bare base64 string. When
   * present, the provider routes to its image-edit path. Per-provider max:
   * openai 16, gemini 14, vertex 4, xai 3. Not supported by ollama.
   */
  referenceImages?: string[];
  tag?: string;
  service?: string;
}
export interface GeneratedImage {
  /** base64-encoded image bytes (when returned inline) */
  data?: string;
  url?: string;
  mimeType?: string;
  revisedPrompt?: string;
}
/** Token usage reported by token-billed image models (OpenAI GPT image). */
export interface ImageTokenUsage {
  inputTextTokens: number;
  inputImageTokens: number;
  outputTokens: number;
}
export interface ImageGenerationResult {
  images: GeneratedImage[];
  model: string;
  provider: string;
  usage?: ImageTokenUsage;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface VideoGenerateParams {
  /** xai = Grok Imagine, ltx = local LTX-2. gemini/vertex answer 400 NOT_SUPPORTED since Veo was shut down (22/10/2026). */
  provider: "gemini" | "vertex" | "xai" | "ltx";
  prompt: string;
  model?: string;
  /**
   * xai: "16:9" or "9:16". ltx: any "W:H"; picks a 64-grid size
   * (16:9 = 768x448, 9:16 = 448x768) unless `resolution` is set.
   */
  aspectRatio?: string;
  /**
   * xai: "480p" | "720p". ltx: pixels "WxH"
   * (e.g. "768x512"), each side snapped to a multiple of 64 (256..1536).
   */
  resolution?: string;
  durationSeconds?: number;
  numberOfVideos?: number;
  /** public URL (or data URI) of the start frame for image-to-video */
  imageUrl?: string;
  /** Final frame, interpolates first to last. Was Veo only; rejected by ltx. */
  lastFrameUrl?: string;
  /** id from `video.upload()` for image-to-video */
  fileId?: string;
  tag?: string;
  service?: string;
}
export interface GeneratedVideo {
  data?: string;
  url?: string;
  mimeType?: string;
}
export interface VideoGenerationResult {
  videos: GeneratedVideo[];
  model: string;
  provider: string;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}
export interface VideoUploadResult {
  fileId: string;
  mimeType: string;
}

export type AudioOutputFormat =
  | "mp3_44100_128"
  | "mp3_44100_192"
  | "pcm_16000"
  | "pcm_22050"
  | "pcm_24000"
  | "pcm_44100";

export interface VoiceSettings {
  stability?: number;
  similarityBoost?: number;
  style?: number;
  useSpeakerBoost?: boolean;
  speed?: number;
}

export interface SpeechParams {
  provider: "elevenlabs" | "mlxaudio";
  text: string;
  model?: string;
  voiceId?: string;
  outputFormat?: AudioOutputFormat;
  voiceSettings?: VoiceSettings;
  languageCode?: string;
  previousText?: string;
  nextText?: string;
  applyTextNormalization?: "auto" | "on" | "off";
  previousRequestIds?: string[];
  tag?: string;
  service?: string;
}
export interface TTSResult {
  /** base64-encoded audio bytes */
  audio: string;
  mimeType: string;
  model: string;
  provider: string;
  characterCount?: number;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface TranscribeParams {
  /** speechmatics runs on its EU1 endpoint; its `enhanced-medical` default needs a `language`. */
  provider: "elevenlabs" | "mlxaudio" | "speechmatics";
  /** base64-encoded audio bytes or a public URL */
  audio: string;
  mimeType: string;
  model?: string;
  language?: string;
  diarize?: boolean;
  numSpeakers?: number;
  timestampsGranularity?: "word" | "character";
  tagAudioEvents?: boolean;
  /** Free text that primes the model. Only providers with a prompt field use it. */
  prompt?: string;
  /** Words or short phrases to recognise, most important first. */
  keyterms?: string[];
  tag?: string;
  service?: string;
}
export interface TranscriptWord {
  text: string;
  start?: number;
  end?: number;
  /** e.g. `speaker_0`; set when `diarize` is on. */
  speakerId?: string;
  /** @deprecated The gateway sends `speakerId`; this field was never set. */
  speaker?: string;
  type?: string;
  /** Natural log of the word's probability (0 = certain). ElevenLabs only. */
  logprob?: number;
}
/** What the gateway sent to the provider for `prompt`/`keyterms`, not whether the model used it. */
export interface STTBiasingInfo {
  sentAs: "keyterms" | "prompt" | "none";
  promptSent: boolean;
  keytermsSent: number;
  keytermsDropped: number;
  /** The provider refused the keyterms and the audio was transcribed without them. */
  keytermsRejected?: boolean;
}
export interface STTResult {
  text: string;
  language?: string;
  words?: TranscriptWord[];
  model: string;
  provider: string;
  requestId?: string;
  durationSeconds?: number;
  /** Only set when the request carried a prompt or keyterms. */
  biasing?: STTBiasingInfo;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface SoundEffectParams {
  text: string;
  model?: string;
  durationSeconds?: number;
  promptInfluence?: number;
  loop?: boolean;
  tag?: string;
  service?: string;
}
export interface SoundEffectResult {
  audio: string;
  mimeType: string;
  model: string;
  provider: string;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface MusicParams {
  prompt: string;
  model?: string;
  durationMs?: number;
  forceInstrumental?: boolean;
  tag?: string;
  service?: string;
}
export interface MusicResult {
  audio: string;
  mimeType: string;
  model: string;
  provider: string;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface DialogueInput {
  text: string;
  voiceId: string;
}
export interface DialogueParams {
  inputs: DialogueInput[];
  model?: string;
  outputFormat?: AudioOutputFormat;
  voiceSettings?: VoiceSettings;
  languageCode?: string;
  seed?: number;
  applyTextNormalization?: "auto" | "on" | "off";
  tag?: string;
  service?: string;
}
export interface DialogueResult {
  audio: string;
  mimeType: string;
  model: string;
  provider: string;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface EmbeddingParams {
  provider: "lmstudio";
  /** A single string or an array of strings (max 2048) to embed. */
  input: string | string[];
  /** Embedding model id, e.g. `nomic-embed-text-v1.5`. */
  model?: string;
  /** Output dimensionality for models that support truncation (Matryoshka). */
  dimensions?: number;
  encodingFormat?: "float" | "base64";
  tag?: string;
  service?: string;
}
export interface EmbeddingResult {
  /** One vector per input, in input order. */
  embeddings: number[][];
  model: string;
  provider: string;
  dimensions: number;
  usage: {
    inputTokens: number;
    totalTokens: number;
  };
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}
