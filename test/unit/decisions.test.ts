import { describe, expect, test } from "bun:test";
import { CanaryCodersAI } from "../../src/client";
import { BadRequestError } from "../../src/core/errors";
import type { DecisionResult } from "../../src/types/decisions";
import { jsonResponse, mockFetch, type RecordedRequest } from "./helpers";

const RESULT: DecisionResult = {
  answers: {
    department: {
      type: "choice",
      choice: "billing",
      probabilities: { billing: 0.9, technical: 0.1 },
      confidence: 0.53,
    },
    refund: { type: "noul", noul: 0.93, confidence: 0.93 },
  },
  model: "laya-multilingual",
  provider: "laya",
  requestId: "laya_1",
  usage: { inputTokens: 287, outputTokens: 0, totalTokens: 287 },
  inferenceTimeMs: 12.4,
  cost: { customerPrice: 0.000012, listPrice: 0.000012, currency: "USD", billing: "metered" },
};

function client(handler: (req: RecordedRequest) => Response) {
  const { fetch, calls } = mockFetch(handler);
  const c = new CanaryCodersAI({ apiKey: "clk_test", baseURL: "https://api.test", fetch });
  return { c, calls };
}

describe("decisions.decide", () => {
  test("posts once to /api/llm/decide and returns the unwrapped result", async () => {
    const { c, calls } = client(() => jsonResponse({ success: true, data: RESULT }));

    const res = await c.decisions.decide({
      state: "I was charged twice",
      questions: {
        department: {
          type: "choice",
          instructions: "Which department?",
          criteria: ["billing", "technical"],
        },
        refund: { type: "noul", instructions: "Does the customer ask for money back?" },
      },
    });

    expect(res.answers.department.choice).toBe("billing");
    expect(res.answers.refund.noul).toBe(0.93);
    expect(res.usage.outputTokens).toBe(0);
    expect(res.cost?.billing).toBe("metered");

    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://api.test/api/llm/decide");
    expect(calls[0]!.method).toBe("POST");
    expect(calls[0]!.body.state).toBe("I was charged twice");
    expect(calls[0]!.body.questions.department.criteria).toEqual(["billing", "technical"]);
  });

  test("forwards model, object state and tag", async () => {
    const { c, calls } = client(() => jsonResponse({ success: true, data: RESULT }));

    await c.decisions.decide({
      model: "laya-english",
      state: { subject: "Invoice", body: "charged twice" },
      questions: { urgency: { type: "score", instructions: "How urgent?", criteria: ["low", "high"] } },
      tag: "triage",
    });

    expect(calls[0]!.body.model).toBe("laya-english");
    expect(calls[0]!.body.state).toEqual({ subject: "Invoice", body: "charged twice" });
    expect(calls[0]!.body.tag).toBe("triage");
  });

  test("does not retry a gateway 5xx (billable submit)", async () => {
    const { c, calls } = client(() =>
      jsonResponse({ success: false, error: "Laya service unavailable", code: "LAYA_SERVICE_UNAVAILABLE" }, { status: 503 }),
    );

    await expect(
      c.decisions.decide({ state: "x", questions: { q: { type: "noul", instructions: "?" } } }),
    ).rejects.toMatchObject({ status: 503, code: "LAYA_SERVICE_UNAVAILABLE" });
    expect(calls).toHaveLength(1);
  });

  test("maps a 400 to BadRequestError", async () => {
    const { c } = client(() =>
      jsonResponse({ success: false, error: "Validation failed", code: "VALIDATION_ERROR" }, { status: 400 }),
    );

    await expect(
      c.decisions.decide({ state: "", questions: { q: { type: "noul", instructions: "?" } } }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
