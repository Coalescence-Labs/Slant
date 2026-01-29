import { NextRequest, NextResponse } from "next/server";
import { getInsights } from "@/lib/storage";

// Force dynamic rendering for API routes
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const responseId = request.nextUrl.searchParams.get("responseId");

    if (!responseId) {
      return NextResponse.json(
        { error: "Response ID required" },
        { status: 400 },
      );
    }

    const insights = await getInsights(responseId);
    return NextResponse.json({ insights });
  } catch (error) {
    console.error("Error fetching insights:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch insights",
      },
      { status: 500 },
    );
  }
}
