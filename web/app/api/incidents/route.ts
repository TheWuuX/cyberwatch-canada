import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 300;

// The database enforces the publication gate; client filters cannot expose pending claims.
export async function GET(request: NextRequest) {
  if (!process.env.DATABASE_URL) return NextResponse.json({ status: "unavailable", incidents: [], error: "Incident database is not configured" }, { status: 503 });
  const params = request.nextUrl.searchParams;
  const allowed = new Set(["24h", "7d", "30d", "6m", "1y"]);
  const window = allowed.has(params.get("window") ?? "") ? params.get("window")! : "6m";
  const interval = window === "24h" ? "24 hours" : window === "7d" ? "7 days" : window === "30d" ? "30 days" : window === "1y" ? "1 year" : "6 months";
  const province = params.get("province");
  const limit = Math.min(200, Math.max(1, Number(params.get("limit") || 100)));
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`ALTER TABLE incident_candidates ADD COLUMN IF NOT EXISTS location_role TEXT`;
    await sql`ALTER TABLE incident_candidates DROP CONSTRAINT IF EXISTS incident_candidates_location_role_check`;
    await sql`ALTER TABLE incident_candidates ADD CONSTRAINT incident_candidates_location_role_check CHECK (location_role IN ('victim','target','victim_target'))`;
    await sql`ALTER TABLE incident_evidence ADD COLUMN IF NOT EXISTS owner_group TEXT`;
    await sql`ALTER TABLE incident_source_registry ADD COLUMN IF NOT EXISTS owner_group TEXT`;

    const rows = await sql`
      SELECT c.id::text AS id, c.incident_title AS title, c.incident_summary AS summary,
        c.incident_type AS category, c.organization_name AS organization,
        c.incident_date AS "incidentDate", c.location_name AS location,
        c.location_precision AS "locationPrecision", c.location_role AS "locationRole", c.latitude, c.longitude,
        c.confidence_score AS "confidenceScore", c.published_at AS "publishedAt",
        COALESCE(json_agg(DISTINCT jsonb_build_object(
          'name', e.source_name, 'url', e.source_url, 'type', e.source_type,
          'evidence', e.evidence_kind, 'publishedAt', e.published_at
        )) FILTER (WHERE e.id IS NOT NULL), '[]'::json) AS evidence
      FROM incident_candidates c LEFT JOIN incident_evidence e ON e.candidate_id = c.id
      WHERE c.status = 'verified' AND c.location_role = 'victim' AND c.incident_date >= NOW() - ${interval}::interval
        AND EXISTS (SELECT 1 FROM incident_evidence loc WHERE loc.candidate_id=c.id AND loc.evidence_kind='location_confirmation')
        AND (SELECT COUNT(DISTINCT COALESCE(x.owner_group,r.owner_group)) FROM incident_evidence x
          LEFT JOIN incident_source_registry r ON r.source_key=x.source_key
          WHERE x.candidate_id=c.id AND x.independent_of_primary=TRUE
            AND x.evidence_kind='incident_confirmation' AND COALESCE(x.owner_group,r.owner_group) IS NOT NULL) >= 2
        AND c.latitude IS NOT NULL AND c.longitude IS NOT NULL
        AND c.latitude BETWEEN -90 AND 90 AND c.longitude BETWEEN -180 AND 180
        AND (${province ?? null}::text IS NULL OR c.location_name ILIKE '%' || ${province ?? null} || '%')
      GROUP BY c.id ORDER BY c.incident_date DESC LIMIT ${limit}
    `;
    return NextResponse.json({ status: "live", window, count: rows.length, policy: "Only verified incidents with explicitly classified, evidence-backed victim locations only and at least two independent incident-confirmation sources are returned. Attack-origin locations are never used as victim pins.", generatedAt: new Date().toISOString(), incidents: rows }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ status: "unavailable", incidents: [], error: "Incident data could not be queried" }, { status: 503 });
  }
}