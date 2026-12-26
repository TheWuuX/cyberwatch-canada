"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, ArrowUpRight, Bell, CheckCircle2, Clock3, Globe2, LoaderCircle, RefreshCw, ShieldCheck, Siren, MapPin } from "lucide-react";
import ThreatMap from "./components/ThreatMap";

type FeedItem = {
  id: string; title: string; summary: string; url: string; publishedAt: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability" | "Canadian incident";
  verification: string; source: string; region: "Canada" | "International";
  location?: string | null; latitude?: number | null; longitude?: number | null;
};
type FeedResponse = { status: string; generatedAt: string; lastCheckedAt: string; count: number; items: FeedItem[]; sourceHealth: Record<string, string> };
const EMPTY_FEED_ITEMS: FeedItem[] = [];

const copy = {
  en: {
    navFeed: "Threat feed", navCoverage: "Coverage", navAbout: "About", status: "PUBLIC MONITOR",
    eyebrow: "CANADIAN CYBER THREAT INTELLIGENCE", title1: "See the threat.", title2: "Understand the risk.",
    intro: "A clear view of publicly reported cyber incidents, vulnerabilities, and security advisories affecting Canada.",
    explore: "Explore threat feed", verification: "How verification works",
    note: "Public-source monitoring · Evidence-led reporting · Canadian focus",
    tracking: "TRACKING STATUS", records: "VERIFIED SOURCE RECORDS", checked: "LAST SOURCE CHECK",
    live: "Live source checks", partial: "Partial source availability", loading: "Connecting to official sources…",
    coverage: "WHAT WE MONITOR", coverageTitle: "One national picture.", coverageDesc: "Coverage areas for the public threat feed.",
    categories: ["Ransomware", "Phishing & fraud", "Critical infrastructure", "Vulnerabilities", "AI-enabled threats", "Quebec watch"],
    mapEyebrow: "GEOGRAPHIC VIEW", mapTitle: "Threat activity globe", mapDesc: "Mapped records appear only when a source provides a usable location. Advisories without a verified incident location are not assigned invented coordinates.", mapEmpty: "No source-verified locations to plot yet.", mapCount: "mapped records", mapNote: "The current feeds mainly contain advisories and vulnerability notices, not confirmed incident locations.",
    latest: "LATEST REPORTS", feedTitle: "Threat intelligence feed", refresh: "Refresh", latestOnly: "Showing the 6 latest records",
    all: "All records", canada: "Canada", vulnerabilities: "Exploited vulnerabilities",
    empty: "No records returned by the connected sources.", emptyDesc: "This does not mean there are no threats. Check source health and try again.",
    loadingFeed: "Loading official source records…", official: "OFFICIAL SOURCE", advisory: "Canadian advisory",
    kev: "Known exploited vulnerability", incident: "Corroborated Canadian incident", canadaRegion: "Canada", international: "International",
    about: "TRUST BY DESIGN", aboutTitle: "Signal over noise.",
    aboutText: "Records are published automatically only when they appear in configured authoritative feeds. An official advisory or vulnerability catalogue entry is not automatically evidence of a confirmed cyber incident in Canada.",
    sourceLinked: "Source-linked reporting", timestamps: "Transparent timestamps", confidence: "Clear verification labels",
    footer: "Independent public-source awareness project · Canada", unavailable: "Unavailable",
    policy: "Unverified claims, rumours, and unsupported threat-actor allegations are not published as verified events."
  },
  fr: {
    navFeed: "Fil des menaces", navCoverage: "Couverture", navAbout: "À propos", status: "VEILLE PUBLIQUE",
    eyebrow: "RENSEIGNEMENT SUR LES CYBERMENACES AU CANADA", title1: "Voir la menace.", title2: "Comprendre le risque.",
    intro: "Un aperçu clair des incidents cyber publics, des vulnérabilités et des avis de sécurité qui touchent le Canada.",
    explore: "Consulter le fil", verification: "Politique de vérification",
    note: "Sources publiques · Rapports fondés sur des preuves · Priorité au Canada",
    tracking: "ÉTAT DE LA VEILLE", records: "DOSSIERS DE SOURCES VÉRIFIÉES", checked: "DERNIÈRE VÉRIFICATION",
    live: "Sources vérifiées en direct", partial: "Disponibilité partielle des sources", loading: "Connexion aux sources officielles…",
    coverage: "CE QUE NOUS SURVEILLONS", coverageTitle: "Une vue nationale.", coverageDesc: "Domaines couverts par le fil public de menaces.",
    categories: ["Rançongiciels", "Hameçonnage et fraude", "Infrastructures essentielles", "Vulnérabilités", "Menaces liées à l’IA", "Veille Québec"],
    mapEyebrow: "VUE GÉOGRAPHIQUE", mapTitle: "Globe des activités de menace", mapDesc: "Les dossiers sont affichés uniquement lorsqu’une source fournit un emplacement exploitable. Aucun avis sans lieu d’incident vérifié ne reçoit de coordonnées inventées.", mapEmpty: "Aucun emplacement vérifié par une source à afficher pour le moment.", mapCount: "dossiers cartographiés", mapNote: "Les flux actuels contiennent surtout des avis et des vulnérabilités, et non des lieux d’incidents confirmés.",
    latest: "DERNIERS RAPPORTS", feedTitle: "Fil de renseignement sur les menaces", refresh: "Actualiser", latestOnly: "Affichage des 6 dossiers les plus récents",
    all: "Tous les dossiers", canada: "Canada", vulnerabilities: "Vulnérabilités exploitées",
    empty: "Aucun dossier retourné par les sources connectées.", emptyDesc: "Cela ne signifie pas qu’il n’y a aucune menace. Vérifiez l’état des sources et réessayez.",
    loadingFeed: "Chargement des dossiers officiels…", official: "SOURCE OFFICIELLE", advisory: "Avis canadien",
    kev: "Vulnérabilité exploitée connue", incident: "Incident canadien corroboré", canadaRegion: "Canada", international: "International",
    about: "LA CONFIANCE AVANT TOUT", aboutTitle: "Le signal, pas le bruit.",
    aboutText: "Les dossiers sont publiés automatiquement uniquement lorsqu’ils figurent dans les flux de sources faisant autorité. Un avis officiel ou une entrée de catalogue de vulnérabilités ne prouve pas automatiquement qu’un incident cyber confirmé s’est produit au Canada.",
    sourceLinked: "Sources citées", timestamps: "Horodatages transparents", confidence: "Niveaux de vérification clairs",
    footer: "Projet indépendant de sensibilisation fondé sur des sources publiques · Canada", unavailable: "Indisponible",
    policy: "Les rumeurs, affirmations non vérifiées et accusations non étayées contre des acteurs de menace ne sont pas publiées comme événements vérifiés."
  }
};

function formatDate(value: string | null, language: "en" | "fr") {
  if (!value) return "—";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(language === "fr" ? "fr-CA" : "en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(date) + " UTC";
  } catch {
    return "—";
  }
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
    } catch {
      setFeed(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadFeed(); }, [language]);

  const visibleItems = useMemo(() => (feed?.items ?? []).filter((item) => {
    if (filter === "canada") return item.region === "Canada";
    if (filter === "vulnerabilities") return item.category === "Known exploited vulnerability";
    return true;
  }), [feed, filter]);

  const onlineSources = Object.values(feed?.sourceHealth ?? {}).filter((value) => value === "online").length;
  const totalSources = Object.keys(feed?.sourceHealth ?? {}).length;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><ShieldCheck size={22} /></span><span>CYBERWATCH <b>CANADA</b></span></a>
        <nav><a href="#feed">{t.navFeed}</a><a href="#map">{language === "fr" ? "Carte" : "Map"}</a><a href="#coverage">{t.navCoverage}</a><a href="#about">{t.navAbout}</a></nav>
        <div className="top-actions">
          <button className="language" onClick={() => setLanguage(language === "en" ? "fr" : "en")} aria-label="Switch language">{language === "en" ? "FR" : "EN"}</button>
          <span className="status"><i /> {t.status}</span>
        </div>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> {t.eyebrow}</div>
        <h1>{t.title1}<br /><em>{t.title2}</em></h1>
        <p className="intro">{t.intro}</p>
        <div className="hero-actions"><a className="primary" href="#feed">{t.explore} <ArrowUpRight size={17} /></a><a className="secondary" href="#about">{t.verification}</a></div>
        <div className="hero-note"><Activity size={15} /> {t.note}</div>
      </section>

      <section className="metrics" aria-label="Threat feed status">
        <div><span className="metric-label">{t.tracking}</span><strong>{loading ? t.loading : feed?.status === "live" ? t.live : feed?.status === "partial" ? t.partial : t.unavailable}</strong><small>{loading ? "…" : totalSources ? `${onlineSources}/${totalSources} sources online` : t.unavailable}</small></div>
        <div><span className="metric-label">{t.records}</span><strong>{feed?.count ?? "—"}</strong><small>{t.official}</small></div>
        <div><span className="metric-label">{t.checked}</span><strong>{feed ? formatDate(feed.lastCheckedAt, language) : "—"}</strong><small>{feed ? "UTC" : t.unavailable}</small></div>
      </section>

      <section id="map" className="map-section">
        <div className="section-heading"><div><div className="eyebrow"><MapPin size={13} /> {t.mapEyebrow}</div><h2>{t.mapTitle}</h2></div><p>{t.mapDesc}</p></div>
        <ThreatMap items={feed?.items ?? EMPTY_FEED_ITEMS} language={language} />
        <p className="map-note">{t.mapNote}</p>
      </section>

      <section id="coverage" className="section">
        <div className="section-heading"><div><div className="eyebrow">{t.coverage}</div><h2>{t.coverageTitle}</h2></div><p>{t.coverageDesc}</p></div>
        <div className="category-grid">{t.categories.map((label) => <article className="category" key={label}><span>{label}</span><ArrowUpRight size={16} /></article>)}</div>
      </section>

      <section id="feed" className="feed-section">
        <div className="section-heading"><div><div className="eyebrow">{t.latest}</div><h2>{t.feedTitle}</h2></div><button className="refresh" onClick={() => void loadFeed()} disabled={loading}>{loading ? <LoaderCircle className="spin" size={15} /> : <RefreshCw size={15} />} {t.refresh}</button></div>
        <div className="feed-compact-note">{t.latestOnly}</div>
        <div className="feed-filters">
          {[["all", t.all], ["canada", t.canada], ["vulnerabilities", t.vulnerabilities]].map(([value, label]) => <button key={value} className={filter === value ? "filter active" : "filter"} onClick={() => setFilter(value)}>{label}</button>)}
        </div>
        {loading ? <div className="empty-feed"><LoaderCircle className="spin" size={24} /><p>{t.loadingFeed}</p></div> :
          visibleItems.length === 0 ? <div className="empty-feed"><div className="empty-icon"><Siren size={24} /></div><h3>{t.empty}</h3><p>{t.emptyDesc}</p></div> :
          <div className="feed-list">{visibleItems.slice(0, 6).map((item) => <article className="feed-card" key={item.id + item.source}>
            <div className="feed-card-top"><span className="record-type">{item.category === "Canadian advisory" ? t.advisory : item.category === "Canadian incident" ? t.incident : t.kev}</span><span className="verified"><CheckCircle2 size={13} /> {t.official}</span></div>
            <h3><a href={item.url} target="_blank" rel="noreferrer">{item.title} <ArrowUpRight size={14} /></a></h3>
            {item.summary && <p>{item.summary}</p>}
            <div className="feed-meta"><span><Globe2 size={13} /> {item.region === "Canada" ? t.canadaRegion : t.international}</span><span><ShieldCheck size={13} /> {item.source}</span><span><Clock3 size={13} /> {formatDate(item.publishedAt, language)}</span></div>
          </article>)}</div>}
      </section>

      <section id="about" className="about">
        <div><div className="eyebrow">{t.about}</div><h2>{t.aboutTitle}</h2></div>
        <p>{t.aboutText}<br /><br />{t.policy}</p>
        <div className="principles"><span><ShieldCheck size={16} /> {t.sourceLinked}</span><span><Bell size={16} /> {t.timestamps}</span><span><AlertTriangle size={16} /> {t.confidence}</span></div>
      </section>
      <footer><a className="brand" href="#"><span className="brand-mark"><ShieldCheck size={18} /></span><span>CYBERWATCH <b>CANADA</b></span></a><span>{t.footer}</span></footer>
    </main>
  );
}
