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
    <main className="command-shell">
      <header className="command-topbar">
        <a className="command-brand" href="#"><span className="command-brand-mark"><ShieldCheck size={24} /></span><span><strong>CyberWatch <b>Canada</b></strong><small>MONITOR · VERIFY · PROTECT</small></span></a>
        <nav className="command-nav"><a className="selected" href="#dashboard"><Activity size={15} /> {t.navDashboard}</a><a href="#feed"><ShieldCheck size={15} /> {t.navIncidents}</a><a href="#coverage"><Database size={15} /> {t.navCoverage}</a><a href="#about"><LockKeyhole size={15} /> {t.navAbout}</a></nav>
        <div className="command-motto"><Globe2 size={20} /><span>{t.motto}</span></div><div className="command-actions"><button className="language" onClick={() => setLanguage(language === "en" ? "fr" : "en")} aria-label="Switch language">{language === "en" ? "FR" : "EN"}</button><span className="command-live"><i /> {t.status}</span></div>
      </header>

      <section id="dashboard" className="command-heading">
        <div><div className="eyebrow"><span />{t.eyebrow}</div><h1>{t.title}</h1><p>{t.intro}</p></div>
        <div className="command-updated"><Radio size={17} /><span>{loading ? t.loading : feed?.status === "live" ? t.live : feed?.status === "partial" ? t.partial : t.unavailable}<small>{feed ? formatDate(feed.lastCheckedAt, language) : "—"}</small></span></div>
      </section>

      <section className="command-stats">
        <article><span>{t.tracking}</span><strong className="stat-status">{loading ? "…" : feed?.status === "live" ? t.live : feed?.status === "partial" ? t.partial : t.unavailable}</strong><small>{totalSources ? `${onlineSources}/${totalSources} sources online` : "—"}</small></article>
        <article><span>{t.records}</span><strong>{feed?.count ?? "—"}</strong><small>{t.official}</small></article>
        <article><span>{t.incidents}</span><strong>{incidentCount}</strong><small>{t.sixMonths}</small></article>
        <article><span>{t.checked}</span><strong className="stat-date">{feed ? formatDate(feed.lastCheckedAt, language) : "—"}</strong><small>UTC</small></article>
      </section>

      <section className="intel-hero">
        <section className="command-map-panel intel-globe-panel">
          <div className="command-map-heading"><div><div className="eyebrow"><MapPin size={13} /> {t.mapEyebrow}</div><h2>{t.mapTitle}</h2></div><span className="map-period">{t.sixMonths}</span></div>
          <p className="command-map-desc">{t.mapDesc}</p>
          <ThreatMap items={feed?.items ?? EMPTY_FEED_ITEMS} language={language} />
          <p className="command-map-note">{t.mapNote}</p>
        </section>
        <aside id="feed" className="command-panel command-feed-panel intel-feed-panel">
          <div className="panel-title feed-panel-title"><div><div className="eyebrow">{t.latest}</div><h2>{t.feedTitle}</h2></div><button className="refresh" onClick={() => void loadFeed()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={14} /> : <RefreshCw size={14} />}</button></div>
          <div className="feed-compact-note">{t.latestOnly}</div>
          <div className="feed-filters">{[["all", t.all], ["canada", t.canada], ["vulnerabilities", t.vulnerabilities]].map(([value, label]) => <button key={value} className={filter === value ? "filter active" : "filter"} onClick={() => setFilter(value)}>{label}</button>)}</div>
          {loading ? <div className="command-feed-empty"><LoaderCircle className="spin" size={22} /><p>{t.loadingFeed}</p></div> :
            visibleItems.length === 0 ? <div className="command-feed-empty"><Siren size={22} /><h3>{t.empty}</h3><p>{t.emptyDesc}</p></div> :
            <div className="command-feed-list">{visibleItems.slice(0, 6).map((item) => <article className="command-feed-item" key={item.id + item.source}>
              <div className="command-feed-meta"><span className={item.category === "Canadian incident" ? "incident-tag" : "source-tag"}>{item.category === "Canadian advisory" ? t.advisory : item.category === "Canadian incident" ? t.incident : t.kev}</span><CheckCircle2 size={13} /></div>
              <h3><a href={item.url} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={12} /></a></h3>
              {item.summary && <p>{item.summary}</p>}
              <div className="command-feed-source"><span>{item.source}</span><time><Clock3 size={11} />{formatDate(item.publishedAt, language)}</time></div>
            </article>)}</div>}
        </aside>
      </section>

      <section id="coverage" className="intel-overview-grid">
        <article className="command-panel activity-panel"><div className="panel-title"><Activity size={18} /><h2>{t.activityTitle}</h2></div><strong className="activity-number">{incidentCount}</strong><p>{incidentCount ? t.activityNote : t.activityQuiet}</p><div className="activity-meter"><i style={{ width: `${Math.min(100, incidentCount * 12)}%` }} /></div></article>
        <article className="command-panel overview-panel"><div className="panel-title"><ShieldCheck size={18} /><h2>{t.coverageTitle}</h2></div>
          <div className="coverage-stat"><span>{t.categories[0]}</span><strong>{advisoryCount}</strong></div>
          <div className="coverage-stat"><span>{t.categories[1]}</span><strong>{kevCount}</strong></div>
          <div className="coverage-stat"><span>{t.categories[2]}</span><strong>{incidentCount}</strong></div>
          <p className="panel-footnote">{t.coverageDesc}</p>
        </article>
        <article className="command-panel source-panel"><div className="panel-title"><Database size={18} /><h2>{t.sourceStatus}</h2></div>
          {Object.entries(feed?.sourceHealth ?? {}).map(([name, status]) => <div className="source-row" key={name}><span>{name === "canadianCyberCentre" ? "Canadian Cyber Centre" : name === "cisaKev" ? "CISA KEV" : name}</span><small className={status === "online" ? "source-online" : "source-offline"}>{status === "online" ? t.online : t.offline}</small></div>)}
          {!totalSources && <p className="panel-footnote">{loading ? t.loading : t.unavailable}</p>}
        </article>
        <article className="command-panel priority-panel"><div className="panel-title"><Landmark size={18} /><h2>{t.priorityTitle}</h2></div><div className="priority-row"><Landmark size={14}/><span>{t.sectorGovernment}</span></div><div className="priority-row"><HeartPulse size={14}/><span>{t.sectorHealth}</span></div><div className="priority-row"><Building2 size={14}/><span>{t.sectorFinance}</span></div><div className="priority-row"><ShieldCheck size={14}/><span>{t.sectorInfrastructure}</span></div><p className="panel-footnote">{t.priorityNote}</p></article>
      </section>

      <section className="command-insight-grid">
        <article className="command-panel trend-panel"><div className="panel-title"><TrendingUp size={18}/><h2>{t.trendTitle}</h2></div><p className="panel-footnote">{t.trendNote}</p><div className="trend-bars">{monthlyTrend.map((point,index)=><div className="trend-column" key={`${point.label}-${index}`}><span className="trend-value">{point.count || ""}</span><div className="trend-track"><i style={{height:`${Math.max(3,(point.count/trendMax)*100)}%`}}/></div><small>{point.label}</small></div>)}</div></article>
        <article className="command-panel insight-panel"><div className="panel-title"><Lightbulb size={18}/><h2>{t.insightTitle}</h2></div><ul><li>{t.insightOne}</li><li>{t.insightTwo}</li><li>{t.insightThree}</li></ul><div className="system-status"><i className={onlineSources === 0 ? "status-dot status-offline" : onlineSources === totalSources ? "status-dot" : "status-dot status-warn"}/><span>{t.systemTitle}: {loading ? t.loading : onlineSources === 0 ? t.systemDown : onlineSources === totalSources ? t.systemReady : t.systemPartial}</span></div></article>
      </section>

      <section id="about" className="command-trust">
        <div className="trust-intro"><div className="eyebrow">{t.about}</div><h2>{t.aboutTitle}</h2><p>{t.aboutText}</p></div>
        <div className="trust-item"><ShieldCheck size={25} /><strong>{t.sourceLinked}</strong><small>{t.official}</small></div>
        <div className="trust-item"><Clock3 size={25} /><strong>{t.timestamps}</strong><small>UTC</small></div>
        <div className="trust-item"><LockKeyhole size={25} /><strong>{t.privacy}</strong><small>{t.privacyText}</small></div>
      </section>
      <p className="command-policy"><AlertTriangle size={14} /> {t.policy}</p>
      <footer className="command-footer"><a className="command-brand" href="#"><span className="command-brand-mark"><ShieldCheck size={20} /></span><span><strong>CyberWatch <b>Canada</b></strong><small>MONITOR · VERIFY · PROTECT</small></span></a><span>{t.footer}</span></footer>
    </main>
  );
}
