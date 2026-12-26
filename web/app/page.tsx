"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, LoaderCircle, RefreshCw, ShieldCheck, Siren, MapPin, Database, Radio, LockKeyhole, TrendingUp, Landmark, HeartPulse, Building2, Lightbulb, Globe2 } from "lucide-react";
import ThreatMap from "./components/ThreatMap";

type FeedItem = {
  id: string; title: string; summary: string; url: string; publishedAt: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability" | "Canadian incident";
  verification: string; source: string; region: "Canada" | "International";
  location?: string | null; locationRole?: string | null; latitude?: number | null; longitude?: number | null;
};
type FeedResponse = { status: string; generatedAt: string; lastCheckedAt: string; count: number; items: FeedItem[]; sourceHealth: Record<string, string> };
const EMPTY_FEED_ITEMS: FeedItem[] = [];

const copy = {
  en: {
    navDashboard: "Dashboard", navIncidents: "Incidents", navCoverage: "Coverage", navAbout: "About", motto: "A safer, more resilient Canada", activityTitle: "Verified incident activity", activityNote: "Based on published, corroborated incidents only", activityQuiet: "No qualifying incidents in the selected window", priorityTitle: "Priority sectors", priorityNote: "Monitoring scope, not incident counts", sectorGovernment: "Government", sectorHealth: "Healthcare", sectorFinance: "Finance", sectorInfrastructure: "Critical infrastructure", trendTitle: "Source reporting trends", trendNote: "Records received by publication month; advisories and vulnerabilities are not incident counts", insightTitle: "CyberWatch insights", insightOne: "Treat advisories as action signals, not proof of an incident.", insightTwo: "Use multi-factor authentication and monitor unusual account activity.", insightThree: "Keep internet-facing systems patched and maintain tested backups.", systemTitle: "Source connectivity", systemReady: "Source checks responding", systemPartial: "Partial source availability", systemDown: "Source status unavailable",
    status: "PUBLIC MONITOR", eyebrow: "CANADIAN CYBER THREAT INTELLIGENCE",
    title: "Monitor. Verify. Protect.", intro: "A national view of publicly reported cyber threats, official advisories, and vulnerabilities affecting Canada.",
    tracking: "MONITORING STATUS", records: "SOURCE RECORDS", incidents: "CORROBORATED INCIDENTS", checked: "LAST SOURCE CHECK",
    live: "Live source checks", partial: "Partial source availability", unavailable: "Unavailable", loading: "Connecting to sources…",
    mapEyebrow: "GEOGRAPHIC INTELLIGENCE", mapTitle: "Canadian threat activity",
    mapDesc: "Only independently corroborated incidents with source-supported victim locations appear as pins. A headquarters-city marker is labelled as such and does not claim the attack occurred there. Advisories and vulnerabilities are not plotted as incidents.",
    mapNote: "Historical view: the six-month incident window. Empty map means no qualifying verified locations are currently available—not that Canada has no cyber threats.",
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
    mapDesc: "Seuls les incidents corroborés indépendamment avec un lieu de victime appuyé par une source apparaissent. Un repère de ville du siège social est identifié comme tel et ne signifie pas que l’attaque s’y est produite. Les avis et vulnérabilités ne sont pas affichés comme incidents.",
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
  try {
    return new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(date) + " UTC";
  } catch { return "—"; }
}

export default function Home() {
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [feed, setFeed] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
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

  const visibleItems = useMemo(() => (feed?.items ?? []).filter((item) => {
    if (filter === "canada") return item.region === "Canada";
    if (filter === "vulnerabilities") return item.category === "Known exploited vulnerability";
    return true;
  }), [feed, filter]);

  const onlineSources = Object.values(feed?.sourceHealth ?? {}).filter((value) => value === "online").length;
  const totalSources = Object.keys(feed?.sourceHealth ?? {}).length;
  const incidentCount = (feed?.items ?? []).filter((item) => item.category === "Canadian incident" && item.verification === "corroborated-incident").length;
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
  const advisoryCount = (feed?.items ?? []).filter((item) => item.category === "Canadian advisory").length;
  const kevCount = (feed?.items ?? []).filter((item) => item.category === "Known exploited vulnerability").length;

  return (
    <main className="cw-app">
      <header className="cw-topbar">
        <a className="cw-brand" href="#dashboard"><span className="cw-brand-icon"><ShieldCheck size={25}/></span><span><strong>CyberWatch <b>Canada</b></strong><small>MONITOR · VERIFY · PROTECT</small></span></a>
        <nav className="cw-nav"><a className="active" href="#dashboard">Overview</a><a href="#map">Victim map</a><a href="#feed">Intelligence feed</a><a href="#coverage">Coverage</a></nav>
        <div className="cw-top-actions"><span className="cw-live"><i/>{loading ? t.loading : feed?.status === "live" ? t.live : t.unavailable}</span><button className="cw-lang" onClick={() => setLanguage(language === "en" ? "fr" : "en")}>{language === "en" ? "FR" : "EN"}</button></div>
      </header>

      <div className="cw-layout">
        <aside className="cw-sidebar">
          <span className="cw-side-label">COMMAND</span>
          <a className="selected" href="#dashboard"><Activity size={16}/> Dashboard</a>
          <a href="#map"><MapPin size={16}/> Victim locations</a>
          <a href="#feed"><Radio size={16}/> Source reports</a>
          <a href="#coverage"><Database size={16}/> Source health</a>
          <div className="cw-side-rule"/>
          <span className="cw-side-label">MONITORING</span>
          <div className="cw-side-status"><i/> Public sources</div>
          <div className="cw-side-foot">Canada<br/>UTC timestamps<br/>Public-source intelligence</div>
        </aside>

        <div className="cw-main">
          <section id="dashboard" className="cw-welcome">
            <div><div className="cw-kicker">CANADIAN CYBER THREAT INTELLIGENCE</div><h1>National threat overview<span>.</span></h1><p>Monitor public reporting. Verify incidents. Track affected Canadian organizations.</p></div>
            <div className="cw-updated"><span>LAST SOURCE CHECK</span><strong>{feed ? formatDate(feed.lastCheckedAt, language) : "—"}</strong><small>{loading ? t.loading : feed?.status === "live" ? "Sources responding" : "Source status unavailable"}</small></div>
          </section>

          <section className="cw-metrics">
            <article className="cw-metric"><span>VERIFIED VICTIM LOCATIONS</span><strong>{incidentCount}</strong><small>Past six months · evidence-backed only</small><i className="metric-icon"><MapPin size={19}/></i></article>
            <article className="cw-metric"><span>SOURCE RECORDS</span><strong>{feed?.count ?? "—"}</strong><small>Advisories and vulnerability reports</small><i className="metric-icon"><Database size={19}/></i></article>
            <article className="cw-metric"><span>KNOWN EXPLOITED VULNERABILITIES</span><strong>{kevCount}</strong><small>CISA KEV catalogue records</small><i className="metric-icon"><AlertTriangle size={19}/></i></article>
            <article className="cw-metric"><span>CONNECTED SOURCES</span><strong>{onlineSources}<em>/{totalSources}</em></strong><small>{totalSources ? "Live source connectivity" : "Status unavailable"}</small><i className="metric-icon"><Radio size={19}/></i></article>
          </section>

          <section className="cw-workspace">
            <article id="map" className="cw-panel cw-map">
              <div className="cw-panel-head"><div><span className="cw-kicker">GEOGRAPHIC INTELLIGENCE</span><h2>Canadian victim locations</h2><p>Only independently corroborated incidents with evidence-supported victim locations are plotted. Attack origins and target-only locations are excluded.</p></div><span className="cw-period">LAST 6 MONTHS</span></div>
              <ThreatMap items={feed?.items ?? EMPTY_FEED_ITEMS} language={language}/>
              <div className="cw-map-foot"><span><i/> Victim locations only</span><span>Drag to rotate · Select a pin for its source</span></div>
            </article>

            <aside id="feed" className="cw-panel cw-feed">
              <div className="cw-feed-head"><div><span className="cw-kicker">LATEST SOURCE REPORTS</span><h2>Intelligence feed</h2><small>Newest reports first</small></div><button className="cw-refresh" onClick={() => void loadFeed()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={16}/> : <RefreshCw size={16}/>}</button></div>
              <div className="cw-filters">{[["all",t.all],["canada",t.canada],["vulnerabilities",t.vulnerabilities]].map(([value,label])=><button key={value} className={filter===value?"active":""} onClick={()=>setFilter(value)}>{label}</button>)}</div>
              {loading ? <div className="cw-empty"><LoaderCircle className="spin" size={23}/><p>{t.loadingFeed}</p></div> : visibleItems.length===0 ? <div className="cw-empty"><Siren size={25}/><strong>{t.empty}</strong><p>{t.emptyDesc}</p></div> :
                <div className="cw-feed-list">{visibleItems.slice(0,7).map(item=><article className="cw-feed-item" key={item.id+item.source}><div className="cw-item-meta"><span>{item.category==="Canadian advisory"?t.advisory:item.category==="Canadian incident"?t.incident:t.kev}</span><time>{formatDate(item.publishedAt,language)}</time></div><h3><a href={item.url} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={13}/></a></h3>{item.summary&&<p>{item.summary}</p>}<small>{item.source}</small></article>)}</div>}
            </aside>
          </section>

          <section id="coverage" className="cw-lower">
            <article className="cw-panel cw-coverage"><span className="cw-kicker">NATIONAL MONITORING</span><h2>Coverage snapshot</h2><div><span>Canadian advisories</span><strong>{advisoryCount}</strong></div><div><span>Known exploited vulnerabilities</span><strong>{kevCount}</strong></div><div><span>Corroborated incidents</span><strong>{incidentCount}</strong></div><small>Counts reflect records returned by connected sources, not estimates.</small></article>
            <article className="cw-panel cw-sources"><span className="cw-kicker">CONNECTIVITY</span><h2>Source health</h2>{Object.entries(feed?.sourceHealth??{}).map(([name,status])=><div key={name}><span>{name==="canadianCyberCentre"?"Canadian Cyber Centre":name==="cisaKev"?"CISA KEV":name}</span><strong className={status==="online"?"ok":"bad"}>{status==="online"?"ONLINE":"UNAVAILABLE"}</strong></div>)}{!totalSources&&<p>{loading?t.loading:t.unavailable}</p>}</article>
            <article className="cw-panel cw-principles"><span className="cw-kicker">PUBLISHING STANDARD</span><h2>Signal over noise.</h2><p>Official advisories are not proof of a cyber incident. Victim pins require independent incident corroboration and a source-supported location.</p><ul><li>Unverified claims remain unpublished.</li><li>Threat-actor attribution requires evidence.</li><li>Victim locations only — never attack origins.</li></ul></article>
          </section>

          <footer className="cw-footer"><span><ShieldCheck size={18}/> CyberWatch Canada</span><small>Independent public-source awareness project · Canada</small><small>MONITOR · VERIFY · PROTECT</small></footer>
        </div>
      </div>
    </main>
  );
}
