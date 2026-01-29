import { NextRequest, NextResponse } from "next/server";
import { generateLLMText } from "@/lib/llm";
import { GenerateResponseSchema, GenerateTextSchema } from "@/lib/schemas";
import { getPersonalities, createResponse, createInsight } from "@/lib/storage";
import { generatePersonalityDescription } from "@/lib/llm";
import { checkRateLimit } from "@/lib/rateLimiter";

// Force dynamic rendering for API routes
export const dynamic = "force-dynamic";

// Estimate tokens (rough approximation: 1 token ≈ 4 characters)
function estimateTokens(text: string, maxOutputTokens: number = 10000): number {
  const inputTokens = Math.ceil(text.length / 4)
  return inputTokens + maxOutputTokens
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Handle text generation from prompt
    if (body.type === "generate-text") {
      const { prompt } = GenerateTextSchema.parse(body);
      
      // Check rate limit
      const estimatedTokens = estimateTokens(prompt, 10000)
      const rateLimit = checkRateLimit(request, estimatedTokens)
      
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { 
            error: rateLimit.error || "Rate limit exceeded",
            rateLimit: {
              remainingRequests: rateLimit.remainingRequests,
              remainingTokens: rateLimit.remainingTokens,
              resetAt: rateLimit.resetAt,
            }
          },
          { status: 429 }
        );
      }

      const generatedText = await generateLLMText(prompt, {
        temperature: 0.9,
        maxTokens: 10000,
      });

      return NextResponse.json({ text: generatedText });
    }

    // Handle response generation with personality
    if (body.type === "generate-response") {
      const { personalityId, inputText, modelId } = GenerateResponseSchema.parse(body);

      // Get personality
      const personalities = await getPersonalities(
        body.userId || "default-user",
      );
      const personality = personalities.find((p) => p.id === personalityId);

      if (!personality) {
        return NextResponse.json(
          { error: "Personality not found" },
          { status: 404 },
        );
      }

      // Check rate limit
      const fullPrompt = `${personality.systemPrompt}\n\n${inputText}`
      const estimatedTokens = estimateTokens(fullPrompt, 10000)
      const rateLimit = checkRateLimit(request, estimatedTokens)
      
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { 
            error: rateLimit.error || "Rate limit exceeded",
            rateLimit: {
              remainingRequests: rateLimit.remainingRequests,
              remainingTokens: rateLimit.remainingTokens,
              resetAt: rateLimit.resetAt,
            }
          },
          { status: 429 }
        );
      }

      // Generate response
      const outputText = await generateLLMText(inputText, {
        systemPrompt: personality.systemPrompt,
        temperature: 0.7,
        maxTokens: 10000,
        modelId: modelId || 'google/gemini-3-flash',
      });

      // Create response record
      const response = await createResponse({
        personalityId,
        inputText,
        outputText,
        metadata: {
          model: modelId || 'anthropic/claude-sonnet-4.5',
          timestamp: new Date().toISOString(),
        },
      });

      // Generate personality description insight
      try {
        const description = await generatePersonalityDescription(
          personality.name,
          personality.systemPrompt,
          outputText,
        );

        await createInsight({
          responseId: response.id,
          type: "description",
          content: description,
        });
      } catch (error) {
        console.error("Failed to generate insight:", error);
        // Don't fail the request if insight generation fails
      }

      return NextResponse.json({ response });
    }

    return NextResponse.json(
      { error: "Invalid request type" },
      { status: 400 },
    );
  } catch (error) {
    console.error("Generation error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Generation failed" },
      { status: 500 },
    );
  }
}
