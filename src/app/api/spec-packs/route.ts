import { NextResponse } from "next/server";
import { listSpecPacks } from "@/lib/spec-packs";

/** Public list of output spec packs (product defaults). */
export async function GET() {
  return NextResponse.json({
    packs: listSpecPacks(),
    note: "Numeric targets are Remake product defaults, not live platform rule checks.",
  });
}
