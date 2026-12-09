import { connection } from "next/server";
import { driveAllowed, driveConfigured } from "@/lib/drive";

/** Tells the Resources screen whether to show live Drive files or sample data. */
export async function GET() {
  // Answer per request, never from a copy baked in at build time.
  await connection();
  return Response.json({ live: driveConfigured() && (await driveAllowed()) });
}
