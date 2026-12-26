import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 60;

export async function GET() {
  if (!process.env.DATABASE_URL) return NextResponse.json({ status: "degraded", database: "not_configured", sources: [], latestRun: null }, { status: 503 });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [sources, runs] = await Promise.all([
      sql`SELECT source_key AS key, source_name AS name, status, last_checked_at AS "lastCheckedAt", last_success_at AS "lastSuccessAt", records_seen AS "recordsSeen", error_message AS error FROM source_health ORDER BY source_name`,
      sql`SELECT started_at AS "startedAt", finished_at AS "finished_at", status, inserted_count AS inserted, updated_count AS updated, error_count AS errors FROM ingestion_runs ORDER BY started_at DESC LIMIT 1`
    ]);
    const online = sources.filter((s) => s.status === "online").length;
    return NextResponse.json({ status: sources.length > 0 && online === sources.length ? "healthy" : "degraded", database: "connected", sources, sourceCount: sources.length, onlineSources: online, latestRun: runs[0] ?? null, generatedAt: new Date().toISOString() }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch {
    return NextResponse.json({ status: "degraded", database: "query_failed", sources: [], latestRun: null }, { status: 503 });
  }
}