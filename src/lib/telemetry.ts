import type { UsageReport } from "./types";

// USD per 1M tokens (input, output) — Anthropic first-party API pricing.
const PRICING: Record<string, { input: number; output: number }> = {
  "claude-opus-5": { input: 5, output: 25 },
  "claude-sonnet-5": { input: 3, output: 15 },
  "claude-haiku-4-5": { input: 1, output: 5 },
};

export function computeUsage(
  model: string,
  inputTokens: number,
  outputTokens: number
): UsageReport {
  const price = PRICING[model] ?? PRICING["claude-opus-5"];
  const costUsd =
    (inputTokens / 1_000_000) * price.input +
    (outputTokens / 1_000_000) * price.output;
  return { inputTokens, outputTokens, costUsd };
}

/** Stage timer helper — wraps each pipeline stage and records wall-clock ms. */
export function makeTimer() {
  const timings: { stage: string; ms: number; detail?: string }[] = [];
  return {
    timings,
    async run<T>(stage: string, fn: () => T | Promise<T>, detail?: string): Promise<T> {
      const start = performance.now();
      const result = await fn();
      timings.push({ stage, ms: Math.round(performance.now() - start), detail });
      return result;
    },
  };
}
