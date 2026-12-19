import { NextResponse } from "next/server";
import { listSpecPacks } from "@/lib/spec-packs";

/** Public list of output spec packs (product defaults). */
export async function GET() {
  return NextResponse.json({
    packs: listSpecPacks(),
    note: "数值目标为 Remake 产品默认，不是平台实时规则校验。",
  });
}
