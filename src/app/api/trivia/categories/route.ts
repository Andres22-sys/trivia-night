import { NextResponse } from "next/server";
import { getCategoryCounts } from "@/lib/store";

export async function GET() {
  return NextResponse.json(getCategoryCounts());
}
