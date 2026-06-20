import { describe, expect, it } from "vitest";
import { textCompletionInputSchema } from "./types";

describe("textCompletionInputSchema", () => {
  it("accepts a valid prompt", () => {
    const result = textCompletionInputSchema.parse({ prompt: "Hello" });
    expect(result.prompt).toBe("Hello");
  });

  it("rejects an empty prompt", () => {
    expect(() => textCompletionInputSchema.parse({ prompt: "" })).toThrow();
  });

  it("accepts optional maxTokens", () => {
    const result = textCompletionInputSchema.parse({
      prompt: "Hi",
      maxTokens: 100,
    });
    expect(result.maxTokens).toBe(100);
  });
});
