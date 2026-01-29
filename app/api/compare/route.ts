import { NextRequest, NextResponse } from "next/server";
import { getResponses, createInsight } from "@/lib/storage";
import { generatePersonalityComparison } from "@/lib/llm";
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
    const { responseId1, responseId2, userId } = await request.json();

    if (!responseId1 || !responseId2) {
      return NextResponse.json(
        { error: "Both response IDs are required" },
        { status: 400 },
      );
    }

    // Get both responses
    const allResponses = await getResponses();
    const response1 = allResponses.find((r) => r.id === responseId1);
    const response2 = allResponses.find((r) => r.id === responseId2);

    if (!response1 || !response2) {
      return NextResponse.json(
        { error: "One or both responses not found" },
        { status: 404 },
      );
    }

    // Get personality names (would need to fetch from personalities table)
    // For now, using placeholder names
    const personality1Name = "Personality 1";
    const personality2Name = "Personality 2";

    // Check rate limit
    const comparisonPrompt = `${personality1Name}: ${response1.outputText}\n${personality2Name}: ${response2.outputText}\nInput: ${response1.inputText}`
    const estimatedTokens = estimateTokens(comparisonPrompt, 10000)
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

    // Generate comparison
    const comparison = await generatePersonalityComparison(
      personality1Name,
      response1.outputText,
      personality2Name,
      response2.outputText,
      response1.inputText,
    );

    // Create insight
    const insight = await createInsight({
      responseId: responseId1,
      type: "comparison",
      content: comparison,
      comparisonTargetId: responseId2,
    });

    return NextResponse.json({ insight });
  } catch (error) {
    console.error("Error generating comparison:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate comparison",
      },
      { status: 500 },
    );
  }
}
