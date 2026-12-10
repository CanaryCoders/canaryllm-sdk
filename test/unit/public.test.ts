import { describe, expect, test } from "bun:test";
import { CanaryCodersAI } from "../../src/client";
import { PermissionError } from "../../src/core/errors";
import { jsonResponse, mockFetch, type RecordedRequest } from "./helpers";

function client(handler: (req: RecordedRequest) => Response) {
  const { fetch, calls } = mockFetch(handler);
  return { c: new CanaryCodersAI({ baseURL: "https://api.test", fetch }), calls };
}

describe("public.register", () => {
  test("posts the invite code and name, returns the new key", async () => {
    const data = {
      apiKey: "clk_live_new",
      keyInfo: {
        id: 42,
        keyPrefix: "clk_live",
        clientName: "My App",
        permissions: { read: true, write: true },
        rateLimitPerMinute: 60,
        rateLimitPerDay: 10000,
        createdAt: "2026-12-10T10:00:00Z",
      },
    };
    const { c, calls } = client(() => jsonResponse({ success: true, data }, { status: 201 }));

    const result = await c.public.register({ inviteCode: "code", name: "My App" });

    expect(result).toEqual(data);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://api.test/api/public/register");
    expect(calls[0]!.method).toBe("POST");
    expect(calls[0]!.body).toEqual({ inviteCode: "code", name: "My App" });
  });

  test("throws PermissionError with INVALID_INVITE_CODE on a wrong code", async () => {
    const { c } = client(() =>
      jsonResponse(
        { success: false, error: "Invalid invite code", code: "INVALID_INVITE_CODE" },
        { status: 403 },
      ),
    );

    const err = await c.public
      .register({ inviteCode: "wrong", name: "My App" })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(PermissionError);
    expect((err as PermissionError).code).toBe("INVALID_INVITE_CODE");
  });
});
