"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, Bell, Building2, CheckCircle2, Download, Eye, Factory, FileText, GitBranch, HeartPulse, Landmark, RadioTower, Shield, Truck, Zap } from "lucide-react";

type Item = {
  id: string; title: string; summary: string; url: string; publishedAt: string | null;
  incidentDate?: string | null; reportedAt?: string | null;
  category: "Canadian advisory" | "Known exploited vulnerability" | "Canadian incident";
  verification: string; source: string; region: "Canada" | "International";
  location?: string | null; locationRole?: string | null;
};
const VERIFIED = new Set(["confirmed-incident", "corroborated-incident"]);
const SECTORS = [
  { name: "Government", match: /government|ministry|department|municipality|town of|city of|police/i, Icon: Landmark },
  { name: "Healthcare", match: /hospital|healthcare|health services|medical|blood services|clinic/i, Icon: HeartPulse },
  { name: "Finance", match: /bank|financial|insurance|credit union|payment/i, Icon: Building2 },
  { name: "Energy & utilities", match: /energy|energ[iy]r|natural gas|hydro|utility|electricity/i, Icon: Zap },
  { name: "Telecommunications", match: /telecom|bell canada|rogers|telus|communications/i, Icon: RadioTower },
  { name: "Transportation", match: /airport|transit|railway|transportation|port authority/i, Icon: Truck },
  { name: "Industrial systems", match: /manufactur|industrial|operational technology|scada/i, Icon: Factory },
  { name: "Education & research", match: /school|university|college|education|powerschool|school board/i, Icon: Shield },
];
const WATCH_AREAS = ["Cloud & hosting", "Software supply chain", "Telecom dependencies", "Managed service providers"];

export default function NationalIntelligenceCentres({ items, language }: { items: Item[]; language: "en" | "fr" }) {
  const fr = language === "fr";
  const [selectedSectors, setSelectedSectors] = useState<string[]>(["Government", "Healthcare", "Energy & utilities", "Telecommunications"]);
  const verified = useMemo(() => items.filter(item => item.category === "Canadian incident" && VERIFIED.has(item.verification)), [items]);
  const advisories = items.filter(item => item.category === "Canadian advisory");
  const vulnerabilities = items.filter(item => item.category === "Known exploited vulnerability");
  const counts = SECTORS.map(sector => ({ ...sector, count: verified.filter(item => sector.match.test(item.title + " " + item.summary)).length }));
  const [reportState, setReportState] = useState("");
  useEffect(() => { try { const saved = window.localStorage.getItem("cw-sector-alerts"); if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) setSelectedSectors(parsed.filter(value => SECTORS.some(sector => sector.name === value))); } } catch { /* Keep safe defaults if local preferences are unavailable. */ } }, []);
  function toggleSector(name: string) {
    setSelectedSectors(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name]);
  }
  function saveAlertPreferences() {
    try { window.localStorage.setItem("cw-sector-alerts", JSON.stringify(selectedSectors)); setReportState(fr ? "Préférences d’alerte enregistrées sur cet appareil." : "Alert preferences saved on this device."); }
    catch { setReportState(fr ? "Impossible d’enregistrer les préférences." : "Could not save preferences."); }
  }
  function downloadReport() {
    const rows = [["title", "category", "verification", "source", "published_at", "url"], ...items.map(item => [item.title, item.category, item.verification, item.source, item.publishedAt ?? "", item.url])];
    const csv = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "cyberwatch-canada-intelligence.csv"; anchor.click(); URL.revokeObjectURL(url);
    setReportState(fr ? "Rapport CSV exporté." : "CSV report exported.");
  }
  const labels = fr ? {
    eyebrow: "CENTRE NATIONAL DE SITUATION", title: "Centres de renseignement", intro: "Des capacités opérationnelles avec des limites de preuve visibles. Les indicateurs manquants ne sont pas inventés.",
    readiness: "Indice national de préparation", baseline: "Établissement de la référence", readinessDesc: "Les comptes ci-dessous sont des incidents vérifiés, pas des notes de préparation. Un indice fiable exige des données de contrôle et une méthode publiée.",
    warnings: "Veille précoce et signaux", warningDesc: "Indicateurs observés dans les sources connectées. Ce ne sont pas des prévisions probabilistes ni des incidents confirmés.",
    advisory: "Avis canadiens", kev: "Vulnérabilités exploitées (catalogue mondial)", incidents: "Incidents vérifiés",
    infra: "Observatoire des infrastructures essentielles", infraDesc: "Portée de surveillance. L’inventaire d’actifs et les dépendances géographiques ne sont pas encore connectés.",
    supply: "Veille de la chaîne d’approvisionnement", supplyDesc: "Catégories de dépendance à surveiller; aucune exposition d’organisation n’est présumée.",
    actors: "Centre des acteurs de menace", actorsDesc: "Aucune attribution canadienne vérifiée n’est fournie par le flux actuel. Les affirmations de groupes ne sont pas traitées comme des preuves.",
    alerts: "Alertes nationales", alertsDesc: "Choisissez les secteurs à surveiller. Les préférences sont enregistrées localement sur cet appareil.",
    reports: "Rapports et transparence", reportsDesc: "Exportez les enregistrements actuellement chargés avec leurs liens sources et niveaux de vérification.",
    scope: "Portée de veille", notConnected: "Source de données non connectée", monitored: "SURVEILLÉ", save: "Enregistrer les préférences", export: "Exporter le rapport CSV", transparent: "Aucun score, acteur, actif ou exposition n’est inventé."
  } : {
    eyebrow: "NATIONAL CYBER SITUATION ROOM", title: "Intelligence centres", intro: "Operational capabilities with visible evidence boundaries. Missing indicators are never fabricated.",
    readiness: "National readiness index", baseline: "Baseline being established", readinessDesc: "The counts below are verified incidents, not readiness scores. A defensible index requires control data and a published methodology.",
    warnings: "Early warning & signals", warningDesc: "Indicators observed in connected sources. These are not probabilistic forecasts or confirmed incidents.",
    advisory: "Canadian advisories", kev: "Known exploited vulnerabilities (global catalogue)", incidents: "Verified incidents",
    infra: "Critical infrastructure observatory", infraDesc: "Monitoring scope only. Asset inventory and geographic dependencies are not yet connected.",
    supply: "Supply chain risk monitor", supplyDesc: "Dependency categories to monitor; no organization exposure is assumed.",
    actors: "Threat actor intelligence centre", actorsDesc: "The current feed supplies no verified Canadian actor attributions. Group claims are not treated as proof.",
    alerts: "National alert subscriptions", alertsDesc: "Choose sectors to monitor. Preferences are stored locally on this device.",
    reports: "Reports & transparency", reportsDesc: "Export the records currently loaded with their source links and verification levels.",
    scope: "Monitoring scope", notConnected: "Data source not connected", monitored: "MONITORED", save: "Save alert preferences", export: "Export CSV report", transparent: "No score, actor, asset or exposure is invented."
  };
  return <section className="cw-intelligence-centres" id="situation-room">
    <div className="cw-centres-heading"><div><span className="cw-kicker">{labels.eyebrow}</span><h2>{labels.title}</h2><p>{labels.intro}</p></div><span className="cw-centres-live"><i/> {fr ? "DONNÉES DES SOURCES" : "SOURCE-DERIVED DATA"}</span></div>
    <div className="cw-centres-grid">
      <article className="cw-centre-card cw-readiness-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">01 · RESILIENCE</span><h3>{labels.readiness}</h3></div><Activity size={18}/></div>
        <div className="cw-readiness-status"><strong>{labels.baseline}</strong><span>{fr ? "AUCUNE NOTE PUBLIÉE" : "NO SCORE PUBLISHED"}</span></div>
        <p>{labels.readinessDesc}</p>
        <div className="cw-readiness-list">{counts.map(({name,count,Icon})=><div key={name}><Icon size={15}/><span>{name}</span><b>{count} {fr ? "VÉRIFIÉS" : "VERIFIED"}</b></div>)}</div>
      </article>
      <article className="cw-centre-card cw-warning-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">02 · EARLY WARNING</span><h3>{labels.warnings}</h3></div><AlertTriangle size={18}/></div>
        <p>{labels.warningDesc}</p>
        <div className="cw-warning-metrics"><div><strong>{advisories.length}</strong><span>{labels.advisory}</span></div><div><strong>{vulnerabilities.length}</strong><span>{labels.kev}</span></div><div><strong>{verified.length}</strong><span>{labels.incidents}</span></div></div>
        <div className="cw-evidence-note"><Eye size={15}/><span>{fr ? "Les avis et CVE déclenchent une veille, pas une affirmation qu’une organisation canadienne est compromise." : "Advisories and CVEs trigger monitoring, not a claim that a Canadian organization is compromised."}</span></div>
      </article>
      <article className="cw-centre-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">03 · DIGITAL INFRASTRUCTURE</span><h3>{labels.infra}</h3></div><Building2 size={18}/></div>
        <p>{labels.infraDesc}</p>
        <div className="cw-observatory-list">{SECTORS.map(({name,Icon})=><div key={name}><Icon size={15}/><span>{name}</span><b>{labels.monitored}</b></div>)}</div>
        <div className="cw-connection-note"><span className="cw-connection-dot"/>{labels.notConnected}</div>
      </article>
      <article className="cw-centre-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">04 · THIRD-PARTY RISK</span><h3>{labels.supply}</h3></div><GitBranch size={18}/></div>
        <p>{labels.supplyDesc}</p>
        <div className="cw-dependency-list">{WATCH_AREAS.map(area=><div key={area}><span>{area}</span><b>{labels.scope}</b></div>)}</div>
        <div className="cw-connection-note"><span className="cw-connection-dot"/>{labels.notConnected}</div>
      </article>
      <article className="cw-centre-card cw-actor-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">05 · ATTRIBUTION & CAMPAIGNS</span><h3>{labels.actors}</h3></div><GitBranch size={18}/></div>
        <p>{labels.actorsDesc}</p>
        <div className="cw-actor-graph" aria-label={fr ? "Graphe d’acteurs en attente de données vérifiées" : "Threat actor graph awaiting verified data"}>
          <span className="cw-actor-node node-main">{fr ? "INCIDENTS" : "INCIDENTS"}</span><i/><span className="cw-actor-node">{fr ? "CAMPAGNES" : "CAMPAIGNS"}</span><i/><span className="cw-actor-node">{fr ? "ACTEURS" : "ACTORS"}</span>
        </div>
        <div className="cw-connection-note"><span className="cw-connection-dot"/>{labels.notConnected}</div>
      </article>
      <article className="cw-centre-card cw-alert-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">06 · NOTIFICATIONS</span><h3>{labels.alerts}</h3></div><Bell size={18}/></div>
        <p>{labels.alertsDesc}</p>
        <div className="cw-alert-sector-list">{SECTORS.map(({name})=><label key={name}><input type="checkbox" checked={selectedSectors.includes(name)} onChange={()=>toggleSector(name)}/><span>{name}</span></label>)}</div>
        <button className="cw-centre-action" onClick={saveAlertPreferences}>{labels.save}</button>
      </article>
      <article className="cw-centre-card cw-report-card">
        <div className="cw-centre-title"><div><span className="cw-kicker">07 · PUBLIC ACCOUNTABILITY</span><h3>{labels.reports}</h3></div><FileText size={18}/></div>
        <p>{labels.reportsDesc}</p>
        <div className="cw-report-count"><strong>{items.length.toLocaleString()}</strong><span>{fr ? "Dossiers dans le flux actuel" : "Records in current feed"}</span></div>
        <button className="cw-centre-action" onClick={downloadReport}><Download size={15}/>{labels.export}</button>
        <div className="cw-evidence-note"><CheckCircle2 size={15}/><span>{labels.transparent}</span></div>
      </article>
    </div>
    {reportState && <p className="cw-centres-feedback" role="status">{reportState}</p>}
  </section>;
}
