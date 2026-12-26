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
    // Initialize the strict-verification incident schema before the public incident API queries it.
    await sql`CREATE TABLE IF NOT EXISTS incident_candidates (
      id BIGSERIAL PRIMARY KEY, canonical_key TEXT NOT NULL UNIQUE,
      organization_name TEXT, incident_title TEXT NOT NULL, incident_summary TEXT NOT NULL DEFAULT '',
      incident_type TEXT NOT NULL DEFAULT 'unspecified', incident_date TIMESTAMPTZ,
      discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','corroborating','verified','rejected')),
      confidence_score INTEGER NOT NULL DEFAULT 0 CHECK (confidence_score BETWEEN 0 AND 100),
      location_name TEXT, location_precision TEXT CHECK (location_precision IN ('city','province','country')),
      latitude DOUBLE PRECISION, longitude DOUBLE PRECISION, location_evidence_url TEXT,
      published_at TIMESTAMPTZ, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK ((latitude IS NULL AND longitude IS NULL) OR
        (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))
    )`;
    await sql`CREATE TABLE IF NOT EXISTS incident_evidence (
      id BIGSERIAL PRIMARY KEY, candidate_id BIGINT NOT NULL REFERENCES incident_candidates(id) ON DELETE CASCADE,
      source_key TEXT NOT NULL, source_name TEXT NOT NULL, source_url TEXT NOT NULL,
      source_type TEXT NOT NULL CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
      evidence_kind TEXT NOT NULL CHECK (evidence_kind IN ('incident_confirmation','investigation','impact_details','location_confirmation','claim_only','contradiction')),
      excerpt TEXT NOT NULL DEFAULT '', published_at TIMESTAMPTZ, retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      independent_of_primary BOOLEAN NOT NULL DEFAULT TRUE, UNIQUE(candidate_id, source_url)
    )`;
    await sql`CREATE TABLE IF NOT EXISTS incident_source_registry (
      source_key TEXT PRIMARY KEY, source_name TEXT NOT NULL,
      source_type TEXT NOT NULL CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
      discovery_url TEXT NOT NULL, enabled BOOLEAN NOT NULL DEFAULT TRUE, notes TEXT NOT NULL DEFAULT '',
      last_checked_at TIMESTAMPTZ, last_success_at TIMESTAMPTZ, last_error TEXT
    )`;
    await sql`ALTER TABLE incident_evidence ADD COLUMN IF NOT EXISTS owner_group TEXT`;
    await sql`ALTER TABLE incident_source_registry ADD COLUMN IF NOT EXISTS owner_group TEXT`;

    await sql`CREATE INDEX IF NOT EXISTS incident_candidates_date_status_idx ON incident_candidates (status, incident_date DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS incident_evidence_candidate_kind_idx ON incident_evidence (candidate_id, evidence_kind)`;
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
