import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 900;

type FeedItem = {
  id: string;
  title: string;
  summary: string;
  url: string;
  publishedAt: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability";
  verification: "official-source";
  source: string;
};

const CCCS_FEED = "https://www.cyber.gc.ca/api/cccs/atom/v1/get?feed=alerts_advisories&lang=en";
const CISA_KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

function decodeXml(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
}

function tag(block: string, name: string) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g, "").trim()) : "";
}

async function getCccs(): Promise<FeedItem[]> {
  const response = await fetch(CCCS_FEED, { headers: { accept: "application/atom+xml, application/xml" }, next: { revalidate: 900 } });
  if (!response.ok) throw new Error("Canadian Cyber Centre feed unavailable");
  const xml = await response.text();
  return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map((match): FeedItem => {
    const block = match[1];
    const href = block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] ?? "";
    const id = tag(block, "id") || href;
    return {
      id, title: tag(block, "title"), summary: tag(block, "summary") || tag(block, "content"),
      url: decodeXml(href), publishedAt: tag(block, "updated") || tag(block, "published"),
      category: "Canadian advisory", verification: "official-source", source: "Canadian Centre for Cyber Security"
    };
  }).filter(item => item.title && item.url);
}

async function getKev(): Promise<FeedItem[]> {
  const response = await fetch(CISA_KEV, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error("CISA KEV feed unavailable");
  const data = await response.json();
  return (data.vulnerabilities ?? []).map((v: {
    cveID: string; vulnerabilityName: string; shortDescription: string; dateAdded: string;
  }): FeedItem => ({
    id: v.cveID, title: v.vulnerabilityName || v.cveID, summary: v.shortDescription || "",
    url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
    publishedAt: v.dateAdded || null, category: "Known exploited vulnerability",
    verification: "official-source", source: "CISA Known Exploited Vulnerabilities Catalog"
  }));
}

export async function GET() {
  const results = await Promise.allSettled([getCccs(), getKev()]);
  const items = results.flatMap(result => result.status === "fulfilled" ? result.value : []);
  items.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  return NextResponse.json({
    status: "live-source-query",
    publicationPolicy: "Only records directly published in configured authoritative feeds are returned. Unverified claims and third-party allegations are excluded.",
    generatedAt: new Date().toISOString(),
    sourceHealth: {
      canadianCyberCentre: results[0].status,
      cisaKev: results[1].status
    },
    count: items.length,
    items
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" } });
}
