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

const CANADIAN_CITIES: Record<string, { name: string; latitude: number; longitude: number }> = {
  montreal: { name: "Montréal, QC", latitude: 45.5019, longitude: -73.5674 },
  montréal: { name: "Montréal, QC", latitude: 45.5019, longitude: -73.5674 },
  "quebec city": { name: "Québec, QC", latitude: 46.8139, longitude: -71.2080 },
  québec: { name: "Québec, QC", latitude: 46.8139, longitude: -71.2080 },
  toronto: { name: "Toronto, ON", latitude: 43.6532, longitude: -79.3832 },
  ottawa: { name: "Ottawa, ON", latitude: 45.4215, longitude: -75.6972 },
  vancouver: { name: "Vancouver, BC", latitude: 49.2827, longitude: -123.1207 },
  victoria: { name: "Victoria, BC", latitude: 48.4284, longitude: -123.3656 },
  calgary: { name: "Calgary, AB", latitude: 51.0447, longitude: -114.0719 },
  edmonton: { name: "Edmonton, AB", latitude: 53.5461, longitude: -113.4938 },
  winnipeg: { name: "Winnipeg, MB", latitude: 49.8951, longitude: -97.1384 },
  halifax: { name: "Halifax, NS", latitude: 44.6488, longitude: -63.5752 },
  saskatoon: { name: "Saskatoon, SK", latitude: 52.1332, longitude: -106.6700 },
  regina: { name: "Regina, SK", latitude: 50.4452, longitude: -104.6189 },
  "st. john's": { name: "St. John's, NL", latitude: 47.5615, longitude: -52.7126 },
  fredericton: { name: "Fredericton, NB", latitude: 45.9636, longitude: -66.6431 },
  charlottetown: { name: "Charlottetown, PE", latitude: 46.2382, longitude: -63.1311 },
  whitehorse: { name: "Whitehorse, YT", latitude: 60.7212, longitude: -135.0568 },
  yellowknife: { name: "Yellowknife, NT", latitude: 62.4540, longitude: -114.3718 },
  iqaluit: { name: "Iqaluit, NU", latitude: 63.7467, longitude: -68.5170 }
};

function verifiedMapLocation(title: string) {
  // A pin requires an incident-specific official alert and an explicit city in its title.
  if (!/\b(incident|breach|compromise|compromised|cyberattack|cyber attack|ransomware|intrusion)\b/i.test(title)) return {};
  const normalized = title.toLocaleLowerCase();
  for (const [city, point] of Object.entries(CANADIAN_CITIES)) {
    if ([`in ${city}`, `at ${city}`, `near ${city}`, `dans ${city}`, `à ${city}`, `près de ${city}`].some((phrase) => normalized.includes(phrase))) {
      return { location: point.name, latitude: point.latitude, longitude: point.longitude };
    }
  }
  return {};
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
      ...verifiedMapLocation(tag(block, "title"))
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

  if (process.env.DATABASE_URL) {
    try {
      const sql = neon(process.env.DATABASE_URL);
      const rows = await sql`SELECT external_id AS id,title,summary,source_url AS url,
        source_published_at AS "publishedAt",category,verification,source_name AS source,region,location,latitude,longitude
        FROM threat_records ORDER BY source_published_at DESC NULLS LAST LIMIT 500`;
      // Only historically dated, explicitly located incidents with independent corroboration become globe pins.
      const verifiedIncidents = await sql`SELECT
        c.id::text AS id, c.incident_title AS title, c.incident_summary AS summary,
        COALESCE(c.location_evidence_url, (
          SELECT e.source_url FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.evidence_kind='location_confirmation'
          ORDER BY e.published_at DESC NULLS LAST LIMIT 1
        )) AS url,
        c.incident_date AS "publishedAt", 'Canadian incident' AS category,
        'corroborated-incident' AS verification, 'Independent corroborating sources' AS source,
        'Canada' AS region, c.location_name AS location, c.latitude, c.longitude
        FROM incident_candidates c
        WHERE c.status='verified'
          AND c.incident_date >= NOW() - INTERVAL '6 months'
          AND c.latitude IS NOT NULL AND c.longitude IS NOT NULL
          AND c.location_name IS NOT NULL
          AND EXISTS (SELECT 1 FROM incident_evidence e
            WHERE e.candidate_id=c.id AND e.evidence_kind='location_confirmation')
          AND (SELECT COUNT(DISTINCT e.source_key) FROM incident_evidence e
            WHERE e.candidate_id=c.id AND e.independent_of_primary=TRUE
              AND e.evidence_kind='incident_confirmation') >= 2
        ORDER BY c.incident_date DESC LIMIT 300`;
      const combinedItems = [...verifiedIncidents, ...rows];
      const health = await sql`SELECT source_key,status,last_checked_at FROM source_health`;
      const sourceHealth = Object.fromEntries(health.map((row) => [row.source_key === "cccs" ? "canadianCyberCentre" : "cisaKev", row.status]));
      return NextResponse.json({
        status: Object.values(sourceHealth).length === 2 && Object.values(sourceHealth).every((v) => v === "online") ? "live" : "partial",
        language, publicationPolicy: "Only records directly published in configured authoritative feeds are returned.",
        generatedAt: new Date().toISOString(),
        lastCheckedAt: health.length ? new Date(Math.max(...health.map((row) => new Date(row.last_checked_at as string).getTime()))).toISOString() : null,
        sourceHealth, count: combinedItems.length, items: combinedItems
      }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
    } catch {
      // During initial database provisioning, keep the public feed available from source APIs.
    }
  }
  const results = await Promise.allSettled([getCccs(language), getKev()]);
  const items = results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
  items.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const sourceHealth = {
    canadianCyberCentre: results[0].status === "fulfilled" ? "online" : "unavailable",
    cisaKev: results[1].status === "fulfilled" ? "online" : "unavailable"
  };
  return NextResponse.json({
    status: Object.values(sourceHealth).every((value) => value === "online") ? "live" : "partial",
    language,
    publicationPolicy: "Only records directly published in configured authoritative feeds are returned. Unverified claims and third-party allegations are excluded.",
    generatedAt: new Date().toISOString(),
    lastCheckedAt: new Date().toISOString(),
    sourceHealth,
    count: items.length,
    items
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } });
}
