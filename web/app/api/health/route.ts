import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ status: "degraded", database: "not_configured", sources: [], latestRun: null }, { status: 503 });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`SELECT 1 AS database_connection`;
    // These lightweight operational tables are initialized here as well as by ingestion,
    // so an unrun first cron job does not make the health endpoint appear broken.
    await sql`CREATE TABLE IF NOT EXISTS source_health (
      source_key TEXT PRIMARY KEY, source_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('online','unavailable')),
      last_checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_success_at TIMESTAMPTZ,
      records_seen INTEGER NOT NULL DEFAULT 0, error_message TEXT
    )`;
    await sql`CREATE TABLE IF NOT EXISTS ingestion_runs (
      id BIGSERIAL PRIMARY KEY, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      finished_at TIMESTAMPTZ, status TEXT NOT NULL CHECK (status IN ('running','success','partial','failed')),
      inserted_count INTEGER NOT NULL DEFAULT 0, updated_count INTEGER NOT NULL DEFAULT 0,
      error_count INTEGER NOT NULL DEFAULT 0, details JSONB NOT NULL DEFAULT '{}'::jsonb
    )`;
    const [sources, runs] = await Promise.all([
      sql`SELECT source_key AS key, source_name AS name, status, last_checked_at AS "lastCheckedAt", last_success_at AS "lastSuccessAt", records_seen AS "recordsSeen", error_message AS error FROM source_health ORDER BY source_name`,
      sql`SELECT started_at AS "startedAt", finished_at AS "finishedAt", status, inserted_count AS inserted, updated_count AS updated, error_count AS errors FROM ingestion_runs ORDER BY started_at DESC LIMIT 1`
    ]);
    const online = sources.filter((s) => s.status === "online").length;
    const healthy = sources.length > 0 && online === sources.length;
    return NextResponse.json({
      status: healthy ? "healthy" : "degraded",
      database: "connected", sources, sourceCount: sources.length, onlineSources: online,
      latestRun: runs[0] ?? null, generatedAt: new Date().toISOString()
    }, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const diagnostic = error instanceof Error ? error.message.slice(0, 240) : "Unknown database error";
    return NextResponse.json({
      status: "degraded", database: "query_failed", sources: [], latestRun: null,
      diagnostic, generatedAt: new Date().toISOString()
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
