import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 0;

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ status: "unavailable", error: "Database connection is not configured." }, { status: 503 });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [candidateRows, sourceRows, runRows, evidenceRows] = await Promise.all([
      sql`SELECT status, COUNT(*)::int AS count FROM incident_candidates GROUP BY status`,
      sql`SELECT source_key AS key, source_name AS name, status,
        last_checked_at AS "lastCheckedAt", last_success_at AS "lastSuccessAt",
        records_seen AS "recordsSeen", error_message AS error,
        (last_checked_at IS NULL OR last_checked_at < NOW() - INTERVAL '20 minutes') AS stale
        FROM source_health ORDER BY CASE WHEN status <> 'online' THEN 0 ELSE 1 END, source_name`,
      sql`SELECT id, started_at AS "startedAt", finished_at AS "finishedAt", status,
        inserted_count AS inserted, updated_count AS updated, error_count AS errors, details
        FROM ingestion_runs ORDER BY started_at DESC LIMIT 5`,
      sql`SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE independent_of_primary = TRUE)::int AS independent,
        COUNT(DISTINCT owner_group) FILTER (WHERE independent_of_primary = TRUE AND owner_group IS NOT NULL)::int AS independentPublisherGroups
        FROM incident_evidence`
    ]);
    const counts = Object.fromEntries(candidateRows.map((row: any) => [row.status, Number(row.count)]));
    const online = sourceRows.filter((row: any) => row.status === "online" && !row.stale).length;
    const total = sourceRows.length;
    const latestRun = runRows[0] ?? null;
    return NextResponse.json({
      status: "ok",
      generatedAt: new Date().toISOString(),
      candidates: { pending: counts.pending ?? 0, verified: counts.verified ?? 0, rejected: counts.rejected ?? 0, total: Object.values(counts).reduce((sum: number, value: any) => sum + Number(value), 0) },
      sources: { online, total, stale: sourceRows.filter((row: any) => row.stale).length, unavailable: sourceRows.filter((row: any) => row.status !== "online").length, items: sourceRows },
      latestRun,
      recentRuns: runRows,
      evidence: evidenceRows[0] ?? { total: 0, independent: 0, independentPublisherGroups: 0 },
      policy: "Pending claims remain unpublished. Verified incidents require authoritative confirmation or independent event-specific corroboration. Advisories and global vulnerability records are kept separate from Canadian incident counts."
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ status: "error", error: error instanceof Error ? error.message : "Intelligence health query failed." }, { status: 500 });
  }
}
