import { driveConfigured, driveEnabled } from "@/lib/drive";

/** Tells the Resources screen whether to show live Drive files or sample data. */
export async function GET() {
  return Response.json({ live: driveEnabled() && driveConfigured() });
}
