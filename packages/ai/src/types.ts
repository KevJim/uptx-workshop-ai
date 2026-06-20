import { z } from "zod";

export const textCompletionInputSchema = z.object({
  prompt: z.string().min(1),
  maxTokens: z.number().int().positive().optional(),
});

export type TextCompletionInput = z.infer<typeof textCompletionInputSchema>;

export interface AIProvider {
  readonly name: string;
  completeText(input: TextCompletionInput): Promise<string>;
  analyzeImage(input: { imageBase64: string; prompt: string }): Promise<string>;
}
