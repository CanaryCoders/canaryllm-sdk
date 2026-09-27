import type { CostInfo } from "./common";

export type DecisionQuestionType = "choice" | "score" | "noul";

export type DecisionQuestion =
  | {
      type: "choice";
      instructions: string;
      /** 2 to 100 options: `{ label: description }` or unique labels. Best under ~20. */
      criteria: Record<string, string | null> | string[];
    }
  | {
      type: "score";
      instructions: string;
      /** 2 to 10 ordered levels, lowest first. */
      criteria: string[];
    }
  | {
      type: "noul";
      instructions: string;
      criteria?: { true?: string; false?: string };
    };

export type DecisionModel = "laya-multilingual" | "laya-english";

export interface DecisionParams<
  Q extends Record<string, DecisionQuestion> = Record<string, DecisionQuestion>,
> {
  provider?: "laya";
  /** Default `laya-multilingual`. `laya-english` handles English text only. */
  model?: DecisionModel;
  /** Text, or an object/array sent to the model as JSON. Max 50k characters. */
  state: string | Record<string, unknown> | unknown[];
  /** 1 to 64 questions keyed by your own ids, at most 512 criteria entries in total. */
  questions: Q;
  tag?: string;
  service?: string;
}

export interface DecisionAnswer {
  type: DecisionQuestionType;
  /** choice: the most likely label. */
  choice?: string;
  /** score: expected zero-based level, sum of i * p_i. */
  score?: number;
  /** noul: probability that the statement is true. */
  noul?: number;
  /** score: level index to label. */
  legend?: Record<string, string>;
  /** choice/score: probability per label or level. */
  probabilities?: Record<string, number>;
  /** 1 - normalized entropy (choice/score), max(p, 1 - p) (noul). Not comparable with Jev. */
  confidence: number;
  /** Passed through from Laya; carries no reliable signal. */
  action?: { act_probability: number };
}

export interface DecisionResult<K extends string = string> {
  answers: Record<K, DecisionAnswer>;
  /** The checkpoint that answered. */
  model: string;
  provider: string;
  requestId: string;
  /** The state counts once per question; outputTokens is always 0. */
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  routing?: Record<string, unknown>;
  inferenceTimeMs: number;
  /** Cost of this call (absent on older gateways). */
  cost?: CostInfo;
}
