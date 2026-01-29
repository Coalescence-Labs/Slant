import { z } from "zod";

// Personality Schema
export const PersonalitySchema = z.object({
  id: z.string().min(1), // Allow any string ID (UUIDs for user-created, strings for defaults)
  name: z.string().min(1),
  systemPrompt: z.string().min(1),
  description: z.string().optional(),
  createdBy: z.string().min(1), // Allow any string (UUIDs for users, special ID for defaults)
  createdAt: z.string().datetime(),
});

export type Personality = z.infer<typeof PersonalitySchema>;

// Response Schema
export const ResponseSchema = z.object({
  id: z.string().uuid(),
  personalityId: z.string().min(1), // Allow any string ID (UUIDs for user-created, strings for defaults)
  inputText: z.string(),
  outputText: z.string(),
  metadata: z
    .object({
      model: z.string().optional(),
      tokens: z.number().optional(),
      duration: z.number().optional(),
    })
    .catchall(z.unknown()), // Allow additional properties
  createdAt: z.string().datetime(),
});

export type Response = z.infer<typeof ResponseSchema>;

// Insight Schema
export const InsightSchema = z.object({
  id: z.string().uuid(),
  responseId: z.string().uuid(),
  type: z.enum(["description", "comparison"]),
  content: z.string(),
  comparisonTargetId: z.string().uuid().optional(),
  createdAt: z.string().datetime(),
});

export type Insight = z.infer<typeof InsightSchema>;

// Copy Event Schema (for analytics)
export const CopyEventSchema = z.object({
  elementId: z.string(),
  destination: z.string(),
  timestamp: z.string().datetime(),
  undone: z.boolean().default(false),
});

export type CopyEvent = z.infer<typeof CopyEventSchema>;

// Create Personality Input
export const CreatePersonalitySchema = z.object({
  name: z.string().min(1),
  systemPrompt: z.string().min(1),
  description: z.string().optional(),
});

export type CreatePersonalityInput = z.infer<typeof CreatePersonalitySchema>;

// Generate Response Input
export const GenerateResponseSchema = z.object({
  type: z.literal('generate-response'),
  personalityId: z.string().min(1), // Allow any string ID, not just UUIDs (for default personalities)
  inputText: z.string().min(1),
  modelId: z.string().optional().default('google/gemini-3-flash'),
  userId: z.string().optional(),
});

export type GenerateResponseInput = z.infer<typeof GenerateResponseSchema>;

// Generate Text from Prompt Input
export const GenerateTextSchema = z.object({
  prompt: z.string().min(1),
});

export type GenerateTextInput = z.infer<typeof GenerateTextSchema>;
