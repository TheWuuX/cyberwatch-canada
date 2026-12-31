"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, LoaderCircle, RefreshCw, ShieldCheck, Siren, MapPin, Database, Radio, LockKeyhole, TrendingUp, Landmark, HeartPulse, Building2, Lightbulb, Globe2 } from "lucide-react";
import ReportIndex from "./components/ReportIndex";
import ThreatMap from "./components/ThreatMap";
import IntelligenceHealth from "./components/IntelligenceHealth";
import NationalIntelligenceCentres from "./components/NationalIntelligenceCentres";
import PublicObservatoryHub from "./components/PublicObservatoryHub";
import PublicArchive from "./components/PublicArchive";
import "./components/PublicObservatoryHub.css";
import "./components/PublicArchive.css";

type FeedItem = {
  id: string; title: string; summary: string; url: string; publishedAt: string | null; incidentDate?: string | null; reportedAt?: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability" | "Canadian incident";
  verification: string; source: string; region: "Canada" | "International";
  location?: string | null; locationRole?: string | null; latitude?: number | null; longitude?: number | null;
};
type FeedResponse = { incidentRecordsAvailable?: boolean; status: string; generatedAt: string; lastCheckedAt: string; count: number; items: FeedItem[]; sourceHealth: Record<string, string>; sourceDetails?: Record<string, {recordsSeen: number; lastCheckedAt: string; error: string | null}> };
const EMPTY_FEED_ITEMS: FeedItem[] = [];
const WATCHLIST_SECTORS = ["Government","Healthcare","Finance","Energy & utilities","Telecommunications","Transportation","Education & research","Public safety"];
const WATCHLIST_REGIONS = ["BC","AB","SK","MB","ON","QC","NB","NS","PE","NL","YT","NT","NU"];
const SECTOR_MATCHERS: Record<string,RegExp> = {
  "Government": /government|ministry|department|municipality|town of|city of/i,
  "Healthcare": /hospital|healthcare|health services|medical|blood services|clinic/i,
  "Finance": /bank|financial|insurance|credit union|payment services/i,
  "Energy & utilities": /energy|energ[iy]r|natural gas|hydro|utility|electricity/i,
  "Telecommunications": /telecom|bell canada|rogers|telus|communications/i,
  "Transportation": /airlines|airport|transit|railway|transportation|port authority/i,
  "Education & research": /school|university|college|education|powerschool|school board/i,
  "Public safety": /police|fire service|emergency services|public safety/i
};

const copy = {
  en: {
    navDashboard: "Dashboard", navIncidents: "Incidents", navCoverage: "Coverage", navAbout: "About", motto: "A safer, more resilient Canada", activityTitle: "Verified incident activity", activityNote: "Based on published, corroborated incidents only", activityQuiet: "No qualifying incidents in the selected window", priorityTitle: "Priority sectors", priorityNote: "Monitoring scope, not incident counts", sectorGovernment: "Government", sectorHealth: "Healthcare", sectorFinance: "Finance", sectorInfrastructure: "Critical infrastructure", trendTitle: "Source reporting trends", trendNote: "Records received by publication month; advisories and vulnerabilities are not incident counts", insightTitle: "CyberWatch insights", insightOne: "Treat advisories as action signals, not proof of an incident.", insightTwo: "Use multi-factor authentication and monitor unusual account activity.", insightThree: "Keep internet-facing systems patched and maintain tested backups.", systemTitle: "Source connectivity", systemReady: "Source checks responding", systemPartial: "Partial source availability", systemDown: "Source status unavailable",
    status: "PUBLIC MONITOR", eyebrow: "CANADIAN CYBER THREAT INTELLIGENCE",
    title: "Monitor. Verify. Protect.", intro: "A national view of publicly reported cyber threats, official advisories, and vulnerabilities affecting Canada.",
    tracking: "MONITORING STATUS", records: "SOURCE RECORDS", incidents: "CORROBORATED INCIDENTS", checked: "LAST SOURCE CHECK",
    live: "Live source checks", partial: "Partial source availability", unavailable: "Unavailable", loading: "Connecting to sources…",
    mapEyebrow: "NATIONAL RISK & RESILIENCE", mapTitle: "Canadian cyber risk & critical infrastructure",
    mapDesc: "Explore national cyber-risk signals, critical infrastructure sectors and verified incidents. Regional risk ratings and asset locations appear only when supported by reliable public evidence.",
    mapNote: "Provincial coverage view · risk ratings require comparable regional evidence and a published methodology.",
    latest: "LATEST SOURCE REPORTS", feedTitle: "Live intelligence feed", refresh: "Refresh", latestOnly: "Latest 5 records · newest first",
    all: "All", canada: "Canada", vulnerabilities: "Vulnerabilities",
    empty: "No source records are currently available.", emptyDesc: "Try refreshing later. An empty feed does not mean there are no threats.",
    loadingFeed: "Loading source records…", official: "SOURCE-LINKED",
    advisory: "Canadian advisory", kev: "Known exploited vulnerability", incident: "Corroborated Canadian incident",
    canadaRegion: "Canada", international: "International", coverage: "MONITORING SCOPE",
    coverageTitle: "National coverage", coverageDesc: "Live counts reflect records actually returned by connected sources.",
    categories: ["Canadian advisories", "Known exploited vulnerabilities", "Corroborated incidents"],
    about: "VERIFICATION & TRANSPARENCY", aboutTitle: "Signal over noise.",
    aboutText: "An official advisory or vulnerability catalogue entry is not automatically evidence of a confirmed cyber incident in Canada. Incident pins require independent corroboration and a source-supported location.",
    sourceLinked: "Source-linked reporting", timestamps: "Transparent timestamps", confidence: "Clear verification labels",
    footer: "Independent public-source awareness project · Canada",
    policy: "Unverified claims, rumours, and unsupported threat-actor allegations are not published as verified events.",
    sourceStatus: "CONNECTED SOURCE HEALTH", online: "online", offline: "unavailable",
    sixMonths: "PAST SIX MONTHS", privacy: "PRIVACY & TRANSPARENCY", privacyText: "Public-source intelligence only"
  },
  fr: {
    navDashboard: "Tableau de bord", navIncidents: "Incidents", navCoverage: "Couverture", navAbout: "À propos", motto: "Un Canada plus sûr et plus résilient", activityTitle: "Activité des incidents vérifiés", activityNote: "Selon les incidents publiés et corroborés seulement", activityQuiet: "Aucun incident admissible dans la période", priorityTitle: "Secteurs prioritaires", priorityNote: "Portée de la veille, pas un décompte d’incidents", sectorGovernment: "Gouvernement", sectorHealth: "Santé", sectorFinance: "Finance", sectorInfrastructure: "Infrastructures essentielles", trendTitle: "Tendances des rapports des sources", trendNote: "Dossiers reçus selon le mois de publication; les avis et vulnérabilités ne sont pas des décomptes d’incidents", insightTitle: "Perspectives CyberWatch", insightOne: "Traitez les avis comme des signaux d’action, pas comme une preuve d’incident.", insightTwo: "Activez l’authentification multifacteur et surveillez les activités inhabituelles.", insightThree: "Maintenez les systèmes exposés à jour et testez les sauvegardes.", systemTitle: "Connectivité des sources", systemReady: "Les vérifications des sources répondent", systemPartial: "Disponibilité partielle des sources", systemDown: "État des sources indisponible",
    status: "VEILLE PUBLIQUE", eyebrow: "RENSEIGNEMENT SUR LES CYBERMENACES AU CANADA",
    title: "Surveiller. Vérifier. Protéger.", intro: "Un aperçu national des cybermenaces signalées publiquement, des avis officiels et des vulnérabilités touchant le Canada.",
    tracking: "ÉTAT DE LA VEILLE", records: "DOSSIERS DE SOURCES", incidents: "INCIDENTS CORROBORÉS", checked: "DERNIÈRE VÉRIFICATION",
    live: "Sources vérifiées en direct", partial: "Disponibilité partielle", unavailable: "Indisponible", loading: "Connexion aux sources…",
    mapEyebrow: "RENSEIGNEMENT GÉOGRAPHIQUE", mapTitle: "Activité des menaces au Canada",
    mapDesc: "Seuls les incidents corroborés indépendamment avec un lieu de victime appuyé par une source apparaissent. Les sièges sociaux, les origines des attaques et les lieux non vérifiés ne sont jamais affichés. Les avis et vulnérabilités ne sont pas des incidents.",
    mapNote: "Historique : période de six mois. Une carte vide signifie qu’aucun lieu vérifié admissible n’est disponible, et non qu’il n’y a aucune menace.",
    latest: "DERNIERS RAPPORTS DES SOURCES", feedTitle: "Fil de renseignement en direct", refresh: "Actualiser", latestOnly: "5 dossiers récents · du plus récent au plus ancien",
    all: "Tous", canada: "Canada", vulnerabilities: "Vulnérabilités",
    empty: "Aucun dossier source disponible actuellement.", emptyDesc: "Réessayez plus tard. Un fil vide ne signifie pas qu’il n’y a aucune menace.",
    loadingFeed: "Chargement des dossiers…", official: "SOURCE CITÉE",
    advisory: "Avis canadien", kev: "Vulnérabilité exploitée connue", incident: "Incident canadien corroboré",
    canadaRegion: "Canada", international: "International", coverage: "PORTÉE DE LA VEILLE",
    coverageTitle: "Couverture nationale", coverageDesc: "Les nombres reflètent les dossiers réellement retournés par les sources connectées.",
    categories: ["Avis canadiens", "Vulnérabilités exploitées connues", "Incidents corroborés"],
    about: "VÉRIFICATION ET TRANSPARENCE", aboutTitle: "Le signal, pas le bruit.",
    aboutText: "Un avis officiel ou une entrée de catalogue de vulnérabilités ne prouve pas automatiquement qu’un incident confirmé s’est produit au Canada. Les repères exigent une corroboration indépendante et un lieu appuyé par une source.",
    sourceLinked: "Sources citées", timestamps: "Horodatages transparents", confidence: "Niveaux de vérification clairs",
    footer: "Projet indépendant de sensibilisation fondé sur des sources publiques · Canada",
    policy: "Les rumeurs, affirmations non vérifiées et accusations non étayées ne sont pas publiées comme événements vérifiés.",
    sourceStatus: "ÉTAT DES SOURCES CONNECTÉES", online: "en ligne", offline: "indisponible",
    sixMonths: "SIX DERNIERS MOIS", privacy: "CONFIDENTIALITÉ ET TRANSPARENCE", privacyText: "Renseignements de sources publiques uniquement"
  }
};

function formatDate(value: string | null, language: "en" | "fr") {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  if(value.length===10) return value;
  try {
    return new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(date) + " UTC";
  } catch { return "—"; }
}

export default function Home() {
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const seenIncidentIds = useRef<string[] | null>(null);
  const t = copy[language];

  async function loadFeed() {
    setLoading(true);
    try {
      const response = await fetch(`/api/feed?lang=${language}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Feed request failed");
      setFeed(await response.json());
    } catch { setFeed(null); }
    finally { setLoading(false); }
  }

  useEffect(() => { void loadFeed(); }, [language]);

  useEffect(() => {
    setAlertsEnabled(window.localStorage.getItem("cw-browser-alerts") === "enabled" &&
      "Notification" in window && Notification.permission === "granted");
  }, []);

  async function enableAlerts() {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    const enabled = permission === "granted";
    setAlertsEnabled(enabled);
    window.localStorage.setItem("cw-browser-alerts", enabled ? "enabled" : "disabled");
    if (enabled) new Notification("CyberWatch Canada alerts enabled", {
      body: "You will be notified of newly confirmed Canadian incidents while this page is open."
    });
  }

  useEffect(() => {
    if (!alertsEnabled) return;
    const checkForNewIncidents = async () => {
      try {
        const response = await fetch("/api/feed?lang=" + language, { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json() as FeedResponse;
        let subscribedSectors: string[] = [];
        try { const saved = window.localStorage.getItem("cw-sector-alerts"); if (saved) subscribedSectors = JSON.parse(saved) as string[]; } catch { subscribedSectors = []; }
        const confirmed = data.items.filter(item => {
          if (item.category !== "Canadian incident" || (item.verification !== "confirmed-incident" && item.verification !== "corroborated-incident")) return false;
          if (!subscribedSectors.length) return true;
          const text = item.title + " " + item.summary;
          return subscribedSectors.some(sector => SECTOR_MATCHERS[sector]?.test(text));
        });
        const ids = confirmed.map(item => item.id);
        if (seenIncidentIds.current === null) seenIncidentIds.current = ids;
        else {
          const previous = new Set(seenIncidentIds.current);
          confirmed.filter(item => !previous.has(item.id)).forEach(item => {
            new Notification("CyberWatch Canada — new confirmed incident", { body: item.title, tag: item.id });
          });
          seenIncidentIds.current = [...new Set([...seenIncidentIds.current, ...ids])];
        }
        setFeed(data);
      } catch {
        // Periodic checks must not interrupt dashboard use.
      }
    };
    void checkForNewIncidents();
    const timer = window.setInterval(() => void checkForNewIncidents(), 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [alertsEnabled, language]);

  const visibleItems = useMemo(() => (feed?.items ?? []).filter((item) => {
    if (filter === "canada") return item.region === "Canada";
    if (filter === "incidents") return item.category === "Canadian incident";
    if (filter === "advisories") return item.category === "Canadian advisory";
    if (filter === "vulnerabilities") return item.category === "Known exploited vulnerability";
    return true;
  }), [feed, filter]);

  const onlineSources = Object.values(feed?.sourceHealth ?? {}).filter((value) => value === "online").length;
  const totalSources = Object.keys(feed?.sourceHealth ?? {}).length;
  const incidentCount = (feed?.items ?? []).filter((item) => item.category === "Canadian incident" && (item.verification === "confirmed-incident" || item.verification === "corroborated-incident")).length;
  const sectorCount = (sector:string) => (feed?.items ?? []).filter(item => item.category === "Canadian incident" && (item.verification === "confirmed-incident" || item.verification === "corroborated-incident") && SECTOR_MATCHERS[sector]?.test(item.title+" "+item.summary)).length;
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - index), 1));
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      const count = (feed?.items ?? []).filter(item => item.publishedAt && item.publishedAt.slice(0, 7) === key).length;
      return { label: new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", { month: "short", timeZone: "UTC" }).format(date), count };
    });
  }, [feed, language]);
  const trendMax = Math.max(1, ...monthlyTrend.map(point => point.count));
  const kevCount = (feed?.items ?? []).filter((item) => item.category === "Known exploited vulnerability").length;

  return (
    <main className="cw-app cw-command">
      <header className="cw-topbar">
        <a className="cw-brand" href="#dashboard"><span className="cw-brand-icon cw-maple-brand" aria-hidden="true"><svg viewBox="0 0 64 64" role="presentation"><path d="M32 3 37 17 49 10 46 25 61 27 49 38 54 49 38 46 35 61 29 61 26 46 10 49 15 38 3 27 18 25 15 10 27 17Z" fill="currentColor"/><path d="M29 45h6l2 12H27Z" fill="currentColor"/></svg></span><span><strong>CyberWatch <b>Canada</b></strong><small>PUBLIC INFORMATION · CANADA</small></span></a>
        <div className="cw-command-title"><span>CANADA&apos;S CYBER THREAT INTELLIGENCE</span><strong>National Command Centre</strong></div>
        <nav className="cw-nav"><a className="active" href="#dashboard">Dashboard</a><a href="#map">Threat map</a><a href="#feed">Intelligence feed</a><a href="#situation-room">Situation room</a><a href="#coverage">Reports</a><a href="#about">About</a><a href="#resources">Resources</a><a href="#contact">Contact</a></nav>
        <div className="cw-top-actions"><span className="cw-live"><i/>{loading ? t.loading : feed?.status === "live" ? t.live : t.unavailable}</span><button className="cw-lang" onClick={() => setLanguage(language === "en" ? "fr" : "en")}>{language === "en" ? "FR" : "EN"}</button></div>
      </header>

      <div className="cw-main cw-command-main">
        <section id="dashboard" className="cw-welcome cw-command-welcome">
          <div><div className="cw-kicker">{language==="fr"?"INFORMATION PUBLIQUE":"PUBLIC INFORMATION"}</div><h1>{language==="fr"?"Cybersécurité au Canada":"Cybersecurity in Canada"}<span>.</span></h1><p>{language==="fr"?"Information et éducation du public uniquement. CyberWatch ne reçoit pas de signalements et ne fournit pas de service d’intervention.":"For public awareness and education only. CyberWatch does not accept incident reports or provide incident response."}</p></div>
          <div className="cw-updated"><span>LAST SOURCE CHECK</span><strong>{feed ? formatDate(feed.lastCheckedAt, language) : "—"}</strong><small>{loading ? t.loading : feed?.status === "live" ? "Sources responding" : "Partial source availability"}</small></div>
        </section>



        <section className="cw-metrics cw-command-metrics">
          <article className="cw-metric"><span>VERIFIED INCIDENT REPORTS</span><strong>{feed?.incidentRecordsAvailable ? incidentCount : "—"}</strong><small>{feed?.incidentRecordsAvailable ? "Verified public records · past six months" : "Incident records unavailable"}</small><i className="metric-icon"><MapPin size={19}/></i></article>
          <article className="cw-metric"><span>ALL SOURCE RECORDS</span><strong>{feed?.count ?? "—"}</strong><small>Official advisories and disclosures</small><i className="metric-icon"><Database size={19}/></i></article>
          <article className="cw-metric"><span>KNOWN EXPLOITED VULNERABILITIES</span><strong>{feed ? kevCount : "—"}</strong><small>Global CISA catalogue · not Canadian attack counts</small><i className="metric-icon"><AlertTriangle size={19}/></i></article>
          <article className="cw-metric"><span>CONNECTED SOURCES</span><strong>{onlineSources}<em>/{totalSources}</em></strong><small>Current source availability</small><i className="metric-icon"><Radio size={19}/></i></article>
        </section>



        <section className="cw-command-grid">
          <aside className="cw-panel cw-national">
            <div className="cw-kicker">NATIONAL RESILIENCE SNAPSHOT</div><h2>Canada watch</h2>
            <div className="cw-threat-state"><span className="cw-state-pulse"/><div><strong>Public reporting</strong><small>Compiled from public sources</small></div></div>
            <div className="cw-national-stat"><span>Verified incidents</span><strong>{feed?.incidentRecordsAvailable ? incidentCount : "—"}</strong></div>
            <div className="cw-national-stat"><span>Source records</span><strong>{feed?.count ?? "—"}</strong></div>
            <div className="cw-national-stat"><span>Source availability</span><strong>{onlineSources}/{totalSources}</strong></div>
            <div className="cw-legend"><span><i className="legend-victim"/> Verified incidents</span><span><i className="legend-source"/> Sector monitoring</span><span><i className="legend-pending"/> Regional data gaps</span></div>
            <div className="cw-national-note"><ShieldCheck size={17}/><span>Risk ratings and infrastructure locations require verifiable regional evidence. No unsupported scores or asset pins.</span></div>
          </aside>

          <article id="map" className="cw-panel cw-map cw-command-map">
            <div className="cw-panel-head"><div><span className="cw-kicker">{language==="fr"?"CARTE DU CANADA":"CANADIAN INCIDENT MAP"}</span><h2>{language==="fr"?"Lieux des victimes":"Verified victim locations"}</h2><p>{language==="fr"?"Deux sources indépendantes et une preuve du lieu sont requises.":"Each pin requires two independent sources and location evidence."}</p></div></div>
            <ThreatMap language={language}/>
          </article>

          <aside id="feed" className="cw-panel cw-feed cw-command-feed">
            <div className="cw-feed-head"><div><span className="cw-kicker">PUBLIC SOURCES</span><h2>Latest reports</h2><small>Verified public-source updates</small></div><button className="cw-refresh" onClick={() => void loadFeed()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <RefreshCw size={16}/>}</button></div>
            <div className="cw-filters">{[["all",t.all],["incidents","Incidents"],["advisories","Advisories"],["vulnerabilities",t.vulnerabilities]].map(([value,label])=><button key={value} className={filter===value?"active":""} onClick={()=>setFilter(value)}>{label}</button>)}</div>
            {loading ? <div className="cw-empty"><LoaderCircle className="spin" size={23}/><p>{t.loadingFeed}</p></div> : visibleItems.length===0 ? <div className="cw-empty"><Siren size={25}/><strong>{t.empty}</strong><p>{t.emptyDesc}</p></div> :
              <div className="cw-feed-list">{visibleItems.slice(0,filter==="incidents"?visibleItems.length:8).map(item=><article className="cw-feed-item" key={item.id+item.source}><div className="cw-item-meta"><span>{item.verification==="confirmed-incident"?"OFFICIALLY CONFIRMED":item.verification==="corroborated-incident"?"INDEPENDENTLY CORROBORATED":item.category==="Canadian advisory"?t.advisory:t.kev}</span><time>{item.incidentDate ? "Incident: "+formatDate(item.incidentDate,language)+(item.reportedAt ? " · Reported: "+formatDate(item.reportedAt,language) : "") : item.reportedAt ? "Reported: "+formatDate(item.reportedAt,language) : formatDate(item.publishedAt,language)}</time></div><h3><a href={item.url} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={13}/></a></h3>{item.summary&&<p>{item.summary}</p>}<small>{item.source}</small></article>)}</div>}
            <section className="cw-source-health" aria-label="Source health">
              <div className="cw-source-health-head"><div><span className="cw-kicker">SYSTEM STATUS</span><h3>Source health</h3></div><span className="cw-source-health-count">{onlineSources}/{totalSources} online</span></div>
              <div className="cw-source-health-list">{Object.entries(feed?.sourceHealth ?? {}).map(([name,status])=><div className="cw-source-health-row" key={name} title={feed?.sourceDetails?.[name]?.error ?? ("Last checked: "+(feed?.sourceDetails?.[name]?.lastCheckedAt ?? "unknown"))}><span><i className={status==="online"?"is-online":"is-offline"}/>{name.replaceAll("-"," ")}</span><small className={status==="online"?"is-online-text":"is-offline-text"}>{status==="online"?"ONLINE":"UNAVAILABLE"} · {feed?.sourceDetails?.[name]?.recordsSeen ?? 0}</small></div>)}</div>
            </section>
          </aside>
        </section>
        <ReportIndex items={feed?.items ?? EMPTY_FEED_ITEMS} language={language} available={!!feed?.incidentRecordsAvailable}/>
        <PublicObservatoryHub language={language} />
        <IntelligenceHealth />

        <section id="situation-room" aria-label={language === "fr" ? "Contexte national et tendances" : "National context and trends"}>
          <NationalIntelligenceCentres items={feed?.items ?? EMPTY_FEED_ITEMS} language={language} />
        </section>

        <section id="coverage" className="cw-command-lower">
          <article className="cw-panel cw-trends"><span className="cw-kicker">REPORTING ACTIVITY</span><h2>Source reporting trends</h2><p>Records received by month. Advisory and vulnerability records are not incident counts.</p><div className="cw-trend-bars">{monthlyTrend.map((point,index)=><div className="cw-trend-column" key={point.label+index}><strong>{point.count}</strong><div className="cw-trend-track"><i style={{height:`${Math.max(4,point.count/trendMax*100)}%`}}/></div><small>{point.label}</small></div>)}</div></article>
          <article className="cw-panel cw-sectors"><span className="cw-kicker">NATIONAL WATCHLIST</span><h2>Canadian watchlist</h2><p>Live counts show verified incident reports matched to each sector; the region chips show monitoring scope, not confirmed victim locations.</p>{WATCHLIST_SECTORS.map((label,index)=>{const SectorIcon=[Landmark,HeartPulse,Building2,Activity,Radio,Globe2,Lightbulb,ShieldCheck][index];return <div className="cw-sector-row" key={label}><SectorIcon size={16}/><span>{label}</span><b>{feed?.incidentRecordsAvailable ? sectorCount(label)+" VERIFIED" : "—"}</b></div>})}<div className="cw-watchlist-label">PROVINCES & TERRITORIES</div><div className="cw-watchlist-regions">{WATCHLIST_REGIONS.map(region=><span key={region}>{region}</span>)}</div><button className="cw-alert-enable" onClick={()=>void enableAlerts()}>{alertsEnabled?"BROWSER ALERTS ENABLED":"ENABLE BROWSER ALERTS"}</button><small className="cw-alert-note">Alerts check for newly confirmed incidents every five minutes while this page is open.</small></article>
          <article className="cw-panel cw-insights"><span className="cw-kicker">CYBERWATCH INSIGHTS</span><h2>Signal over noise.</h2><div className="cw-insight-item"><CheckCircle2 size={16}/><span>Official advisories are action signals, not proof of a confirmed incident.</span></div><div className="cw-insight-item"><CheckCircle2 size={16}/><span>Victim pins require independent corroboration and an evidence-backed location.</span></div><div className="cw-insight-item"><CheckCircle2 size={16}/><span>Unverified claims and unsupported actor attributions remain unpublished.</span></div></article>
        </section>
        <PublicArchive language={language} />

        <section id="resources" className="cw-public-info">
          <span className="cw-kicker">{language === "fr" ? "APPRENDRE ET COMPRENDRE" : "LEARN & UNDERSTAND"}</span>
          <h2>{language === "fr" ? "La cybersécurité expliquée à tous." : "Cybersecurity, explained for everyone."}</h2>
          <p>{language === "fr" ? "CyberWatch Canada aide le public à comprendre les incidents, les avis, les vulnérabilités et les tendances numériques à partir de renseignements publics et de sources citées." : "CyberWatch Canada helps the public understand incidents, advisories, vulnerabilities and digital trends through public information and cited sources."}</p>
          <div className="cw-public-info-grid">
            <article><strong>{language === "fr" ? "Comprendre les avis" : "Understand advisories"}</strong><span>{language === "fr" ? "Un avis décrit un risque ou une mesure recommandée; il ne confirme pas automatiquement un incident." : "An advisory describes a risk or recommended action; it does not automatically confirm an incident."}</span></article>
            <article><strong>{language === "fr" ? "Lire les niveaux de preuve" : "Read evidence levels"}</strong><span>{language === "fr" ? "Les étiquettes distinguent les faits confirmés, les corroborations et les renseignements incomplets." : "Labels distinguish confirmed facts, corroborated reporting and incomplete information."}</span></article>
            <article><strong>{language === "fr" ? "Apprendre les gestes de base" : "Learn practical basics"}</strong><span>{language === "fr" ? "Utilisez l’authentification multifacteur, les mises à jour et des sauvegardes testées." : "Use multi-factor authentication, install updates and maintain tested backups."}</span></article>
          </div>
        </section>

        <section id="about" className="cw-public-info">
          <span className="cw-kicker">{language === "fr" ? "CONFIANCE ET TRANSPARENCE" : "TRUST & TRANSPARENCY"}</span>
          <h2>{language === "fr" ? "Le signal, pas le bruit." : "Signal over noise."}</h2>
          <p>{language === "fr" ? "La plateforme est strictement publique et éducative. Elle ne fournit pas de réponse aux incidents, de surveillance privée ni de capacités opérationnelles. Les informations sont limitées par ce qui est publiquement disponible et vérifiable." : "This platform is strictly public and educational. It does not provide incident response, private surveillance or operational capabilities. Its coverage is limited by what is publicly available and verifiable."}</p>
          <div className="cw-public-info-grid">
            <article><strong>{language === "fr" ? "Sources citées" : "Cited sources"}</strong><span>{language === "fr" ? "Les dossiers renvoient aux publications sources lorsqu’elles sont disponibles." : "Records link back to their source publications wherever available."}</span></article>
            <article><strong>{language === "fr" ? "Incertitude visible" : "Visible uncertainty"}</strong><span>{language === "fr" ? "Les rumeurs et les attributions non étayées ne sont pas présentées comme des faits." : "Rumours and unsupported attributions are not presented as facts."}</span></article>
            <article><strong>{language === "fr" ? "Limites honnêtes" : "Honest limitations"}</strong><span>{language === "fr" ? "L’absence de signal public ne prouve pas l’absence d’activité." : "The absence of public reporting does not prove the absence of activity."}</span></article>
          </div>
        </section>

        <footer className="cw-footer"><span><ShieldCheck size={18}/> CyberWatch Canada</span><small>Independent public-source awareness project · Canada</small><small>PUBLIC · EDUCATIONAL · TRANSPARENT</small></footer>
      </div>
    </main>
  );
}

