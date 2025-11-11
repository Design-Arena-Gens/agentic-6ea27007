import { NextResponse } from "next/server";
import { z } from "zod";
import { buildPrediction } from "@/lib/prediction";

const payloadSchema = z.object({
  homeTeamId: z.string().min(1),
  awayTeamId: z.string().min(1),
  neutralVenue: z.boolean(),
  matchType: z.enum(["league", "cup", "continental"]),
  matchPace: z.enum(["cagey", "balanced", "wide-open"]),
  homeMomentum: z.number().min(0).max(1),
  awayMomentum: z.number().min(0).max(1)
});

export async function POST(request: Request) {
  try {
    const payload = payloadSchema.parse(await request.json());
    const prediction = buildPrediction(payload);
    return NextResponse.json(prediction);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request payload", details: error.flatten().fieldErrors },
        { status: 422 }
      );
    }

    const message = error instanceof Error ? error.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
