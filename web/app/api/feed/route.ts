import {intake,officialReports} from "../intake";
import { mergeReports } from "../disclosures";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const revalidate = 900;

type FeedItem = {
  id: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability" | "Canadian incident";
  verification: string;
  source: string;
  region: "Canada" | "International";
  location?: string | null;
  locationRole?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

const CCCS_FEED = "https://www.cyber.gc.ca/api/cccs/atom/v1/get?feed=alerts_advisories";
const CISA_KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

function decodeXml(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function tag(block: string, name: string) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g, "").trim()) : "";
}

function entryUrl(block: string) {
  const links = [...block.matchAll(/<link\b([^>]*)\/?\s*>/gi)];
  const preferred = links.find((match) => /rel=["']alternate["']/i.test(match[1])) ?? links[0];
  return decodeXml(preferred?.[1].match(/href=["']([^"']+)["']/i)?.[1] ?? "");
}


async function getCccs(language: "en" | "fr"): Promise<FeedItem[]> {
  const response = await fetch(`${CCCS_FEED}&lang=${language}`, {
    headers: { accept: "application/atom+xml, application/xml" },
    next: { revalidate: 900 }
  });
  if (!response.ok) throw new Error(`Canadian Cyber Centre feed returned ${response.status}`);
  const xml = await response.text();
  return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map((match): FeedItem => {
    const block = match[1];
    const url = entryUrl(block);
    return {
      id: tag(block, "id") || url,
      title: tag(block, "title"),
      summary: tag(block, "summary") || tag(block, "content"),
      url,
      publishedAt: tag(block, "updated") || tag(block, "published") || null,
      category: "Canadian advisory",
      verification: "official-source",
      source: "Canadian Centre for Cyber Security",
      region: "Canada",
    };
  }).filter((item) => item.title && item.url);
}

async function getKev(): Promise<FeedItem[]> {
  const response = await fetch(CISA_KEV, { cache: "no-store" });
  if (!response.ok) throw new Error(`CISA KEV feed returned ${response.status}`);
  const data = await response.json();
  return (data.vulnerabilities ?? []).map((v: {
    cveID: string; vulnerabilityName: string; shortDescription: string; dateAdded: string;
  }): FeedItem => ({
    id: v.cveID,
    title: v.vulnerabilityName || v.cveID,
    summary: v.shortDescription || "",
    url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cveID)}`,
    publishedAt: v.dateAdded || null,
    category: "Known exploited vulnerability",
    verification: "official-source",
    source: "CISA Known Exploited Vulnerabilities Catalog",
    region: "International"
  }));
}

export async function GET(request: NextRequest) {
  const language = request.nextUrl.searchParams.get("lang") === "fr" ? "fr" : "en";

  const news=await intake(language);
  const discovered=officialReports(news.all,language);
  if (process.env.DATABASE_URL) {
    try {
      const sql = neon(process.env.DATABASE_URL);
      const rows = await sql`SELECT external_id AS id,title,summary,source_url AS url,
        source_published_at AS "publishedAt",category,verification,source_name AS source,region,location,latitude,longitude
        FROM threat_records WHERE category IN ('Canadian advisory','Known exploited vulnerability') ORDER BY source_published_at DESC NULLS LAST LIMIT 500`;
      // The globe applies stricter location requirements through /api/incidents.
      const verifiedIncidents = await sql`SELECT
        c.id::text AS id, c.incident_title AS title, c.incident_summary AS summary,
        COALESCE((
          SELECT e.source_url FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.evidence_kind='incident_confirmation'
            AND e.source_url ~* '^https?://'
          ORDER BY e.independent_of_primary ASC, e.published_at DESC NULLS LAST LIMIT 1
        ), NULL) AS url,
        COALESCE(c.reported_at,c.incident_date) AS "publishedAt", c.incident_date AS "incidentDate", c.reported_at AS "reportedAt", 'Canadian incident' AS category,
        CASE WHEN EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id AND p.source_type IN ('affected_organization','privacy_regulator','government') AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE) THEN 'confirmed-incident' ELSE 'corroborated-incident' END AS verification,\n        CASE WHEN EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id AND p.source_type IN ('affected_organization','privacy_regulator','government') AND p.evidence_kind='incident_confirmation' AND p.independent_of_primary=FALSE) THEN CASE WHEN EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id AND p.source_type='privacy_regulator' AND p.independent_of_primary=FALSE) THEN 'Official privacy regulator disclosure' WHEN EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id AND p.source_type='government' AND p.independent_of_primary=FALSE) THEN 'Official government confirmation' ELSE 'Affected organization disclosure' END ELSE 'Independent corroborating sources' END AS source,
        'Canada' AS region, c.location_name AS location, c.location_role AS "locationRole", c.location_evidence_url AS "locationEvidenceUrl", c.latitude, c.longitude
        FROM incident_candidates c
        WHERE c.status='verified' AND COALESCE(c.reported_at,c.incident_date) <= NOW()
          AND COALESCE(c.reported_at,c.incident_date) >= NOW() - INTERVAL '12 months'
          AND (EXISTS (SELECT 1 FROM incident_evidence p WHERE p.candidate_id=c.id\n              AND p.source_type IN ('affected_organization','privacy_regulator','government') AND p.evidence_kind='incident_confirmation'\n              AND p.independent_of_primary=FALSE)\n            OR (SELECT COUNT(DISTINCT NULLIF(LOWER(TRIM(COALESCE(e.owner_group,r.owner_group))), '')) FROM incident_evidence e\n              LEFT JOIN incident_source_registry r ON r.source_key=e.source_key\n              WHERE e.candidate_id=c.id AND e.independent_of_primary=TRUE\n                AND e.evidence_kind='incident_confirmation' AND COALESCE(e.owner_group,r.owner_group) IS NOT NULL) >= 2)
        ORDER BY COALESCE(c.reported_at,c.incident_date) DESC LIMIT 300`;
      const combinedItems = mergeReports([...verifiedIncidents,...discovered,...rows].filter(r=>/^https?:\/\//i.test(String(r.url))),language,true);
      const health = await sql`SELECT source_key,status,last_checked_at,records_seen,error_message FROM source_health`;
      const sourceHealth = Object.fromEntries(health.map((row) => [row.source_key, row.status]));
      const sourceDetails = Object.fromEntries(health.map((row) => [row.source_key, { recordsSeen: row.records_seen, lastCheckedAt: row.last_checked_at, error: row.error_message }]));
      return NextResponse.json({
        status: health.length > 0 && Object.values(sourceHealth).every((v) => v === "online") ? "live" : "partial",
        language, incidentRecordsAvailable: true, publicationPolicy: "Incidents are published after explicit confirmation by an affected organization or an authoritative government/privacy regulator, or after two independent publisher ownership groups corroborate the same event-specific candidate. Organization identity alone is never sufficient to merge separate events. Unverified claims remain pending; advisories and vulnerabilities are separate record types.",
        generatedAt: new Date().toISOString(),
        lastCheckedAt: health.length ? new Date(Math.max(...health.map((row) => new Date(row.last_checked_at as string).getTime()))).toISOString() : null,
        sourceHealth, sourceDetails, count: combinedItems.length, items: combinedItems
      }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
    } catch {
      // During initial database provisioning, keep the public feed available from source APIs.
    }
  }
  const results = await Promise.allSettled([getCccs(language), getKev()]);
  const fallback = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  const items=mergeReports([...discovered,...fallback],language,true);
  const sourceHealth = {
    canadianCyberCentre: results[0].status === "fulfilled" ? "online" : "unavailable",
    cisaKev: results[1].status === "fulfilled" ? "online" : "unavailable"
  };
  return NextResponse.json({
    status:"partial",
    language, incidentRecordsAvailable: true, databaseAvailable:false,
    publicationPolicy: "Database unavailable. Showing reviewed reports and available public feeds. Unverified claims and third-party allegations are excluded.",
    generatedAt: new Date().toISOString(),
    lastCheckedAt: new Date().toISOString(),
    sourceHealth,
    count: items.length,
    items
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } });
}

