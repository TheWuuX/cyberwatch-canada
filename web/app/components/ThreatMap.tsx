"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type MapItem = {
  id: string; title: string; summary: string; url: string; source: string;
  category: string; region: string; publishedAt: string | null;
  latitude?: number | null; longitude?: number | null; location?: string | null;
};

declare global { interface Window { Globe?: (element: HTMLElement) => any } }

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char
);

export default function ThreatMap({ items, language }: { items: MapItem[]; language: "en" | "fr" }) {
  const globeElement = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [globeReady, setGlobeReady] = useState(false);
  const mappedItems = useMemo(() => items.filter((item) =>
    typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude) &&
    item.latitude >= -90 && item.latitude <= 90 &&
    item.longitude >= -180 && item.longitude <= 180
  ), [items]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | undefined;
    const initialize = () => {
      if (cancelled || !globeElement.current || !window.Globe || globeRef.current) return;
      const element = globeElement.current;
      const globe = window.Globe(element)
        .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-night.jpg")
        .backgroundImageUrl("https://unpkg.com/three-globe/example/img/night-sky.png")
        .backgroundColor("#080d13")
        .showAtmosphere(true).atmosphereColor("#78e0c1").atmosphereAltitude(0.18)
        .width(element.clientWidth).height(element.clientHeight)
        .pointsData(mappedItems)
        .pointLat((item: MapItem) => item.latitude ?? 0)
        .pointLng((item: MapItem) => item.longitude ?? 0)
        .pointColor(() => "#78e0c1").pointAltitude(0.025).pointRadius(0.28)
        .pointLabel((item: MapItem) => `<div style="color:#edf3f8"><strong>${escapeHtml(item.title)}</strong><br/>${escapeHtml(item.location ?? item.region)}<br/><small>${escapeHtml(item.source)}</small></div>`)
        .onPointClick((item: MapItem) => {
          if (item.url && /^https?:\/\//i.test(item.url)) window.open(item.url, "_blank", "noopener,noreferrer");
        });
      globe.controls().autoRotate = true;
      globe.controls().autoRotateSpeed = 0.35;
      globe.controls().enableDamping = true;
      globe.controls().dampingFactor = 0.08;
      globe.controls().minDistance = 120;
      globe.controls().maxDistance = 500;
      globeRef.current = globe;
      resizeObserver = new ResizeObserver(() => {
        if (globeElement.current && globeRef.current) {
          globeRef.current.width(globeElement.current.clientWidth).height(globeElement.current.clientHeight);
        }
      });
      resizeObserver.observe(element);
      setGlobeReady(true);
    };

    if (window.Globe) initialize();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-globe="true"]');
      if (existing) existing.addEventListener("load", initialize, { once: true });
      else {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/globe.gl";
        script.async = true;
        script.dataset.globe = "true";
        script.onload = initialize;
        document.body.appendChild(script);
      }
    }
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (globeRef.current) { globeRef.current._destructor?.(); globeRef.current = null; }
    };
  }, [mappedItems]);

  return (
    <div className="globe-frame">
      <div ref={globeElement} className="threat-globe" role="img" aria-label={language === "fr" ? "Globe interactif des cybermenaces avec les emplacements vérifiés" : "Interactive cyber threat globe with verified locations"} />
      {globeReady && mappedItems.length === 0 && (
        <div className="globe-empty">{language === "fr" ? "Aucun emplacement d’incident vérifié à afficher pour le moment." : "No source-verified incident locations to plot yet."}</div>
      )}
      <div className="globe-legend">
        <span><i className="map-dot" /> {mappedItems.length} {language === "fr" ? "lieux vérifiés" : "verified locations"}</span>
        <span>{language === "fr" ? "Globe interactif · Faites glisser pour tourner" : "Interactive globe · Drag to rotate"}</span>
      </div>
    </div>
  );
}
