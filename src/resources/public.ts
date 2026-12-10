import { BaseResource } from "./base";

export interface RegisterParams {
  inviteCode: string;
  /** Label for the key, 1 to 255 characters. */
  name: string;
}

export interface RegisteredKey {
  /** Plaintext key. The gateway returns it only in this response. */
  apiKey: string;
  keyInfo: {
    id: number;
    keyPrefix: string;
    clientName: string;
    permissions: { read: boolean; write: boolean };
    rateLimitPerMinute: number;
    rateLimitPerDay: number;
    createdAt: string;
  };
}

/** Unauthenticated endpoints. These work even without an API key. */
export class PublicResource extends BaseResource {
  /** All providers with their models and public pricing. */
  models(signal?: AbortSignal): Promise<Record<string, any>> {
    return this.transport.json("GET", "/api/public/models", { signal });
  }

  /** Available voices per provider. */
  voices(signal?: AbortSignal): Promise<Record<string, any>> {
    return this.transport.json("GET", "/api/public/voices", { signal });
  }

  /** A short spoken preview of a voice (base64 audio). */
  voicePreview(
    params: { provider: string; voiceId: string },
    signal?: AbortSignal,
  ): Promise<{ audio: string; mimeType: string; voiceId: string }> {
    return this.transport.json("POST", "/api/public/voices/preview", {
      body: params,
      signal,
    });
  }

  /**
   * Create an API key with an invite code. A wrong code throws a
   * `PermissionError` with code `INVALID_INVITE_CODE`.
   */
  register(params: RegisterParams, signal?: AbortSignal): Promise<RegisteredKey> {
    return this.transport.json("POST", "/api/public/register", {
      body: params,
      signal,
      retry: "submit",
    });
  }

  /** The raw OpenAPI specification (YAML). */
  openapi(signal?: AbortSignal): Promise<string> {
    return this.transport.text("GET", "/api/public/openapi.yaml", { signal });
  }
}
