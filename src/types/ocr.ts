import type { CostInfo } from "./common";
import type { BoundingBox } from "./vision";

export type OcrRecognitionLevel = "fast" | "accurate";
export type OcrGranularity = "line" | "word";
export type RedactStyle = "blur" | "box" | "pixelate";
export type RedactPreset = "email" | "phone" | "iban" | "credit_card" | "dni_nie";

export interface OcrRecognizeParams {
  /** base64-encoded image bytes (max ~50MB); PNG/JPEG/HEIC/TIFF/WebP */
  image: string;
  /** default "accurate" */
  recognitionLevel?: OcrRecognitionLevel;
  /** BCP-47 codes; omit for automatic language detection */
  languages?: string[];
  /** domain words that bias language correction */
  customWords?: string[];
  minConfidence?: number;
  /** "word" adds per-word boxes; default "line" */
  granularity?: OcrGranularity;
  tag?: string;
  service?: string;
}

export interface OcrWord {
  text: string;
  confidence: number;
  bbox: BoundingBox;
}

export interface OcrLine {
  text: string;
  confidence: number;
  bbox: BoundingBox;
  /** present at word granularity */
  words?: OcrWord[];
}

export interface OcrResult {
  /** all lines joined with \n */
  text: string;
  lines: OcrLine[];
  granularity: string;
  model: string;
  provider: string;
  requestId: string;
  inferenceTimeMs: number;
  imageSize: { width: number; height: number };
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface RedactParams {
  /** base64-encoded image bytes (max ~50MB) */
  image: string;
  /** explicit pixel regions (top-left origin) to redact without OCR */
  regions?: BoundingBox[];
  /** regex patterns matched against recognized text */
  patterns?: string[];
  /** built-in PII patterns */
  presets?: RedactPreset[];
  /** default "word": redact just the matched substring, whole line as fallback */
  granularity?: OcrGranularity;
  /** default "blur"; "box" is the safest for hard PII redaction */
  style?: RedactStyle;
  blurStrength?: number;
  /** hex fill for box style, e.g. "#000000" */
  fillColor?: string;
  /** extra pixels around each redacted rect (default 4) */
  padding?: number;
  recognitionLevel?: OcrRecognitionLevel;
  languages?: string[];
  customWords?: string[];
  minConfidence?: number;
  tag?: string;
  service?: string;
}

export interface RedactionDetection {
  /** matched text (absent for explicit regions) */
  text?: string;
  /** preset name, the regex source, or "explicit_region" */
  pattern: string;
  bbox: BoundingBox;
  lineIndex?: number;
  granularity: string;
}

export interface RedactResult {
  /** base64 PNG with redactions applied */
  redactedImage: string;
  detections: RedactionDetection[];
  regionsRedacted: number;
  counts: Record<string, number>;
  model: string;
  provider: string;
  requestId: string;
  inferenceTimeMs: number;
  imageSize: { width: number; height: number };
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}

export interface OcrLanguages {
  recognitionLevels: Record<string, string[]>;
}
