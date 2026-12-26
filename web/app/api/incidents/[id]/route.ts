import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 300;

// Public profiles expose verified incidents only. Pending, rejected and conflicting
// uncorroborated claims are never returned by this endpoint.
export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9]+$/.test(id)) return NextResponse.json({ status: "not_found" }, { status: 404 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ status: "unavailable" }, { status: 503 });

  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`ALTER TABLE incident_candidates ADD COLUMN IF NOT EXISTS reported_at TIMESTAMPTZ`;
    await sql`ALTER TABLE incident_evidence ADD COLUMN IF NOT EXISTS owner_group TEXT`;
    await sql`ALTER TABLE incident_source_registry ADD COLUMN IF NOT EXISTS owner_group TEXT`;

    const rows = await sql`
      SELECT c.id::text AS id, c.incident_title AS title, c.incident_summary AS summary,
        c.organization_name AS organization, c.incident_type AS category,
        c.incident_date AS "incidentDate", c.discovered_at AS "discoveredAt",
        c.reported_at AS "reportedAt", c.published_at AS "publishedAt",
        c.updated_at AS "updatedAt",
        CASE WHEN c.location_role IN ('victim','victim_target') AND EXISTS (
          SELECT 1 FROM incident_evidence loc WHERE loc.candidate_id=c.id
            AND loc.evidence_kind='location_confirmation'
        ) THEN c.location_name ELSE NULL END AS location,
        c.location_precision AS "locationPrecision",
        CASE WHEN EXISTS (
          SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id
            AND p.source_type IN ('affected_organization','privacy_regulator','government')
            AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE
        ) THEN 'official-confirmation' ELSE 'independent-corroboration' END AS "verificationBasis"
      FROM incident_candidates c
      WHERE c.id = ${id}::bigint AND c.status='verified'
        AND (
          EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id
            AND p.source_type IN ('affected_organization','privacy_regulator','government')
            AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE)
          OR (
            SELECT COUNT(DISTINCT COALESCE(e.owner_group,r.owner_group))
            FROM incident_evidence e LEFT JOIN incident_source_registry r ON r.source_key=e.source_key
            WHERE e.candidate_id=c.id AND e.independent_of_primary=TRUE
              AND e.evidence_kind='incident_confirmation'
              AND COALESCE(e.owner_group,r.owner_group) IS NOT NULL
          ) >= 2
        )
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ status: "not_found" }, { status: 404 });

    const evidence = await sql`
      SELECT e.id::text AS id, e.source_name AS name, e.source_url AS url,
        e.source_type AS type, e.evidence_kind AS kind, e.excerpt,
        e.published_at AS "publishedAt", e.retrieved_at AS "retrievedAt",
        e.independent_of_primary AS "independentOfPrimary",
        COALESCE(e.owner_group,r.owner_group) AS "publisherGroup"
      FROM incident_evidence e
      LEFT JOIN incident_source_registry r ON r.source_key=e.source_key
      WHERE e.candidate_id=${id}::bigint
        AND e.evidence_kind IN ('incident_confirmation','investigation','impact_details','location_confirmation')
        AND e.source_url ~ '^https?://'
      ORDER BY e.published_at ASC NULLS LAST, e.retrieved_at ASC
    `;
    const incident = rows[0];
    const timeline: { date: string; label: string; source?: string; url?: string }[] = [
      incident.incidentDate ? { date: incident.incidentDate, label: "incident" } : null,
      incident.discoveredAt ? { date: incident.discoveredAt, label: "discovered" } : null,
      incident.reportedAt ? { date: incident.reportedAt, label: "reported" } : null,
      ...evidence.filter((item) => item.publishedAt).map((item) => ({
        date: item.publishedAt, label: "source-publication", source: item.name, url: item.url
      })),
      incident.updatedAt ? { date: incident.updatedAt, label: "record-updated" } : null
    ].filter((event): event is { date: string; label: string; source?: string; url?: string } => Boolean(event))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({
      status: "ok", incident, evidence, timeline,
      policy: "This public profile is available only for incidents that passed the publication verification criteria. Source links and evidence types are shown for transparency. Public reporting is not a complete measure of all cyber incidents."
    }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
