"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type MapItem = {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  category: string;
  region: string;
  publishedAt: string | null;
  latitude?: number | null;
  longitude?: number | null;
  location?: string | null;
};

declare global {
  interface Window {
    L?: any;
  }
}

export default function ThreatMap({ items, language }: { items: MapItem[]; language: "en" | "fr" }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const mappedItems = useMemo(() => items.filter((item) =>
    typeof item.latitude === "number" && Number.isFinite(item.latitude) &&
    typeof item.longitude === "number" && Number.isFinite(item.longitude) &&
    item.latitude >= -90 && item.latitude <= 90 &&
    item.longitude >= -180 && item.longitude <= 180
  ), [items]);

  useEffect(() => {
    let cancelled = false;
    const cssId = "leaflet-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const initialize = () => {
      if (cancelled || !mapElement.current || !window.L || mapRef.current) return;
      const L = window.L;
      const map = L.map(mapElement.current, { scrollWheelZoom: false, worldCopyJump: true }).setView([56.2, -96.0], 3);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18
      }).addTo(map);
      mappedItems.forEach((item) => {
        const marker = L.circleMarker([item.latitude, item.longitude], {
          radius: 8, color: "#78e0c1", weight: 2, fillColor: "#163f36", fillOpacity: 0.95
        }).addTo(map);
        const title = String(item.title).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
        const location = String(item.location ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
        marker.bindPopup(`<strong>${title}</strong><br/>${location}<br/><a href="${item.url}" target="_blank" rel="noreferrer">${language === "fr" ? "Ouvrir la source" : "Open source"}</a>`);
      });
      if (mappedItems.length > 1) {
        map.fitBounds(L.latLngBounds(mappedItems.map((item) => [item.latitude, item.longitude])).pad(0.18), { maxZoom: 6 });
      } else if (mappedItems.length === 1) {
        map.setView([mappedItems[0].latitude, mappedItems[0].longitude], 6);
      }
      mapRef.current = map;
      setMapReady(true);
    };

    if (window.L) initialize();
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-leaflet="true"]');
      if (existing) existing.addEventListener("load", initialize, { once: true });
      else {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.async = true;
        script.dataset.leaflet = "true";
        script.onload = initialize;
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [mappedItems, language]);

  return (
    <div className="map-frame">
      <div ref={mapElement} className="threat-map" role="img" aria-label={language === "fr" ? "Carte géographique des dossiers de cybermenaces avec emplacements vérifiés" : "Geographic map of cyber threat records with verified locations"} />
      {mapReady && mappedItems.length === 0 && (
        <div className="map-empty">{language === "fr" ? "Aucun emplacement vérifié par une source à afficher pour le moment." : "No source-verified locations to plot yet."}</div>
      )}
      <div className="map-legend">
        <span><i className="map-dot" /> {mappedItems.length} {language === "fr" ? "dossiers cartographiés" : "mapped records"}</span>
        <span>{language === "fr" ? "Carte © OpenStreetMap" : "Map data © OpenStreetMap"}</span>
      </div>
    </div>
  );
}
