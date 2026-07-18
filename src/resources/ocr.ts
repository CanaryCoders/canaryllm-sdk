import type { Job } from "../core/job";
import type { PollOptions } from "../types/queue";
import type {
  OcrLanguages,
  OcrRecognizeParams,
  OcrResult,
  RedactParams,
  RedactResult,
} from "../types/ocr";
import { BaseResource } from "./base";

export class OcrResource extends BaseResource {
  recognize(params: OcrRecognizeParams, poll?: PollOptions): Promise<OcrResult> {
    return this.runQueued("/api/ocr/recognize", params, "vision", poll);
  }
  recognizeJob(
    params: OcrRecognizeParams,
    signal?: AbortSignal,
  ): Promise<Job<OcrResult>> {
    return this.submitQueued("/api/ocr/recognize", params, "vision", signal);
  }

  redact(params: RedactParams, poll?: PollOptions): Promise<RedactResult> {
    return this.runQueued("/api/ocr/redact", params, "vision", poll);
  }
  redactJob(
    params: RedactParams,
    signal?: AbortSignal,
  ): Promise<Job<RedactResult>> {
    return this.submitQueued("/api/ocr/redact", params, "vision", signal);
  }

  async languages(signal?: AbortSignal): Promise<OcrLanguages> {
    return this.transport.json<OcrLanguages>("GET", "/api/ocr/languages", {
      signal,
    });
  }
}
