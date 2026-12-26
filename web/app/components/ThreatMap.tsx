"use client";

import { useMemo, useState } from "react";
import { Activity, Building2, CheckCircle2, CircleAlert, Factory, HeartPulse, Landmark, RadioTower, Shield, Truck, Zap } from "lucide-react";

type MapItem = {
  id: string; title: string; summary: string; url: string; source: string;
  category: string; region: string; publishedAt: string | null; verification?: string;
  locationRole?: string | null; locationEvidenceUrl?: string | null;
  latitude?: number | null; longitude?: number | null; location?: string | null;
};

type Layer = "risk" | "infrastructure" | "incidents";

const PROVINCES = [
  { code: "YT", name: "Yukon", col: 1, row: 1 },
  { code: "NT", name: "Northwest Territories", col: 2, row: 1 },
  { code: "NU", name: "Nunavut", col: 4, row: 1 },
  { code: "BC", name: "British Columbia", col: 1, row: 2 },
  { code: "AB", name: "Alberta", col: 2, row: 2 },
  { code: "SK", name: "Saskatchewan", col: 3, row: 2 },
  { code: "MB", name: "Manitoba", col: 4, row: 2 },
  { code: "ON", name: "Ontario", col: 5, row: 2 },
  { code: "QC", name: "Quebec", col: 6, row: 2 },
  { code: "NL", name: "Newfoundland & Labrador", col: 8, row: 2 },
  { code: "NB", name: "New Brunswick", col: 7, row: 3 },
  { code: "PE", name: "Prince Edward Island", col: 8, row: 3 },
  { code: "NS", name: "Nova Scotia", col: 7, row: 4 },
];

const SECTORS = [
  { name: "Energy & utilities", Icon: Zap, detail: "Power generation, electricity transmission, natural gas and water utilities." },
  { name: "Healthcare", Icon: HeartPulse, detail: "Hospitals, health networks, laboratories and health information services." },
  { name: "Telecommunications", Icon: RadioTower, detail: "Telecom carriers, internet connectivity and communications infrastructure." },
  { name: "Government", Icon: Landmark, detail: "Federal, provincial, territorial, municipal and public services." },
  { name: "Transportation", Icon: Truck, detail: "Airports, ports, rail, transit and logistics networks." },
  { name: "Finance", Icon: Building2, detail: "Banks, insurers, payment networks and financial market services." },
  { name: "Industrial systems", Icon: Factory, detail: "Manufacturing, industrial control and operational technology." },
  { name: "Education & research", Icon: Shield, detail: "Schools, universities, research networks and digital learning services." },
];

export default function ThreatMap({ items, language }: { items: MapItem[]; language: "en" | "fr" }) {
  const [layer, setLayer] = useState<Layer>("risk");
  const [province, setProvince] = useState("CA");
  const verified = useMemo(() => items.filter(item => item.category === "Canadian incident" &&
    (item.verification === "confirmed-incident" || item.verification === "corroborated-incident")), [items]);
  const kev = useMemo(() => items.filter(item => item.category === "Known exploited vulnerability"), [items]);
  const provinceName = province === "CA" ? (language === "fr" ? "Canada" : "Canada") : PROVINCES.find(p => p.code === province)?.name ?? province;
  const riskSignals = [
    { label: language === "fr" ? "Incidents canadiens vérifiés" : "Verified Canadian incidents", value: String(verified.length), note: language === "fr" ? "Confirmés ou corroborés" : "Confirmed or independently corroborated" },
    { label: language === "fr" ? "Vulnérabilités exploitées" : "Known exploited vulnerabilities", value: kev.length.toLocaleString(), note: language === "fr" ? "Catalogue CISA mondial · non attribué au Canada" : "Global CISA catalogue · not attributed to Canada" },
    { label: language === "fr" ? "Secteurs surveillés" : "Critical sectors monitored", value: "8", note: language === "fr" ? "Portée de surveillance, pas inventaire d’actifs" : "Monitoring scope, not an asset inventory" },
  ];
  const locationCount = verified.filter(item => (item.locationRole === "victim" || item.locationRole === "target" || item.locationRole === "victim_target") &&
    typeof item.locationEvidenceUrl === "string" && /^https?:\/\//i.test(item.locationEvidenceUrl) &&
    typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude)).length;

  const labels = language === "fr"
    ? { risk: "Signaux de risque", infrastructure: "Infrastructures essentielles", incidents: "Incidents vérifiés", national: "Aperçu national", select: "Sélectionnez une province ou un territoire", notRated: "Évaluation régionale indisponible", notRatedText: "Les sources actuelles ne fournissent pas encore de données géographiques suffisantes pour attribuer un niveau de risque à cette région.", noAssets: "Inventaire public non connecté", noAssetsText: "Les secteurs ci-dessous représentent la portée de surveillance. Aucun emplacement d’actif n’est tracé sans source publique vérifiable.", incidentsTitle: "Incidents canadiens vérifiés", incidentsText: "Incidents confirmés ou corroborés dans les sources publiques. Les lieux ne sont affichés que si une preuve de localisation de la victime ou de la cible est disponible.", mapNote: "Carte schématique de couverture provinciale · les sélections ne représentent pas des scores de risque.", nationalScope: "Couverture nationale", evidence: "Exigences de preuve", riskMethod: "Aucun score de risque n’est calculé sans données régionales comparables et méthode publiée." }
    : { risk: "Risk signals", infrastructure: "Critical infrastructure", incidents: "Verified incidents", national: "National overview", select: "Select a province or territory", notRated: "Regional assessment unavailable", notRatedText: "Current sources do not yet provide enough geographic evidence to assign a risk level to this region.", noAssets: "Public asset inventory not connected", noAssetsText: "The sectors below define monitoring scope. No asset locations are plotted without verifiable public sources.", incidentsTitle: "Verified Canadian incidents", incidentsText: "Incidents confirmed or corroborated in public sources. Locations appear only when victim or target location evidence is available.", mapNote: "Schematic provincial coverage map · selections do not represent risk scores.", nationalScope: "National coverage", evidence: "Evidence standards", riskMethod: "No risk score is calculated without comparable regional data and a published methodology."};

  return (
    <div className="cw-canada-map">
      <div className="cw-map-toolbar" role="tablist" aria-label="Map layers">
        {([
          ["risk", Activity, labels.risk],
          ["infrastructure", Building2, labels.infrastructure],
          ["incidents", CheckCircle2, labels.incidents],
        ] as const).map(([key, Icon, title]) => (
          <button key={key} role="tab" aria-selected={layer === key} className={layer === key ? "active" : ""} onClick={() => setLayer(key)}>
            <Icon size={15}/>{title}
          </button>
        ))}
      </div>
      <div className="cw-canada-map-layout">
        <section className="cw-province-map" aria-label={labels.select}>
          <div className="cw-province-map-head"><span>{labels.national}</span><small>{labels.select}</small></div>
          <div className="cw-province-grid">
            {PROVINCES.map(item => (
              <button key={item.code} style={{ gridColumn: item.col, gridRow: item.row }} className={province === item.code ? "selected" : ""} onClick={() => setProvince(item.code)} aria-pressed={province === item.code} title={item.name}>
                <strong>{item.code}</strong><small>{item.name}</small>
              </button>
            ))}
          </div>
          <div className="cw-map-province-foot"><span><i/> {provinceName}</span><button onClick={() => setProvince("CA")}>{language === "fr" ? "Vue nationale" : "National view"}</button></div>
          <p className="cw-map-disclaimer">{labels.mapNote}</p>
        </section>
        <section className="cw-map-detail" aria-live="polite">
          <div className="cw-map-detail-head"><div><span className="cw-kicker">{province === "CA" ? labels.nationalScope : labels.select}</span><h3>{provinceName}</h3></div><span className="cw-data-status"><i/> {language === "fr" ? "Données publiques" : "Public data"}</span></div>
          {layer === "risk" && <>
            <p className="cw-map-detail-intro">{labels.notRatedText}</p>
            <div className="cw-risk-indicators">{riskSignals.map(signal => <article key={signal.label}><span>{signal.label}</span><strong>{signal.value}</strong><small>{signal.note}</small></article>)}</div>
            <div className="cw-map-method"><CircleAlert size={17}/><span>{labels.riskMethod}</span></div>
          </>}
          {layer === "infrastructure" && <>
            <h4 className="cw-map-detail-subtitle">{labels.noAssets}</h4><p className="cw-map-detail-intro">{labels.noAssetsText}</p>
            <div className="cw-infrastructure-grid">{SECTORS.map(({name,Icon,detail}) => <article key={name}><Icon size={17}/><div><strong>{name}</strong><small>{detail}</small></div><span>MONITORED</span></article>)}</div>
            <div className="cw-map-method"><Shield size={17}/><span>{labels.evidence}: public source, asset identity, geographic location and last-verified date.</span></div>
          </>}
          {layer === "incidents" && <>
            <p className="cw-map-detail-intro">{labels.incidentsText}</p>
            <div className="cw-risk-indicators"><article><span>{labels.incidentsTitle}</span><strong>{verified.length}</strong><small>{language === "fr" ? "Dans le fil vérifié actuel" : "In the current verified feed"}</small></article><article><span>{language === "fr" ? "Lieux géographiques admissibles" : "Eligible mapped locations"}</span><strong>{locationCount}</strong><small>{language === "fr" ? "Victime/cible + coordonnées + URL de preuve" : "Victim/target + coordinates + evidence URL"}</small></article></div>
            {verified.length > 0 && <div className="cw-map-incident-list">{verified.slice(0,5).map(item => <a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span>{item.title}</span><small>{item.source}</small></a>)}</div>}
          </>}
        </section>
      </div>
    </div>
  );
}
