"use client";

import { useMemo, useRef, useState } from "react";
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
  const [rotation, setRotation] = useState(0);\n  const dragStart = useRef<number | null>(null);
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
          <div className="cw-globe-stage-head"><div><span>{labels.overview}</span><small>{labels.sub}</small></div><button onClick={() => setRotation(0)} aria-label={labels.reset}><RotateCcw size={14}/>{labels.reset}</button></div>
          <div className="cw-globe-visual" onPointerDown={event => { dragStart.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={event => { if (dragStart.current !== null) { const delta = event.clientX - dragStart.current; setRotation(value => value + delta * 0.45); dragStart.current = event.clientX; } }} onPointerUp={() => { dragStart.current = null; }} onPointerCancel={() => { dragStart.current = null; }}>
            <div className="cw-globe-halo"/>
            <svg className="cw-globe-svg" style={{ transform: `rotate(${rotation}deg)` }} viewBox="0 0 460 440" role="img" aria-label={fr ? "Globe centré sur le Canada avec les lieux de victimes et de cibles vérifiés" : "Canada-centred globe showing verified victim and target locations"}>
              <defs>
                <radialGradient id="cw-ocean" cx="38%" cy="32%" r="72%"><stop offset="0%" stopColor="#1d6076"/><stop offset="55%" stopColor="#0b3047"/><stop offset="100%" stopColor="#04101f"/></radialGradient>
                <radialGradient id="cw-globe-shade" cx="34%" cy="30%" r="75%"><stop offset="55%" stopColor="#061321" stopOpacity="0"/><stop offset="100%" stopColor="#020711" stopOpacity=".9"/></radialGradient>
                <clipPath id="cw-sphere-clip"><circle cx={CX} cy={CY} r={R}/></clipPath>
                <filter id="cw-glow"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
              </defs>
              <circle cx={CX} cy={CY} r={R+5} fill="none" stroke="#3d758d" strokeWidth="1.2" opacity=".65"/>
              <g clipPath="url(#cw-sphere-clip)">
                <circle cx={CX} cy={CY} r={R} fill="url(#cw-ocean)"/>
                <g className="cw-globe-graticule" fill="none" stroke="#69b5c8" strokeWidth=".8" opacity=".28">
                  <ellipse cx={CX} cy={CY} rx="178" ry="48"/><ellipse cx={CX} cy={CY} rx="183" ry="94"/><ellipse cx={CX} cy={CY} rx="184" ry="139"/>
                  <ellipse cx={CX} cy={CY} rx="62" ry="183"/><ellipse cx={CX} cy={CY} rx="122" ry="183"/>
                  <path d="M46 218H414M59 155H401M59 281H401M102 91H358M102 345H358"/>
                </g>
                <g className="cw-globe-land" fill="#327b78" stroke="#6db5a9" strokeWidth="1.2" opacity=".86">
                  <path d="M78 105 99 78 133 65 157 76 173 93 204 96 218 116 208 132 189 140 181 158 164 169 151 190 132 187 120 169 101 161 94 141 76 132Z"/>
                  <path d="M169 184 188 188 201 209 198 232 213 249 208 274 195 297 187 326 170 348 158 329 162 303 148 279 150 251 139 230 145 207Z"/>
                  <path d="M218 104 242 91 263 98 277 113 268 128 246 130 231 119Z"/>
                  <path d="M287 115 313 101 343 107 358 123 379 130 390 151 373 166 349 161 333 177 309 166 291 147Z"/>
                  <path d="M302 174 324 174 343 194 338 221 324 247 312 276 292 294 280 272 284 245 272 221 282 196Z"/>
                  <path d="M354 306 371 300 390 313 385 331 365 339 351 326Z"/>
                  <path d="M108 50 127 38 149 42 155 57 139 68 118 63Z"/>
                </g>
                <g className="cw-globe-canada" fill="#a4c9a0" stroke="#c9e8c0" strokeWidth="1.2">
                  <path d="M75 103 96 78 130 65 156 76 174 91 197 94 213 111 204 126 185 133 175 148 158 153 144 169 125 162 111 148 93 142 84 126Z"/>
                  <path d="M190 89 207 81 222 91 215 107 202 112Z"/>
                  <path d="M139 172 153 166 164 178 154 190 142 186Z"/>
                  <path d="M166 197 177 192 183 205 175 216 164 210Z"/>
                </g>
                <g fill="none" stroke="#8cc8d3" strokeWidth="1" opacity=".25"><path d="M52 216Q230 168 408 216"/><path d="M52 216Q230 264 408 216"/></g>
                {mapped.map(({x,y,item}) => <g key={item.id} className="cw-globe-pin" filter="url(#cw-glow)"><circle cx={x} cy={y} r="8" fill="#f05c67" opacity=".24"/><circle cx={x} cy={y} r="4.2" fill="#ff7881" stroke="#fff1ef" strokeWidth="1.4"><title>{item.title} — {item.location ?? (fr ? "Lieu de la victime/cible" : "Victim/target location")}</title></circle></g>)}
                <circle cx={CX} cy={CY} r={R} fill="url(#cw-globe-shade)"/>
              </g>
              <circle cx={CX} cy={CY} r={R} fill="none" stroke="#6fa8bb" strokeWidth="1.5" opacity=".65"/>
            </svg>
            <div className="cw-globe-orbit cw-orbit-one"/><div className="cw-globe-orbit cw-orbit-two"/>
            <div className="cw-globe-stats"><span><i/> {labels.rotation} · {labels.drag}</span><strong>{mapped.length} {fr ? "lieux admissibles" : "eligible locations"}</strong></div>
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
