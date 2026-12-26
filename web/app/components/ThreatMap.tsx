"use client";

import { useMemo, useState } from "react";
import CesiumGlobe from "./CesiumGlobe";
import { Activity, Building2, CheckCircle2, CircleAlert, Factory, HeartPulse, Landmark, RadioTower, Shield, Truck, Zap, RotateCcw, Globe2 } from "lucide-react";

type MapItem = {
  id: string; title: string; summary: string; url: string; source: string;
  category: string; region: string; publishedAt: string | null; verification?: string;
  locationRole?: string | null; locationEvidenceUrl?: string | null;
  latitude?: number | null; longitude?: number | null; location?: string | null;
};
type Layer = "risk" | "infrastructure" | "incidents";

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

const VERIFIED = new Set(["confirmed-incident", "corroborated-incident"]);
const CENTER_LAT = 48;
const CENTER_LON = -92;
const CX = 230;
const CY = 218;
const R = 184;

function project(lat: number, lon: number) {
  const phi = lat * Math.PI / 180;
  const lambda = (lon - CENTER_LON) * Math.PI / 180;
  const phi0 = CENTER_LAT * Math.PI / 180;
  const visible = Math.sin(phi0) * Math.sin(phi) + Math.cos(phi0) * Math.cos(phi) * Math.cos(lambda);
  if (visible <= 0) return null;
  return {
    x: CX + R * Math.cos(phi) * Math.sin(lambda),
    y: CY - R * (Math.cos(phi0) * Math.sin(phi) - Math.sin(phi0) * Math.cos(phi) * Math.cos(lambda)),
  };
}

export default function ThreatMap({ items, language }: { items: MapItem[]; language: "en" | "fr" }) {
  const [layer, setLayer] = useState<Layer>("risk");
  const fr = language === "fr";
  const verified = useMemo(() => items.filter(item => item.category === "Canadian incident" && VERIFIED.has(item.verification ?? "")), [items]);
  const kev = useMemo(() => items.filter(item => item.category === "Known exploited vulnerability"), [items]);
  const mapped = useMemo(() => verified.flatMap(item => {
    const validRole = ["victim", "target", "victim_target", "affected_organization"].includes(item.locationRole ?? "");
    const validEvidence = typeof item.locationEvidenceUrl === "string" && /^https?:\/\//i.test(item.locationEvidenceUrl);
    const validCoordinates = typeof item.latitude === "number" && Number.isFinite(item.latitude) && typeof item.longitude === "number" && Number.isFinite(item.longitude);
    if (!validRole || !validEvidence || !validCoordinates) return [];
    const point = project(item.latitude!, item.longitude!);
    return point ? [{ ...point, item }] : [];
  }), [verified]);
  const labels = fr
    ? { risk: "Signaux de risque", infrastructure: "Infrastructures essentielles", incidents: "Incidents vérifiés", overview: "Globe de veille mondial", sub: "Centré sur le Canada · hémisphère visible", reset: "Recentrer", drag: "Glissez pour faire tourner le globe", pins: "Lieux des victimes/cibles", noPins: "Aucun lieu de victime ou de cible vérifié n’est admissible sur cet hémisphère.", sectors: "Secteurs surveillés", noAssets: "Inventaire public d’actifs non connecté", noAssetsText: "Ces secteurs définissent la portée de la veille. Aucun actif n’est placé sans source publique vérifiable.", incidentsTitle: "Incidents canadiens vérifiés", incidentText: "Les repères indiquent uniquement le lieu documenté de l’organisation victime ou ciblée, jamais l’origine présumée de l’attaque.", noScore: "Aucun score régional n’est calculé sans données comparables et méthode publiée.", evidence: "Preuve géographique", globalKev: "Catalogue CISA mondial · non attribué au Canada", rotation: "Globe interactif" }
    : { risk: "Risk signals", infrastructure: "Critical infrastructure", incidents: "Verified incidents", overview: "Global intelligence globe", sub: "Canada-centred · visible hemisphere", reset: "Re-centre", drag: "Drag to rotate the globe", pins: "Victim/target locations", noPins: "No verified victim or target locations qualify on this hemisphere.", sectors: "Sectors monitored", noAssets: "Public asset inventory not connected", noAssetsText: "These sectors define monitoring scope. No assets are plotted without verifiable public sources.", incidentsTitle: "Verified Canadian incidents", incidentText: "Markers show only the documented location of the victim or targeted organization, never the suspected origin of an attack.", noScore: "No regional risk score is calculated without comparable data and a published methodology.", evidence: "Geographic evidence", globalKev: "Global CISA catalogue · not attributed to Canada", rotation: "Interactive globe" };

  const signals = [
    { label: fr ? "Incidents canadiens vérifiés" : "Verified Canadian incidents", value: String(verified.length), note: fr ? "Confirmés ou corroborés" : "Confirmed or independently corroborated" },
    { label: fr ? "Vulnérabilités exploitées" : "Known exploited vulnerabilities", value: kev.length.toLocaleString(), note: labels.globalKev },
    { label: fr ? "Secteurs surveillés" : "Critical sectors monitored", value: "8", note: fr ? "Portée de surveillance, pas inventaire d’actifs" : "Monitoring scope, not an asset inventory" },
  ];

  return (
    <div className="cw-canada-map cw-globe-map">
      <div className="cw-map-toolbar" role="tablist" aria-label={fr ? "Couches du globe" : "Globe layers"}>
        {([[ "risk", Activity, labels.risk ], [ "infrastructure", Building2, labels.infrastructure ], [ "incidents", CheckCircle2, labels.incidents ]] as const).map(([key, Icon, title]) => (
          <button key={key} role="tab" aria-selected={layer === key} className={layer === key ? "active" : ""} onClick={() => setLayer(key)}><Icon size={15}/>{title}</button>
        ))}
      </div>
      <div className="cw-globe-layout">
        <section className="cw-globe-stage" aria-label={labels.overview}>
          <div className="cw-globe-stage-head"><div><span>{labels.overview}</span><small>{labels.sub}</small></div><button onClick={() => window.dispatchEvent(new Event("cw-globe-reset"))} aria-label={labels.reset}><RotateCcw size={14}/>{labels.reset}</button></div>
          <div className="cw-globe-visual cw-cesium-stage">
            <CesiumGlobe markers={mapped.map(({item}) => ({id:item.id,title:item.title,location:item.location,latitude:item.latitude!,longitude:item.longitude!}))} language={language}/>
          </div>
          <div className="cw-globe-key"><span><i className="cw-key-victim"/> {labels.pins}</span><span><i className="cw-key-sector"/> {labels.sectors}</span></div>
          <p className="cw-map-disclaimer">{labels.incidentText}</p>
        </section>
        <section className="cw-map-detail" aria-live="polite">
          <div className="cw-map-detail-head"><div><span className="cw-kicker">{layer === "incidents" ? labels.incidentsTitle : labels.overview}</span><h3>{layer === "infrastructure" ? labels.sectors : layer === "incidents" ? labels.incidentsTitle : (fr ? "Canada — aperçu national" : "Canada — national overview")}</h3></div><span className="cw-data-status"><i/> {fr ? "Données publiques" : "Public data"}</span></div>
          {layer === "risk" && <><div className="cw-risk-indicators">{signals.map(signal => <article key={signal.label}><span>{signal.label}</span><strong>{signal.value}</strong><small>{signal.note}</small></article>)}</div><div className="cw-map-method"><CircleAlert size={17}/><span>{labels.noScore}</span></div></>}
          {layer === "infrastructure" && <><h4 className="cw-map-detail-subtitle">{labels.noAssets}</h4><p className="cw-map-detail-intro">{labels.noAssetsText}</p><div className="cw-infrastructure-grid">{SECTORS.map(({name,Icon,detail}) => <article key={name}><Icon size={17}/><div><strong>{name}</strong><small>{detail}</small></div><span>MONITORED</span></article>)}</div><div className="cw-map-method"><Shield size={17}/><span>{labels.evidence}: public source, asset identity, geographic location and last-verified date.</span></div></>}
          {layer === "incidents" && <><p className="cw-map-detail-intro">{labels.incidentText}</p><div className="cw-risk-indicators"><article><span>{labels.incidentsTitle}</span><strong>{verified.length}</strong><small>{fr ? "Dans le fil vérifié actuel" : "In the current verified feed"}</small></article><article><span>{labels.pins}</span><strong>{mapped.length}</strong><small>{fr ? "Victime/cible + coordonnées + URL de preuve" : "Victim/target + coordinates + evidence URL"}</small></article></div>{mapped.length === 0 ? <p className="cw-map-detail-intro">{labels.noPins}</p> : <div className="cw-map-incident-list">{mapped.slice(0,8).map(({item})=><a key={item.id} href={item.url} target="_blank" rel="noreferrer"><span>{item.title}</span><small>{item.location ?? item.source}</small></a>)}</div>}</>}
        </section>
      </div>
    </div>
  );
}
