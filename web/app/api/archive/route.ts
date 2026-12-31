import {intake,officialReports} from "../intake";
import { mergeReports, newestFirst } from "../disclosures";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 300;

export async function GET(request: NextRequest) {
  const language = request.nextUrl.searchParams.get("lang") === "fr" ? "fr" : "en";
  const news=await intake(language);
  const discovered=officialReports(news.all,language);
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ status: "unavailable", language, count: 0, items: [], message: "The historical archive requires the public records database." }, { status: 503 });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [records, incidents] = await Promise.all([
      sql`SELECT external_id AS id, title, summary, source_url AS url,
        source_published_at AS "publishedAt", category, verification,
        source_name AS source, region, location
        FROM threat_records WHERE category IN ('Canadian advisory','Known exploited vulnerability')
        ORDER BY source_published_at DESC NULLS LAST
        LIMIT 1500`,
      sql`SELECT
        c.id::text AS id,
        c.incident_title AS title,
        c.incident_summary AS summary,
        COALESCE((
          SELECT e.source_url FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.evidence_kind='incident_confirmation'
            AND e.source_url ~* '^https?://'
          ORDER BY e.independent_of_primary ASC, e.published_at DESC NULLS LAST LIMIT 1
        ), NULL) AS url,
        COALESCE(c.reported_at,c.incident_date) AS "publishedAt",
        c.incident_date AS "incidentDate",
        c.reported_at AS "reportedAt",
        'Canadian incident' AS category,
        CASE WHEN EXISTS (
          SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id
            AND p.source_type IN ('affected_organization','privacy_regulator','government')
            AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE
        ) THEN 'confirmed-incident' ELSE 'corroborated-incident' END AS verification,
        CASE WHEN EXISTS (
          SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id
            AND p.source_type IN ('affected_organization','privacy_regulator','government')
            AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE
        ) THEN 'Official confirmation' ELSE 'Independent corroborating sources' END AS source,
        'Canada' AS region,
        c.location_name AS location
        FROM incident_candidates c
        WHERE c.status='verified' AND COALESCE(c.reported_at,c.incident_date) <= NOW()
          AND (
            EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id
              AND p.source_type IN ('affected_organization','privacy_regulator','government')
              AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE)
            OR (
              SELECT COUNT(DISTINCT NULLIF(LOWER(TRIM(COALESCE(e.owner_group,r.owner_group))), ''))
              FROM incident_evidence e
              LEFT JOIN incident_source_registry r ON r.source_key=e.source_key
              WHERE e.candidate_id=c.id AND e.independent_of_primary=TRUE
                AND e.evidence_kind='incident_confirmation'
                AND COALESCE(e.owner_group,r.owner_group) IS NOT NULL
            ) >= 2
          )
        ORDER BY COALESCE(c.reported_at,c.incident_date) DESC
        LIMIT 2000`
    ]);
    const items = mergeReports([...incidents,...discovered,...records],language,false).filter((item) => item.url && /^https?:\/\//i.test(String(item.url)));
    const unique = Array.from(new Map(items.map((item) => [String(item.id) + "|" + String(item.category), item])).values());
    unique.sort(newestFirst);
    return NextResponse.json({
      status: "ok",
      language,
      generatedAt: new Date().toISOString(),
      count: unique.length,
      items: unique,
      policy: "This archive contains public records available in connected sources. Canadian incidents are included only after authoritative confirmation or event-specific corroboration by at least two independent publisher ownership groups. Advisories and vulnerability records are kept separate."
    }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ status: "error", language, count: 0, items: [], message: "The public archive is temporarily unavailable." }, { status: 503 });
  }
}

