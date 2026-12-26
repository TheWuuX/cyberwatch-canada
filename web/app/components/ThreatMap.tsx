"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type MapItem = {
  id: string; title: string; summary: string; url: string; source: string;
  category: string; region: string; publishedAt: string | null; verification?: string; locationRole?: string | null; locationEvidenceUrl?: string | null;
  latitude?: number | null; longitude?: number | null; location?: string | null;
};

type GlobeControls = {
  autoRotate: boolean;
  autoRotateSpeed: number;
  enableDamping: boolean;
  dampingFactor: number;
  minDistance: number;
  maxDistance: number;
};

type GlobeApi = {
  globeImageUrl: (url: string) => GlobeApi;
  backgroundImageUrl: (url: string) => GlobeApi;
  backgroundColor: (color: string) => GlobeApi;
  showAtmosphere: (enabled: boolean) => GlobeApi;
  atmosphereColor: (color: string) => GlobeApi;
  atmosphereAltitude: (altitude: number) => GlobeApi;
  width: (width: number) => GlobeApi;
  height: (height: number) => GlobeApi;
  pointsData: (items: MapItem[]) => GlobeApi;
  pointLat: (accessor: (item: MapItem) => number) => GlobeApi;
  pointLng: (accessor: (item: MapItem) => number) => GlobeApi;
  pointColor: (accessor: (item: MapItem) => string) => GlobeApi;
  pointAltitude: (altitude: number) => GlobeApi;
  pointRadius: (radius: number) => GlobeApi;
  pointLabel: (accessor: (item: MapItem) => string) => GlobeApi;
  onPointClick: (handler: (item: MapItem) => void) => GlobeApi;
  pointOfView: (view: { lat: number; lng: number; altitude: number }, transitionDuration?: number) => GlobeApi;
  controls: () => GlobeControls | null;
  _destructor?: () => void;
};

declare global { interface Window { Globe?: (element: HTMLElement) => GlobeApi } }

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char
);

export default function ThreatMap({ items, language }: { items: MapItem[]; language: "en" | "fr" }) {
  const globeElement = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeApi | null>(null);
  const [globeReady, setGlobeReady] = useState(false);
  const [globeError, setGlobeError] = useState(false);
  const mappedItems = useMemo(() => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    return items.filter((item) => {
      const incidentDate = item.publishedAt ? new Date(item.publishedAt) : null;
      return (item.verification === "confirmed-incident" || item.verification === "corroborated-incident") &&
    (item.locationRole === "victim" || item.locationRole === "target" || item.locationRole === "victim_target") &&
    typeof item.locationEvidenceUrl === "string" && /^https?:\/\//i.test(item.locationEvidenceUrl) &&
    incidentDate !== null && Number.isFinite(incidentDate.getTime()) && incidentDate >= sixMonthsAgo &&
    typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude) &&
    item.latitude >= -90 && item.latitude <= 90 &&
    item.longitude >= -180 && item.longitude <= 180;
    });
  }, [items]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    let script: HTMLScriptElement | null = null;
    const resize = () => {
      try {
        if (globeElement.current && globeRef.current) {
          globeRef.current.width(globeElement.current.clientWidth).height(globeElement.current.clientHeight);
        }
      } catch {
        setGlobeError(true);
      }
    };

    const initialize = () => {
      if (cancelled || !globeElement.current || !window.Globe || globeRef.current) return;
      try {
        const element = globeElement.current;
        const globe = window.Globe(element)
          .globeImageUrl("https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-night.jpg")
          .backgroundImageUrl("https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png")
          .backgroundColor("#080d13")
          .showAtmosphere(true).atmosphereColor("#78e0c1").atmosphereAltitude(0.18)
          .width(element.clientWidth).height(element.clientHeight)
          .pointsData(mappedItems)
          .pointLat((item: MapItem) => item.latitude ?? 0)
          .pointLng((item: MapItem) => item.longitude ?? 0)
          .pointColor(() => "#78e0c1").pointAltitude(0.025).pointRadius(0.28)
          .pointLabel((item: MapItem) => `<div style="color:#edf3f8"><strong>${escapeHtml(item.title)}</strong><br/>${escapeHtml(item.location ?? item.region)}<br/><small>${item.locationRole === "target" ? "Target location" : "Victim location"} · ${escapeHtml(item.source)}</small></div>`)
          .pointOfView({ lat: 56, lng: -96, altitude: 1.75 }, 0)
          .onPointClick((item: MapItem) => {
            if (item.url && /^https?:\/\//i.test(item.url)) window.open(item.url, "_blank", "noopener,noreferrer");
          });
        const controls = typeof globe.controls === "function" ? globe.controls() : null;
        if (controls) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 0.35;
          controls.enableDamping = true;
          controls.dampingFactor = 0.08;
          controls.minDistance = 120;
          controls.maxDistance = 500;
        }
        globeRef.current = globe;
        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(resize);
          resizeObserver.observe(element);
        } else {
          window.addEventListener("resize", resize);
        }
        setGlobeReady(true);
      } catch {
        setGlobeError(true);
      }
    };

    if (window.Globe) initialize();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-globe="true"]');
      if (existing) {
        existing.addEventListener("load", initialize, { once: true });
        existing.addEventListener("error", () => setGlobeError(true), { once: true });
      } else {
        script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/npm/globe.gl";
        script.async = true;
        script.dataset.globe = "true";
        script.onload = initialize;
        script.onerror = () => setGlobeError(true);
        document.body.appendChild(script);
      }
    }
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      try { globeRef.current?._destructor?.(); } catch { /* Keep page navigation safe if WebGL cleanup fails. */ }
      globeRef.current = null;
      if (script) script.onload = null;
    };
  }, [mappedItems]);

  return (
    <div className="globe-frame">
      <div ref={globeElement} className="threat-globe" role="img" aria-label={language === "fr" ? "Globe interactif montrant uniquement les lieux des victimes vérifiés indépendamment, sans siège social ni origine de l’attaque" : "Interactive globe showing independently verified victim locations only; no headquarters or attacker-origin markers"} />
      {globeReady && mappedItems.length === 0 && (
        <div className="globe-empty">{language === "fr" ? "Aucun lieu de victime corroboré des six derniers mois à afficher." : "No corroborated victim locations from the past six months to plot yet."}</div>
      )}
      {globeError && <div className="globe-empty">{language === "fr" ? "Le globe interactif est temporairement indisponible." : "The interactive globe is temporarily unavailable."}</div>}
      <div className="globe-legend">
        <span><i className="map-dot" /> {mappedItems.length} {language === "fr" ? "lieux des victimes uniquement" : "victim locations"}</span>
        <span>{language === "fr" ? "Les marqueurs indiquent uniquement les lieux des victimes, jamais l’origine de l’attaque · Faites glisser pour tourner" : "Pins show verified victim locations only · Drag to rotate"}</span>
      </div>
    </div>
  );
}
