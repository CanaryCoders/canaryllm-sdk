import type {
  DecisionParams,
  DecisionQuestion,
  DecisionResult,
} from "../types/decisions";
import { BaseResource } from "./base";

export class DecisionsResource extends BaseResource {
  /**
   * Ask typed questions (choice, score, noul) about a state and get calibrated
   * probabilities back. Runs Laya locally in the EU; synchronous, no queue.
   * Billed per input token (the state counts once per question).
   */
  decide<Q extends Record<string, DecisionQuestion>>(
    params: DecisionParams<Q>,
    signal?: AbortSignal,
  ): Promise<DecisionResult<Extract<keyof Q, string>>> {
    return this.transport.json("POST", "/api/llm/decide", {
      body: params,
      signal,
      retry: "submit",
    });
  }
}
