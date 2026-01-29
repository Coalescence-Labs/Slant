import { NextRequest, NextResponse } from "next/server";
import { CreatePersonalitySchema } from "@/lib/schemas";
import {
  getPersonalities,
  createPersonality,
  updatePersonality,
  deletePersonality,
} from "@/lib/storage";
import { generatePersonalityPrompt } from "@/lib/llm";
import { checkRateLimit } from "@/lib/rateLimiter";

// Force dynamic rendering for API routes
export const dynamic = "force-dynamic";

// Estimate tokens (rough approximation: 1 token ≈ 4 characters)
function estimateTokens(text: string, maxOutputTokens: number = 10000): number {
  const inputTokens = Math.ceil(text.length / 4)
  return inputTokens + maxOutputTokens
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId") || "default-user";
    const personalities = await getPersonalities(userId);
    return NextResponse.json({ personalities });
  } catch (error) {
    console.error("Error fetching personalities:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to fetch personalities",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = body.userId || "default-user";

    // Handle AI-generated personality
    if (body.generateFromDescription) {
      // Check rate limit
      const estimatedTokens = estimateTokens(body.description, 10000)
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

      const systemPrompt = await generatePersonalityPrompt(body.description);
      const personalityData = CreatePersonalitySchema.parse({
        name: body.name,
        systemPrompt,
        description: body.description,
      });

      const personality = await createPersonality(userId, personalityData);
      return NextResponse.json({ personality });
    }

    // Handle manual creation
    const personalityData = CreatePersonalitySchema.parse(body);
    const personality = await createPersonality(userId, personalityData);
    return NextResponse.json({ personality });
  } catch (error) {
    console.error("Error creating personality:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to create personality",
      },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;
    const userId = body.userId || "default-user";

    const personality = await updatePersonality(userId, id, updates);
    return NextResponse.json({ personality });
  } catch (error) {
    console.error("Error updating personality:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update personality",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get("userId") || "default-user";
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Personality ID required" },
        { status: 400 },
      );
    }

    await deletePersonality(userId, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting personality:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to delete personality",
      },
      { status: 500 },
    );
  }
}
