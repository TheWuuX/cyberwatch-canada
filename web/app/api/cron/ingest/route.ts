import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const maxDuration = 60;

type FeedItem = {
  id: string; title: string; summary: string; url: string; publishedAt: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability";
  verification: "official-source"; source: string; region: "Canada" | "International";
  location?: string | null; latitude?: number | null; longitude?: number | null;
};

const CCCS = "https://www.cyber.gc.ca/api/cccs/atom/v1/get?feed=alerts_advisories";
const KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

function xmlText(value: string) {
  return value.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function tag(block: string, name: string) {
  const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? xmlText(match[1].replace(/<[^>]+>/g, "").trim()) : "";
}
function link(block: string) {
  const links = [...block.matchAll(/<link\b([^>]*)\/?\s*>/gi)];
  const chosen = links.find((m) => /rel=["']alternate["']/i.test(m[1])) ?? links[0];
  return xmlText(chosen?.[1].match(/href=["']([^"']+)["']/i)?.[1] ?? "");
}


const QUEBEC_CORROBORATING_SOURCES = [
  { candidateKey:"quebec-ccq-2026",sourceKey:"ccq-985fm",sourceName:"98.5 Montréal (Cogeco Média)",ownerGroup:"cogeco-media",sourceType:"reputable_news",url:"https://www.985fm.ca/audio/798596/le-site-web-de-la-ccq-victime-d-une-cyberattaque",terms:/cyberattaque|intrusion informatique|vol de données|systèmes informatiques.*paralysés/i },
  { candidateKey:"quebec-ccq-2026",sourceKey:"ccq-cybersecurity-news",sourceName:"CybersecurityNews.ca",ownerGroup:"csn-newsroom",sourceType:"reputable_news",url:"https://cybersecuritynews.ca/news/quebec-construction-commission-alert-685000-people-after-cyberattack-data-theft",terms:/cyberattack|data was stolen|personal information was stolen/i },
  { candidateKey:"quebec-energir-2026",sourceKey:"energir-canadian-press",sourceName:"The Canadian Press (via CityNews)",ownerGroup:"the-canadian-press",sourceType:"reputable_news",url:"https://montreal.citynews.ca/2026/12/17/energir-customers-affected-cyberattack/",terms:/cybersecurity incident|cyberattack|100,000.*customer accounts/i },
  { candidateKey:"quebec-energir-2026",sourceKey:"energir-noovo",sourceName:"Noovo Info (La Presse Canadienne)",ownerGroup:"the-canadian-press",sourceType:"reputable_news",url:"https://www.noovo.info/nouvelles/societe/article/cyberattaque-environ-100-000-clients-denergir-touches/",terms:/cyberattaque|100 000 clients|accès non autorisé/i }
] as const;



async function discoverQuebecCorroboration() {
  return Promise.allSettled(QUEBEC_CORROBORATING_SOURCES.map(async source => {
    const response=await fetch(source.url,{cache:"no-store",headers:{"user-agent":"CyberWatchCanada/1.0 (+https://cyberwatch-canada-web.vercel.app)"}});
    if(!response.ok) throw new Error(`${source.sourceKey} HTTP ${response.status}`);
    const excerpt=htmlText(await response.text());
    if(!source.terms.test(excerpt+" "+source.url)) throw new Error(`${source.sourceKey}: corroborating incident language not found`);
    return {...source,excerpt:(excerpt.slice(0,1400)||`${source.sourceName} headline: ${source.url}`)};
  }));
}

type OfficialPrimaryDisclosure = {
  key:string; sourceKey:string; sourceName:string; organization:string; title:string; url:string;
  incidentDate:string|null; reportedAt:string|null; sourceType:"affected_organization"|"privacy_regulator";
  incidentType:string; terms:RegExp; fetch?:boolean; summary?:string;
};
const OFFICIAL_PRIMARY_DISCLOSURES: OfficialPrimaryDisclosure[] = [
  {
    key: "quebec-ccq-2026",
    sourceKey: "ccq-official",
    sourceName: "Commission de la construction du Québec",
    organization: "Commission de la construction du Québec",
    title: "CCQ computer security incident — August 2026",
    url: "https://www.ccq.org/fr-CA/Incident/Incident-de-cybersecurite-aout-2026",
    incidentDate: "2026-08-24", reportedAt: null, sourceType: "affected_organization", incidentType: "data-breach",
    terms: /cyberattaque|cyber.?attack|vol(?:é|és|ées) des renseignements|data theft|personal information.*stolen/i
  },
  {
    key: "quebec-energir-2026",
    sourceKey: "energir-official",
    sourceName: "Énergir",
    organization: "Énergir",
    title: "Énergir customer portal cyber security incident — December 2026",
    url: "https://energir.com/en/cyber-security-incident",
    incidentDate: "2026-12-03", reportedAt: "2026-12-17", sourceType: "affected_organization", incidentType: "data-breach",
    terms: /cyber security incident|unauthorized access to customer accounts/i
  },
  {
    key: "ontario-kingston-police-2026", sourceKey: "ipc-ontario", sourceName: "Information and Privacy Commissioner of Ontario",
    organization: "Kingston Police", title: "Kingston Police ransomware cyberattack — Ontario IPC investigation report",
    url: "https://www.ipc.on.ca/en/cases-of-note/kingston-police-service-board-cyberattack",
    incidentDate: null, reportedAt: "2026-12-04", sourceType: "privacy_regulator", incidentType: "ransomware",
    fetch: false, terms: /ransomware|cyber.?attack/i,
    summary: "The Ontario Privacy Commissioner reports that a threat actor accessed Kingston Police's network through an employee VPN account, encrypted systems and exfiltrated police records. Kingston Police estimated that up to 380,000 people may have been affected."
  },
  {
    key: "ontario-orangeville-2026", sourceKey: "ipc-ontario", sourceName: "Information and Privacy Commissioner of Ontario",
    organization: "Town of Orangeville", title: "Town of Orangeville network intrusion and data exfiltration — Ontario IPC letter",
    url: "https://www.ipc.on.ca/en/media/6862/download?attachment=",
    incidentDate: "2025-04-23", reportedAt: "2026-11-16", sourceType: "privacy_regulator", incidentType: "cyber-incident",
    fetch: false, terms: /cybersecurity incident|network|exfiltration/i,
    summary: "An Ontario IPC letter dated November 16, 2026 says the Town reported the breach on April 23, 2025. The incident involved unauthorized access to the Town's network, encryption of core servers and exfiltration of approximately 365 GB of data affecting about 1,193 individuals."
  }
];

async function discoverOfficialPrimaryDisclosures() {
  const results = await Promise.allSettled(OFFICIAL_PRIMARY_DISCLOSURES.map(async (source) => {
    if (source.fetch === false) return { ...source, summary: source.summary ?? "" };
    const response = await fetch(source.url, {
      cache: "no-store",
      headers: { "user-agent": "CyberWatchCanada/1.0 (+https://cyber-watch-canada.vercel.app)" }
    });
    if (!response.ok) throw new Error(`${source.sourceKey} HTTP ${response.status}`);
    const html = await response.text();
    const summary = htmlText(html);
    if (!source.terms.test(summary)) throw new Error(`${source.sourceKey}: expected cyber-incident language not found`);
    return { ...source, summary };
  }));
  return results;
}

const ALBERTA_BREACH_DECISIONS = "https://oipc.ab.ca/decisions/breach-notification-decisions/";
const CYBER_TERMS = /cyber.?attack|cyber.?security incident|ransomware|credential stuffing|phishing|unauthori[sz]ed access.{0,80}(?:network|system|account|database|email)|(?:network|system|account|database|email).{0,80}unauthori[sz]ed access|compromis(?:e|ed|ing).{0,40}(?:account|network|system|email)|malware|data exfiltration|hacked|network breach|security incident|business email compromise|malicious code|threat actor/i;

function htmlText(value: string) {
  return xmlText(value.replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, "-").replace(/&#8220;|&#8221;/g, '"')
    .replace(/\s+/g, " ").trim());
}

function extractRecentIncidentDate(summary: string): string | null {
  const cutoff = new Date(); cutoff.setMonth(cutoff.getMonth() - 6);
  const iso = summary.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  const monthDate = summary.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(?:(\d{1,2})(?:st|nd|rd|th)?[,]?\s+)?(20\d{2})\b/i);
  let date: Date | null = null;
  if (iso) date = new Date(Date.UTC(Number(iso[1]), Number(iso[2])-1, Number(iso[3])));
  else if (monthDate) {
    const month = new Date(Date.parse(monthDate[1] + ' 1, 2000')).getUTCMonth();
    date = new Date(Date.UTC(Number(monthDate[3]), month, Number(monthDate[2] || 1)));
  }
  if (!date || !Number.isFinite(date.getTime()) || date < cutoff || date > new Date(Date.now() + 86400000)) return null;
  return date.toISOString();
}
async function discoverOpcCanadaIncidents() {
  const response = await fetch("https://www.priv.gc.ca/en/opc-news/news-and-announcements/", { cache: "no-store", headers: { "user-agent": "Mozilla/5.0 (compatible; CyberWatchCanada/1.0)", "accept": "text/html,application/xhtml+xml" } });
  if (!response.ok) throw new Error(`Federal OPC HTTP ${response.status}`);
  const html = await response.text();
  const found: Array<{key:string; organization:string; title:string; summary:string; url:string; reportedAt:string; incidentType:string}> = [];
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = htmlText(match[2]);
    if (!title || !/cyber.?attack|cyber.?incident|ransomware|data breach|hacked|unauthori[sz]ed access/i.test(title)) continue;
    if (/satisfied with|enhanced security measures|commitment|follow.?up|concludes? .*investigation|remediation/i.test(title)) continue;
    const organization = inferOrganization(title);
    if (!organization) continue;
    const url = new URL(match[1], "https://www.priv.gc.ca").toString();
    const start = match.index ?? 0;
    const listingExcerpt = htmlText(html.slice(start, Math.min(html.length, start + 1800)));
    let articleText = listingExcerpt;
    try {
      const articleResponse = await fetch(url, { cache: "no-store", headers: { "user-agent": "Mozilla/5.0 (compatible; CyberWatchCanada/1.0)", "accept": "text/html,application/xhtml+xml" } });
      if (articleResponse.ok) articleText = htmlText(await articleResponse.text());
    } catch {
      // Keep the official listing excerpt if the individual article endpoint blocks automated requests.
    }
    const reportedAt = extractRecentIncidentDate(articleText);
    if (!reportedAt) continue;
    const titleIndex = articleText.indexOf(title);
    const summary = (titleIndex >= 0 ? articleText.slice(titleIndex, titleIndex + 1800) : articleText.slice(0,1800));
    const incidentType = /ransomware/i.test(summary) ? "ransomware" : /phishing/i.test(summary) ? "phishing" : "data-breach";
    const key = "opc-canada:" + normalizedKey(organization) + ":" + reportedAt.slice(0,7);
    found.push({key,organization,title,summary,url,reportedAt,incidentType});
  }
  return [...new Map(found.map(item => [item.key,item])).values()];
}
async function discoverOntarioIpcIncidents() {
  const response = await fetch("https://www.ipc.on.ca/en/whats-new", { cache: "no-store", headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36", "accept": "text/html,application/xhtml+xml", "accept-language": "en-CA,en;q=0.9" } });
  if (!response.ok) throw new Error(`Ontario IPC HTTP ${response.status}`);
  const html = await response.text();
  const found: Array<{key:string; organization:string; title:string; summary:string; url:string; reportedAt:string; incidentType:string}> = [];
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = htmlText(match[2]);
    if (!title || !/cyber.?attack|cyber.?incident|ransomware|malware|phishing|hacked|network intrusion/i.test(title)) continue;
    const start = match.index ?? 0;
    const context = htmlText(html.slice(start, Math.min(html.length, start + 1800)));
    if (!/cyber.?attack|cyber.?incident|ransomware|malware|phishing|hacked|network intrusion/i.test(context)) continue;
    const published = context.match(/Published on\s+((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},\s+20\d{2})/i);
    if (!published) continue;
    const reportedAt = new Date(published[1]).toISOString();
    if (new Date(reportedAt).getTime() < Date.now() - 183*24*60*60*1000) continue;
    const organization = inferOrganization(title + " " + context);
    if (!organization) continue;
    const href = new URL(match[1], "https://www.ipc.on.ca").toString();
    const incidentType = /ransomware/i.test(context) ? "ransomware" : /phishing/i.test(context) ? "phishing" : "cyber-incident";
    const key = "ipc-ontario:" + normalizedKey(organization) + ":" + reportedAt.slice(0,10);
    found.push({key,organization,title,summary:context.slice(0,1800),url:href,reportedAt,incidentType});
  }
  return [...new Map(found.map(item => [item.key,item])).values()];
}
async function discoverAlbertaBreachDecisions() {
  const response = await fetch(ALBERTA_BREACH_DECISIONS, {
    cache: "no-store", headers: { "user-agent": "CyberWatchCanada/1.0 (+https://cyberwatch-canada-web.vercel.app)" }
  });
  if (!response.ok) throw new Error(`Alberta OIPC HTTP ${response.status}`);
  const html = await response.text();
  const found: Array<{ key: string; organization: string; title: string; summary: string; url: string; incidentType: string; incidentDate: string }> = [];
  for (const rowMatch of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const row = rowMatch[1];
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    if (cells.length < 3) continue;
    const decisionId = htmlText(cells[0]);
    const organization = htmlText(cells[1]);
    const summary = htmlText(cells[2]);
    const incidentDate = extractRecentIncidentDate(summary);
    if (!decisionId || !organization || !summary || !incidentDate || !CYBER_TERMS.test(summary)) continue;
    const href = row.match(/<a\b[^>]*href=["']([^"']+)["']/i)?.[1];
    const url = href ? new URL(href, ALBERTA_BREACH_DECISIONS).toString() : ALBERTA_BREACH_DECISIONS;
    const incidentType = /ransomware|encrypt/i.test(summary) ? "ransomware"
      : /phishing/i.test(summary) ? "phishing"
      : /credential stuffing/i.test(summary) ? "credential-stuffing" : "data-breach";
    found.push({ key: `alberta-oipc:${decisionId}`, organization, title: `${organization} — ${decisionId}`,
      summary, url, incidentType, incidentDate });
  }
  return found;
}


type NewsSource = { key:string; name:string; ownerGroup:string; url:string };
const CANADIAN_NEWS_SOURCES: NewsSource[] = [
  { key:"ctv-canada-news", name:"CTV News — Canada", ownerGroup:"bell-media", url:"https://www.ctvnews.ca/arc/outboundfeeds/rss/category/canada/?outputType=xml" },
  { key:"global-canada-news", name:"Global News — Canada", ownerGroup:"corus-entertainment", url:"https://globalnews.ca/canada/feed/" },
  { key:"radio-canada-news", name:"Radio-Canada — Info", ownerGroup:"radio-canada", url:"https://ici.radio-canada.ca/info/rss/info" },
  { key:"la-presse-news", name:"La Presse — Actualités", ownerGroup:"la-presse", url:"https://www.lapresse.ca/actualites/rss" },
  { key:"globe-mail-news", name:"The Globe and Mail — Canada", ownerGroup:"woodbridge", url:"https://www.theglobeandmail.com/arc/outboundfeeds/rss/category/canada/" }
];
const NEWS_INCIDENT_TERMS = /cyber.?attack|ransomware|data breach|data stolen|hacked|hackers|cyber.?incident|security breach|unauthori[sz]ed access|vol de données|cyberattaque|rançongiciel|piratage|attaque informatique|intrusion informatique|données.*volées/i;
const CLAIM_ONLY_TERMS = /claims? (?:to have )?(?:hacked|breached)|claims? responsibility|ransomware (?:gang|group|actor).{0,50}claims?|threat actor claims?|alleged(?:ly)? (?:breach|hack)|dark web post claims?|revendique|prétend avoir (?:piraté|attaqué)|groupe de rançongiciel affirme/i;
const CONTRADICTION_TERMS = /denies? (?:a )?(?:breach|cyberattack|incident)|no (?:evidence|indication) of (?:a )?(?:breach|cyberattack)|not affected by (?:the )?(?:breach|attack)|false alarm|did not occur|report(?:s)? (?:are )?incorrect|aucune preuve de (?:vol|cyberattaque|intrusion)|n['’]a pas été victime|pas d['’]incident/i;
const ROUNDUP_TERMS = /year in review|timeline|round.?up|list of|top \d+|this year in|bilan de l'année|rétrospective/i;
const CANADIAN_CONTEXT = /\bcanad(?:a|ian)\b|qu[eé]bec|ontario|alberta|british columbia|colombie-britannique|manitoba|saskatchewan|nova scotia|nouvelle-[eé]cosse|new brunswick|nouveau-brunswick|newfoundland|terre-neuve|prince edward island|northwest territories|yukon|nunavut|toronto|montr[eé]al|vancouver|ottawa|calgary|edmonton|winnipeg|halifax|canadian government|gouvernement du canada/i;
function rssValue(block:string, name:string) {
  const m=block.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+name+">","i"));
  return m ? xmlText(m[1].replace(/^<!\[CDATA\[|\]\]>$/g,"").replace(/<[^>]+>/g," ").trim()) : "";
}
function rssLink(block:string) {
  const atom=block.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i);
  return atom?.[1] || rssValue(block,"link");
}
function normalizedKey(value:string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100);
}
function inferOrganization(text:string) {
  const patterns = [
    /((?:Government|City|Town|Municipality|County|Regional Municipality) of [A-Z][A-Za-z'’.-]+(?: [A-Z][A-Za-z'’.-]+){0,3})/,
    /((?:Alberta|Ontario|Quebec|Québec|British Columbia|Manitoba|Saskatchewan|Nova Scotia|New Brunswick|Newfoundland and Labrador|Prince Edward Island) government|Government of Canada)/i,
    /([A-Z][A-Za-z&'’.-]+(?: [A-Z][A-Za-z&'’.-]+){0,4} (?:University|College|Hospital|Airlines|Bank|Energy|Telecom|Communications|Health|Insurance|Services|Municipality|Police))/,
    /(Canadian Blood Services|Global Affairs Canada|Interac|Énergir|Energir|Pacific Blue Cross|FreshBooks|Indigo|Flair Airlines|PointClickCare|Staples Canada|Rogers Communications|Canadian Tire|Shopify|McMaster University|Government of Alberta|Government of Ontario|Government of Quebec|Government of British Columbia|Government of Canada|City of Toronto|City of Ottawa|City of Calgary|City of Vancouver|Bell Canada|PowerSchool|IDScan\.net)/i
  ];
  for(const pattern of patterns){const m=text.match(pattern);if(m?.[1])return m[1].trim();}
  return null;
}
async function discoverCanadianNews() {
  const cutoff=Date.now()-45*24*60*60*1000;
  return Promise.allSettled(CANADIAN_NEWS_SOURCES.map(async source=>{
    const response=await fetch(source.url,{cache:"no-store",headers:{"user-agent":"CyberWatchCanada/1.0 (+https://cyberwatch-canada-web-production.up.railway.app)","accept":"application/rss+xml, application/xml, text/xml"}});
    if(!response.ok)throw new Error(`${source.key} HTTP ${response.status}`);
    const xml=await response.text();
    const blocks=[...xml.matchAll(/<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)>/gi)].map(m=>m[1]);
    const articles=[];
    for(const block of blocks){
      const title=rssValue(block,"title");
      const description=rssValue(block,"description")||rssValue(block,"summary")||rssValue(block,"content");
      const url=rssLink(block);
      const rawDate=rssValue(block,"pubDate")||rssValue(block,"published")||rssValue(block,"updated");
      const date=rawDate?new Date(rawDate):null;
      if(!title||!url||!date||!Number.isFinite(date.getTime())||date.getTime()<cutoff||date.getTime()>Date.now()+86400000)continue;
      const combined=title+" "+description;
      if(!NEWS_INCIDENT_TERMS.test(combined)||ROUNDUP_TERMS.test(title)||!CANADIAN_CONTEXT.test(combined))continue;
      const organization=inferOrganization(title+" "+description);
      if(!organization)continue;
      // Keep separate events at the same organization separate. Corroboration is
      // conservative: only matching normalized headlines share an event key.
      // If publishers describe the same event with materially different headlines,
      // leave them as separate candidates rather than risk merging unrelated incidents.
      const identity=normalizedKey(organization);
      const eventIdentity=normalizedKey(title);
      const evidenceKind = CONTRADICTION_TERMS.test(combined) ? "contradiction" : CLAIM_ONLY_TERMS.test(combined) ? "claim_only" : "incident_confirmation";
      articles.push({title,summary:description.slice(0,1800),url,publishedAt:date.toISOString(),organization,
        canonicalKey:"news:"+identity+":"+eventIdentity,source,evidenceKind});
    }
    return {source,articles};
  }));
}

async function loadSources() {
  const outcomes = await Promise.allSettled([
    (async () => {
      const r = await fetch(`${CCCS}&lang=en`, { cache: "no-store" });
      if (!r.ok) throw new Error(`CCCS HTTP ${r.status}`);
      const xml = await r.text();
      return [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map((m): FeedItem => {
        const b = m[1], url = link(b);
        return { id: tag(b, "id") || url, title: tag(b, "title"), summary: tag(b, "summary") || tag(b, "content"),
          url, publishedAt: tag(b, "updated") || tag(b, "published") || null,
          category: "Canadian advisory", verification: "official-source",
          source: "Canadian Centre for Cyber Security", region: "Canada" };
      }).filter((x) => x.title && x.url);
    })(),
    (async () => {
      const r = await fetch(KEV, { cache: "no-store" });
      if (!r.ok) throw new Error(`CISA KEV HTTP ${r.status}`);
      const data = await r.json();
      return (data.vulnerabilities ?? []).map((v: {cveID:string;vulnerabilityName:string;shortDescription:string;dateAdded:string}): FeedItem => ({
        id: v.cveID, title: v.vulnerabilityName || v.cveID, summary: v.shortDescription || "",
        url: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(v.cveID)}`,
        publishedAt: v.dateAdded || null, category: "Known exploited vulnerability",
        verification: "official-source", source: "CISA Known Exploited Vulnerabilities Catalog", region: "International"
      }));
    })()
  ]);
  return [
    { key: "cccs", name: "Canadian Centre for Cyber Security", result: outcomes[0] },
    { key: "cisa-kev", name: "CISA Known Exploited Vulnerabilities", result: outcomes[1] }
  ];
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "DATABASE_URL is not configured" }, { status: 503 });
  }

  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS threat_records (
    source_key TEXT NOT NULL, external_id TEXT NOT NULL, title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '', source_url TEXT NOT NULL, source_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Canadian advisory','Known exploited vulnerability')),
    verification TEXT NOT NULL DEFAULT 'official-source',
    region TEXT NOT NULL CHECK (region IN ('Canada','International')),
    source_published_at TIMESTAMPTZ, first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), raw JSONB NOT NULL DEFAULT '{}'::jsonb,
    location TEXT, latitude DOUBLE PRECISION, longitude DOUBLE PRECISION,
    PRIMARY KEY (source_key, external_id)
  )`;
  await sql`ALTER TABLE threat_records ADD COLUMN IF NOT EXISTS location TEXT`;
  await sql`ALTER TABLE threat_records ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION`;
  await sql`ALTER TABLE threat_records ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION`;
  await sql`CREATE INDEX IF NOT EXISTS threat_records_published_idx ON threat_records (source_published_at DESC NULLS LAST)`;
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
  await sql`ALTER TABLE incident_candidates ADD COLUMN IF NOT EXISTS location_role TEXT`;
  await sql`ALTER TABLE incident_candidates ADD COLUMN IF NOT EXISTS reported_at TIMESTAMPTZ`;
  await sql`ALTER TABLE incident_candidates DROP CONSTRAINT IF EXISTS incident_candidates_location_role_check`;
  await sql`ALTER TABLE incident_candidates ADD CONSTRAINT incident_candidates_location_role_check CHECK (location_role IN ('victim','target','victim_target'))`;
  await sql`CREATE TABLE IF NOT EXISTS incident_evidence (
    id BIGSERIAL PRIMARY KEY, candidate_id BIGINT NOT NULL REFERENCES incident_candidates(id) ON DELETE CASCADE,
    source_key TEXT NOT NULL, source_name TEXT NOT NULL, source_url TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
    evidence_kind TEXT NOT NULL CHECK (evidence_kind IN ('incident_confirmation','investigation','impact_details','location_confirmation','claim_only','contradiction')),
    excerpt TEXT NOT NULL DEFAULT '', published_at TIMESTAMPTZ, retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    independent_of_primary BOOLEAN NOT NULL DEFAULT TRUE, UNIQUE(candidate_id, source_url)
  )`;
  await sql`ALTER TABLE incident_evidence ADD COLUMN IF NOT EXISTS owner_group TEXT`;
  await sql`CREATE TABLE IF NOT EXISTS incident_source_registry (
    source_key TEXT PRIMARY KEY, source_name TEXT NOT NULL,
    source_type TEXT NOT NULL CHECK (source_type IN ('affected_organization','government','privacy_regulator','law_enforcement','reputable_news','other')),
    discovery_url TEXT NOT NULL, enabled BOOLEAN NOT NULL DEFAULT TRUE, notes TEXT NOT NULL DEFAULT '',
    last_checked_at TIMESTAMPTZ, last_success_at TIMESTAMPTZ, last_error TEXT
  )`;
  await sql`ALTER TABLE incident_source_registry ADD COLUMN IF NOT EXISTS owner_group TEXT`;
  await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes) VALUES
    ('opc-canada','Office of the Privacy Commissioner of Canada','privacy_regulator','https://www.priv.gc.ca/en/opc-actions-and-decisions/investigations/','Federal privacy investigations; verify cybersecurity relevance in the primary document.'),
    ('oipc-alberta','Office of the Information and Privacy Commissioner of Alberta','privacy_regulator','https://oipc.ab.ca/decisions/breach-notification-decisions/','Published breach decisions; exclude non-cyber privacy events.'),
    ('ccq-official','Commission de la construction du Québec','affected_organization','https://www.ccq.org/fr-CA/Incident/Incident-de-cybersecurite-aout-2026','Official incident notice; primary evidence only, never independent corroboration.'),
    ('energir-official','Énergir','affected_organization','https://energir.com/en/about/media/news/energir-provides-an-update-on-a-cyber-security-incident','Official incident notice; primary evidence only, never independent corroboration.'),
    ('ipc-ontario-listing','Ontario IPC — News listing','privacy_regulator','https://www.ipc.on.ca/en/cases-of-note','Published case decisions; verify cyber incident details in the primary document.'),
    ('cyber-centre','Canadian Centre for Cyber Security','government','https://www.cyber.gc.ca/en/alerts-advisories','Threat advisories are not automatically confirmation of a victim incident.')
    ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
      discovery_url=EXCLUDED.discovery_url,notes=EXCLUDED.notes`;
  await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes,owner_group)
    VALUES ('ipc-ontario','Information and Privacy Commissioner of Ontario','privacy_regulator','https://www.ipc.on.ca/en/cases-of-note',
      'Official Ontario IPC case reports and published breach letters.', 'ipc-ontario')
    ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
      discovery_url=EXCLUDED.discovery_url,notes=EXCLUDED.notes,owner_group=EXCLUDED.owner_group,enabled=TRUE`;
  await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes)
    VALUES ('opc-canada','Office of the Privacy Commissioner of Canada','privacy_regulator','https://www.priv.gc.ca/en/opc-news/news-and-announcements/',
      'Federal privacy regulator releases; only explicit cyber incidents are ingested.')
    ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
      discovery_url=EXCLUDED.discovery_url,notes=EXCLUDED.notes,enabled=TRUE`;
  await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes)
    VALUES ('ipc-ontario-listing','Ontario IPC — News listing','privacy_regulator','https://www.ipc.on.ca/en/whats-new',
      'Official Ontario privacy regulator disclosures; only explicit cyber incidents are ingested.')
    ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
      discovery_url=EXCLUDED.discovery_url,notes=EXCLUDED.notes,enabled=TRUE`;
  for (const source of CANADIAN_NEWS_SOURCES) {
    await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes,owner_group)
      VALUES (${source.key},${source.name},'reputable_news',${source.url},
        'National Canadian news feed; candidate evidence only, not primary confirmation.',${source.ownerGroup})
      ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
        discovery_url=EXCLUDED.discovery_url,owner_group=EXCLUDED.owner_group,enabled=TRUE`;
  }
  for (const source of QUEBEC_CORROBORATING_SOURCES) {
    await sql`INSERT INTO incident_source_registry (source_key,source_name,source_type,discovery_url,notes,owner_group)
      VALUES (${source.sourceKey},${source.sourceName},${source.sourceType},${source.url},
        'Independent corroboration; count distinct publisher ownership groups, not syndicated outlets.',${source.ownerGroup})
      ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_type=EXCLUDED.source_type,
        discovery_url=EXCLUDED.discovery_url,owner_group=EXCLUDED.owner_group`;
  }

  const run = await sql`INSERT INTO ingestion_runs (status) VALUES ('running') RETURNING id`;
  const runId = run[0].id as number;
  let inserted = 0, updated = 0, errors = 0;
  const details: Record<string, string> = {};

  try {
    const sources = await loadSources();
    // Official organization and privacy-regulator disclosures are ingested as primary evidence only:
    // no independent corroboration or independently supported map coordinates are inferred here.
    const officialResults = await discoverOfficialPrimaryDisclosures();
    for (let i = 0; i < OFFICIAL_PRIMARY_DISCLOSURES.length; i++) {
      const source = OFFICIAL_PRIMARY_DISCLOSURES[i];
      const outcome = officialResults[i];
      if (outcome.status === "rejected") {
        errors++;
        details[source.sourceKey] = String(outcome.reason).slice(0, 500);
        await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
          VALUES (${source.sourceKey},${source.sourceName},'unavailable',NOW(),${details[source.sourceKey]})
          ON CONFLICT (source_key) DO UPDATE SET status='unavailable',last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
        continue;
      }
      const item = outcome.value;
      const candidate = await sql`INSERT INTO incident_candidates
        (canonical_key,organization_name,incident_title,incident_summary,incident_type,incident_date,reported_at,status,confidence_score)
        VALUES (${item.key},${item.organization},${item.title},${item.summary},${item.incidentType},${item.incidentDate}::date,${item.reportedAt}::timestamptz,'pending',75)
        ON CONFLICT (canonical_key) DO UPDATE SET
          organization_name=EXCLUDED.organization_name,incident_title=EXCLUDED.incident_title,
          incident_summary=EXCLUDED.incident_summary,incident_date=EXCLUDED.incident_date,reported_at=EXCLUDED.reported_at,incident_type=EXCLUDED.incident_type,location_name=NULL,location_precision=NULL,latitude=NULL,longitude=NULL,location_evidence_url=NULL,updated_at=NOW()
        RETURNING id`;
      await sql`INSERT INTO incident_evidence
        (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,independent_of_primary)
        VALUES (${candidate[0].id},${item.sourceKey},${item.sourceName},${item.url},${item.sourceType},
          'incident_confirmation',${item.summary.slice(0,1200)},FALSE)
        ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,retrieved_at=NOW()`;
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES (${item.sourceKey},${item.sourceName},'online',NOW(),NOW(),1,NULL)
        ON CONFLICT (source_key) DO UPDATE SET status='online',last_checked_at=NOW(),last_success_at=NOW(),records_seen=1,error_message=NULL`;
      details[item.sourceKey] = `${item.sourceName} official disclosure indexed`;
    }


    // Direct, explicit affected-organization disclosures are authoritative confirmation.
    // Publication does not imply a map location; coordinates must be separately evidenced.
    await sql`UPDATE incident_candidates c SET status='verified',published_at=COALESCE(c.published_at,NOW()),
      confidence_score=GREATEST(c.confidence_score,90),updated_at=NOW()
      WHERE c.status IN ('pending','corroborating')
        AND EXISTS (SELECT 1 FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.source_type='affected_organization'
            AND e.evidence_kind='incident_confirmation' AND e.independent_of_primary=FALSE)
        AND NOT EXISTS (SELECT 1 FROM incident_evidence x WHERE x.candidate_id=c.id AND x.evidence_kind='contradiction')`;
    // Federal OPC news releases are authoritative incident disclosures and investigation notices.
    try {
      const discoveries = await discoverOpcCanadaIncidents();
      for (const item of discoveries) {
        const candidate = await sql`INSERT INTO incident_candidates
          (canonical_key,organization_name,incident_title,incident_summary,incident_type,reported_at,status,confidence_score)
          VALUES (${item.key},${item.organization},${item.title},${item.summary},${item.incidentType},${item.reportedAt}::timestamptz,'pending',75)
          ON CONFLICT (canonical_key) DO UPDATE SET organization_name=EXCLUDED.organization_name,
            incident_title=EXCLUDED.incident_title,incident_summary=EXCLUDED.incident_summary,
            reported_at=EXCLUDED.reported_at,updated_at=NOW() RETURNING id`;
        await sql`INSERT INTO incident_evidence
          (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,published_at,independent_of_primary,owner_group)
          VALUES (${candidate[0].id},'opc-canada','Office of the Privacy Commissioner of Canada',
            ${item.url},'privacy_regulator','incident_confirmation',${item.summary},${item.reportedAt}::timestamptz,FALSE,'opc-canada')
          ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,
            published_at=EXCLUDED.published_at,retrieved_at=NOW(),independent_of_primary=FALSE`;
      }
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES ('opc-canada','Office of the Privacy Commissioner of Canada','online',NOW(),NOW(),${discoveries.length},NULL)
        ON CONFLICT (source_key) DO UPDATE SET status='online',last_checked_at=NOW(),last_success_at=NOW(),
          records_seen=EXCLUDED.records_seen,error_message=NULL`;
      details['opc-canada'] = `${discoveries.length} official federal cyber incident disclosures screened`;
    } catch (error) {
      errors++; details['opc-canada'] = String(error).slice(0,400);
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
        VALUES ('opc-canada','Office of the Privacy Commissioner of Canada','unavailable',NOW(),${details['opc-canada']})
        ON CONFLICT (source_key) DO UPDATE SET status='unavailable',last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
    }
    // Ontario IPC publishes official case summaries, including confirmed ransomware and cyber incidents.
    try {
      const discoveries = await discoverOntarioIpcIncidents();
      for (const item of discoveries) {
        const candidate = await sql`INSERT INTO incident_candidates
          (canonical_key,organization_name,incident_title,incident_summary,incident_type,reported_at,status,confidence_score)
          VALUES (${item.key},${item.organization},${item.title},${item.summary},${item.incidentType},${item.reportedAt}::timestamptz,'pending',75)
          ON CONFLICT (canonical_key) DO UPDATE SET organization_name=EXCLUDED.organization_name,
            incident_title=EXCLUDED.incident_title,incident_summary=EXCLUDED.incident_summary,
            reported_at=EXCLUDED.reported_at,updated_at=NOW() RETURNING id`;
        await sql`INSERT INTO incident_evidence
          (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,published_at,independent_of_primary,owner_group)
          VALUES (${candidate[0].id},'ipc-ontario','Information and Privacy Commissioner of Ontario',
            ${item.url},'privacy_regulator','incident_confirmation',${item.summary},${item.reportedAt}::timestamptz,FALSE,'ipc-ontario')
          ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,
            published_at=EXCLUDED.published_at,retrieved_at=NOW(),independent_of_primary=FALSE`;
      }
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES ('ipc-ontario-listing','Ontario IPC — News listing','online',NOW(),NOW(),${discoveries.length},NULL)
        ON CONFLICT (source_key) DO UPDATE SET status='online',last_checked_at=NOW(),last_success_at=NOW(),
          records_seen=EXCLUDED.records_seen,error_message=NULL`;
      details['ipc-ontario'] = `${discoveries.length} official Ontario cyber incident disclosures screened`;
    } catch (error) {
      errors++; details['ipc-ontario'] = String(error).slice(0,400);
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
        VALUES ('ipc-ontario-listing','Ontario IPC — News listing','unavailable',NOW(),${details['ipc-ontario']})
        ON CONFLICT (source_key) DO UPDATE SET status='unavailable',last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
    }
    // Discover recent Canadian cyber-incident reporting from independent national publishers.
    // News articles are evidence candidates, not automatic confirmations. Publication requires
    // two distinct publisher ownership groups corroborating the same event-specific candidate.
    const newsResults=await discoverCanadianNews();
    for(let i=0;i<CANADIAN_NEWS_SOURCES.length;i++){
      const source=CANADIAN_NEWS_SOURCES[i], outcome=newsResults[i];
      if(outcome.status==="rejected"){
        errors++;details[source.key]=String(outcome.reason).slice(0,400);
        await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
          VALUES (${source.key},${source.name},'unavailable',NOW(),${details[source.key]})
          ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,status='unavailable',
          last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
        continue;
      }
      const articles=outcome.value.articles;
      let candidatesSeen=0;
      for(const article of articles){
        const candidate=await sql`INSERT INTO incident_candidates
          (canonical_key,organization_name,incident_title,incident_summary,incident_type,incident_date,reported_at,status,confidence_score)
          VALUES (${article.canonicalKey},${article.organization},${article.title},${article.summary},
            CASE WHEN ${article.title+" "+article.summary} ~* 'ransomware|rançongiciel' THEN 'ransomware'
              WHEN ${article.title+" "+article.summary} ~* 'phishing|hameçonnage' THEN 'phishing'
              WHEN ${article.title+" "+article.summary} ~* 'data breach|vol de données' THEN 'data-breach'
              ELSE 'cyber-incident' END,
            NULL,${article.publishedAt}::timestamptz,'pending',40)
          ON CONFLICT (canonical_key) DO UPDATE SET
            organization_name=COALESCE(incident_candidates.organization_name,EXCLUDED.organization_name),
            incident_title=CASE WHEN length(EXCLUDED.incident_summary)>length(incident_candidates.incident_summary)
              THEN EXCLUDED.incident_title ELSE incident_candidates.incident_title END,
            incident_summary=CASE WHEN length(EXCLUDED.incident_summary)>length(incident_candidates.incident_summary)
              THEN EXCLUDED.incident_summary ELSE incident_candidates.incident_summary END,
            reported_at=GREATEST(incident_candidates.reported_at,EXCLUDED.reported_at),updated_at=NOW()
          RETURNING id`;
        await sql`INSERT INTO incident_evidence
          (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,published_at,independent_of_primary,owner_group)
          VALUES (${candidate[0].id},${source.key},${source.name},${article.url},'reputable_news',
            ${article.evidenceKind},${article.summary||article.title},${article.publishedAt}::timestamptz,TRUE,${source.ownerGroup})
          ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,evidence_kind=EXCLUDED.evidence_kind,
            published_at=EXCLUDED.published_at,retrieved_at=NOW(),owner_group=EXCLUDED.owner_group`;
        candidatesSeen++;
      }
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES (${source.key},${source.name},'online',NOW(),NOW(),${candidatesSeen},NULL)
        ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,status='online',
          last_checked_at=NOW(),last_success_at=NOW(),records_seen=EXCLUDED.records_seen,error_message=NULL`;
      details[source.key]=`${articles.length} recent cyber-related reports screened; ${candidatesSeen} candidates indexed`;
    }
    // Publish only recent candidates tied to an identified organization and independently reported
    // by at least two distinct publisher ownership groups. No locations are inferred from news copy.
    await sql`UPDATE incident_candidates c SET status='verified',published_at=COALESCE(c.published_at,NOW()),
      confidence_score=GREATEST(c.confidence_score,80),updated_at=NOW()
      WHERE c.status IN ('pending','corroborating')
        AND c.organization_name IS NOT NULL
        AND c.reported_at >= NOW()-INTERVAL '45 days'
        AND (SELECT COUNT(DISTINCT e.owner_group) FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.independent_of_primary=TRUE
            AND e.evidence_kind='incident_confirmation' AND e.source_type='reputable_news'
            AND e.owner_group IS NOT NULL)>=2
        AND NOT EXISTS (SELECT 1 FROM incident_evidence x WHERE x.candidate_id=c.id AND x.evidence_kind='contradiction')`;

    // Corroborate primary disclosures with independent publishers and public records.
    const corroborationResults=await discoverQuebecCorroboration();
    for(let i=0;i<QUEBEC_CORROBORATING_SOURCES.length;i++){
      const source=QUEBEC_CORROBORATING_SOURCES[i], outcome=corroborationResults[i];
      if(outcome.status==="rejected"){
        errors++; details[source.sourceKey]=String(outcome.reason).slice(0,400);
        await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
          VALUES (${source.sourceKey},${source.sourceName},'unavailable',NOW(),${details[source.sourceKey]})
          ON CONFLICT (source_key) DO UPDATE SET status='unavailable',last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
        continue;
      }
      const item=outcome.value;
      const candidate=await sql`SELECT id FROM incident_candidates WHERE canonical_key=${item.candidateKey} LIMIT 1`;
      if(!candidate.length){details[item.sourceKey]="Primary disclosure candidate not present; corroboration held.";continue;}
      await sql`INSERT INTO incident_evidence
        (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,independent_of_primary,owner_group)
        VALUES (${candidate[0].id},${item.sourceKey},${item.sourceName},${item.url},${item.sourceType},
          'incident_confirmation',${item.excerpt},TRUE,${item.ownerGroup})
        ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,retrieved_at=NOW(),
          independent_of_primary=TRUE,owner_group=EXCLUDED.owner_group`;
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES (${item.sourceKey},${item.sourceName},'online',NOW(),NOW(),1,NULL)
        ON CONFLICT (source_key) DO UPDATE SET status='online',last_checked_at=NOW(),last_success_at=NOW(),records_seen=1,error_message=NULL`;
      details[item.sourceKey]="Independent corroboration source checked";
    }

    // Publish incidents once two independent publisher ownership groups corroborate them.
    // Victim-site coordinates are optional and are used only by the globe when separately evidenced.
    await sql`UPDATE incident_candidates c SET status='verified',published_at=COALESCE(c.published_at,NOW()),updated_at=NOW()
      WHERE c.canonical_key IN ('quebec-ccq-2026','quebec-energir-2026')
      AND (SELECT COUNT(DISTINCT e.owner_group) FROM incident_evidence e WHERE e.candidate_id=c.id
        AND e.independent_of_primary=TRUE AND e.evidence_kind='incident_confirmation' AND e.owner_group IS NOT NULL)>=2
      AND NOT EXISTS (SELECT 1 FROM incident_evidence x WHERE x.candidate_id=c.id AND x.evidence_kind='contradiction')`;
    // Alberta OIPC decisions are official discovery evidence. Keep each result pending:
    // one regulator publication alone is not sufficient for automatic publication or map placement.
    try {
      const discoveries = await discoverAlbertaBreachDecisions();
      for (const item of discoveries) {
        const candidate = await sql`INSERT INTO incident_candidates
          (canonical_key,organization_name,incident_title,incident_summary,incident_type,incident_date,status,confidence_score)
          VALUES (${item.key},${item.organization},${item.title},${item.summary},${item.incidentType},${item.incidentDate}::timestamptz,'pending',35)
          ON CONFLICT (canonical_key) DO UPDATE SET
            organization_name=EXCLUDED.organization_name,incident_title=EXCLUDED.incident_title,
            incident_summary=EXCLUDED.incident_summary,incident_type=EXCLUDED.incident_type,
            updated_at=NOW()
          RETURNING id`;
        await sql`INSERT INTO incident_evidence
          (candidate_id,source_key,source_name,source_url,source_type,evidence_kind,excerpt,independent_of_primary)
          VALUES (${candidate[0].id},'oipc-alberta','Office of the Information and Privacy Commissioner of Alberta',
            ${item.url},'privacy_regulator','incident_confirmation',${item.summary},TRUE)
          ON CONFLICT (candidate_id,source_url) DO UPDATE SET excerpt=EXCLUDED.excerpt,retrieved_at=NOW()`;
      }
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES ('oipc-alberta','Office of the Information and Privacy Commissioner of Alberta','online',NOW(),NOW(),${discoveries.length},NULL)
        ON CONFLICT (source_key) DO UPDATE SET status='online',last_checked_at=NOW(),last_success_at=NOW(),
        records_seen=EXCLUDED.records_seen,error_message=NULL`;
      details["oipc-alberta"] = `${discoveries.length} pending cyber-incident candidates discovered`;
    } catch (discoveryError) {
      errors++;
      details["oipc-alberta"] = String(discoveryError).slice(0,500);
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
        VALUES ('oipc-alberta','Office of the Information and Privacy Commissioner of Alberta','unavailable',NOW(),${details["oipc-alberta"]})
        ON CONFLICT (source_key) DO UPDATE SET status='unavailable',last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
    }
    for (const source of sources) {
      if (source.result.status === "rejected") {
        errors++;
        details[source.key] = String(source.result.reason).slice(0, 500);
        await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,error_message)
          VALUES (${source.key},${source.name},'unavailable',NOW(),${details[source.key]})
          ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,status='unavailable',
          last_checked_at=NOW(),error_message=EXCLUDED.error_message`;
        continue;
      }
      const records = source.result.value;
      const result = await sql`
        INSERT INTO threat_records
          (source_key,external_id,title,summary,source_url,source_name,category,verification,region,source_published_at,raw,location,latitude,longitude)
        SELECT ${source.key}, r.id, r.title, r.summary, r.url, r.source, r.category, r.verification,
          r.region, r.published_at, COALESCE(r.raw, to_jsonb(r)),r.location,r.latitude,r.longitude
        FROM jsonb_to_recordset(${JSON.stringify(records.map((item: FeedItem) => ({ ...item, published_at: item.publishedAt, raw: item })))}::jsonb) AS r(
          id text,title text,summary text,url text,source text,category text,verification text,
          region text,published_at timestamptz,raw jsonb,location text,latitude double precision,longitude double precision
        )
        ON CONFLICT (source_key,external_id) DO UPDATE SET title=EXCLUDED.title,summary=EXCLUDED.summary,
          source_url=EXCLUDED.source_url,source_published_at=EXCLUDED.source_published_at,
          last_seen_at=NOW(),raw=EXCLUDED.raw,location=EXCLUDED.location,
          latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude
        RETURNING (xmax = 0) AS inserted
      `;
      const sourceInserted = result.filter((row) => row.inserted === true).length;
      inserted += sourceInserted;
      updated += result.length - sourceInserted;
      await sql`INSERT INTO source_health (source_key,source_name,status,last_checked_at,last_success_at,records_seen,error_message)
        VALUES (${source.key},${source.name},'online',NOW(),NOW(),${records.length},NULL)
        ON CONFLICT (source_key) DO UPDATE SET source_name=EXCLUDED.source_name,status='online',
        last_checked_at=NOW(),last_success_at=NOW(),records_seen=EXCLUDED.records_seen,error_message=NULL`;
      details[source.key] = `${records.length} records`;
    }
    // A material contradiction overrides prior automatic publication until it is resolved.
    await sql`UPDATE incident_candidates c SET status='pending',published_at=NULL,updated_at=NOW()
      WHERE c.status='verified' AND EXISTS (SELECT 1 FROM incident_evidence x
        WHERE x.candidate_id=c.id AND x.evidence_kind='contradiction')`;
    // Re-evaluate all primary official disclosures after every source collector has run.
    await sql`UPDATE incident_candidates c SET status='verified',published_at=COALESCE(c.published_at,NOW()),
      confidence_score=GREATEST(c.confidence_score,90),updated_at=NOW()
      WHERE c.status IN ('pending','corroborating')
        AND EXISTS (SELECT 1 FROM incident_evidence e
          WHERE e.candidate_id=c.id AND e.source_type IN ('affected_organization','privacy_regulator','government')
            AND e.evidence_kind='incident_confirmation' AND e.independent_of_primary=FALSE)
        AND NOT EXISTS (SELECT 1 FROM incident_evidence x WHERE x.candidate_id=c.id AND x.evidence_kind='contradiction')`;
    const status = errors === 0 ? "success" : "partial";
    await sql`UPDATE ingestion_runs SET finished_at=NOW(),status=${status},inserted_count=${inserted},
      updated_count=${updated},error_count=${errors},details=${JSON.stringify(details)}::jsonb WHERE id=${runId}`;
    return NextResponse.json({ status, inserted, updated, errors, details, completedAt: new Date().toISOString() });
  } catch (error) {
    await sql`UPDATE ingestion_runs SET finished_at=NOW(),status='failed',error_count=error_count+1,
      details=${JSON.stringify({ fatal: String(error).slice(0, 500) })}::jsonb WHERE id=${runId}`;
    return NextResponse.json({ status: "failed", error: "Ingestion failed" }, { status: 500 });
  }
}
