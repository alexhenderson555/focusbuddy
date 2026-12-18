import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("Health check DB ping failed:", err);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
