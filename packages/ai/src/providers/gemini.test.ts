import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGenerateContent, MockGoogleGenAI } = vi.hoisted(() => {
  const mockGenerateContent = vi.fn();
  class MockGoogleGenAI {
    models = { generateContent: mockGenerateContent };
  }
  return { mockGenerateContent, MockGoogleGenAI };
});

vi.mock("@google/genai", () => ({
  GoogleGenAI: MockGoogleGenAI,
}));

import { createGeminiProvider } from "./gemini";

describe("createGeminiProvider", () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
  });

  it("returns a provider named gemini", () => {
    const provider = createGeminiProvider("test-api-key");
    expect(provider.name).toBe("gemini");
  });

  it("completeText validates input before calling the API", async () => {
    const provider = createGeminiProvider("test-api-key");
    await expect(provider.completeText({ prompt: "" })).rejects.toThrow();
  });

  it("completeText returns text from the Gemini API via overrides", async () => {
    const overrideGenerateContent = vi.fn().mockResolvedValue({ text: "Hello from Gemini" });
    const provider = createGeminiProvider("test-api-key", {
      generateContent: overrideGenerateContent,
    });

    const result = await provider.completeText({ prompt: "Say hello" });

    expect(result).toBe("Hello from Gemini");
    expect(overrideGenerateContent).toHaveBeenCalledWith({
      model: "gemini-2.5-flash",
      contents: "Say hello",
    });
  });

  it("completeText returns empty string when API response has no text", async () => {
    const overrideGenerateContent = vi.fn().mockResolvedValue({});
    const provider = createGeminiProvider("test-api-key", {
      generateContent: overrideGenerateContent,
    });

    const result = await provider.completeText({ prompt: "Say hello" });

    expect(result).toBe("");
  });

  it("completeText uses the Google GenAI SDK when no overrides are provided", async () => {
    mockGenerateContent.mockResolvedValue({ text: "SDK response" });

    const provider = createGeminiProvider("test-api-key");
    const result = await provider.completeText({ prompt: "Use SDK" });

    expect(mockGenerateContent).toHaveBeenCalledWith({
      model: "gemini-2.5-flash",
      contents: "Use SDK",
    });
    expect(result).toBe("SDK response");
  });

  it("analyzeImage throws not implemented in setup phase", async () => {
    const provider = createGeminiProvider("test-api-key");
    await expect(provider.analyzeImage({ imageBase64: "abc", prompt: "describe" })).rejects.toThrow(
      "Not implemented in setup phase",
    );
  });
});
