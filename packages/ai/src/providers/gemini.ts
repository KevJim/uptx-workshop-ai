import { GoogleGenAI } from "@google/genai";
import { type AIProvider, textCompletionInputSchema } from "../types";

export type GeminiClientOverrides = {
  generateContent: (input: { model: string; contents: string }) => Promise<{ text?: string }>;
};

export function createGeminiProvider(
  apiKey: string,
  overrides?: GeminiClientOverrides,
): AIProvider {
  const client = overrides ? null : new GoogleGenAI({ apiKey });
  const generateContent =
    overrides?.generateContent ??
    (async (input: { model: string; contents: string }) => {
      if (!client) {
        throw new Error("Gemini client is not initialized");
      }
      const response = await client.models.generateContent(input);
      return { text: response.text };
    });

  return {
    name: "gemini",
    async completeText(input) {
      const parsed = textCompletionInputSchema.parse(input);
      const response = await generateContent({
        model: "gemini-2.5-flash",
        contents: parsed.prompt,
      });
      return response.text ?? "";
    },
    async analyzeImage() {
      throw new Error("Not implemented in setup phase");
    },
  };
}
