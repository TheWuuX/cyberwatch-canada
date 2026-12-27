"use client";

import { useEffect, useRef, useState } from "react";

type Marker = { id: string; title: string; location?: string | null; latitude: number; longitude: number };

export default function CesiumGlobe({ markers, language }: { markers: Marker[]; language: "en" | "fr" }) {
  const host = useRef<HTMLDivElement>(null);
  const globe = useRef<any>(null);
  const markerData = useRef<Marker[]>(markers);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const fr = language === "fr";

  useEffect(() => { markerData.current = markers; }, [markers]);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let instance: any = null;
    let countries: any[] = [];
    let handlers: Array<[string, EventListener]> = [];

    const flyTo = (latitude: number, longitude: number, altitude = 2.15) => {
      instance?.pointOfView({ lat: latitude, lng: longitude, altitude }, 1100);
    };

    Promise.all([
      import("globe.gl"),
      fetch("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson").then(r => {
        if (!r.ok) throw new Error("Country boundary data unavailable");
        return r.json();
      })
    ]).then(([GlobeModule, geojson]) => {
      if (cancelled || !host.current) return;
      const Globe = GlobeModule.default;
      countries = geojson.features ?? [];
      instance = Globe()(host.current)
        .backgroundColor("#030b16")
        .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
        .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
        .showAtmosphere(true)
        .atmosphereColor("#6bd8d0")
        .atmosphereAltitude(0.18)
        .width(host.current.clientWidth)
        .height(host.current.clientHeight)
        . polygonsData(countries)
        .polygonCapColor(() => "rgba(84,188,183,0.045)")
        .polygonSideColor(() => "rgba(30,90,100,0.12)")
        .polygonStrokeColor(() => "rgba(107,216,208,0.55)")
        .polygonAltitude(0.006)
        .onPolygonClick((feature: any) => {
          const p = feature?.properties ?? {};
          const code = p.ISO_A2 ?? p.ISO3166_1_Alpha_2 ?? p.iso_a2 ?? "";
          const name = p.ADMIN ?? p.name ?? p.NAME ?? "";
          if (code || name) window.dispatchEvent(new CustomEvent("earth-globe-country-picked", { detail: { code, name } }));
          const coords = feature?.properties?.LABEL_X && feature?.properties?.LABEL_Y
            ? { lat: Number(feature.properties.LABEL_Y), lng: Number(feature.properties.LABEL_X) }
            : null;
          if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) flyTo(coords.lat, coords.lng, 1.65);
        })
        .pointsData(markerData.current)
        .pointLat((d: any) => d.latitude)
        .pointLng((d: any) => d.longitude)
        .pointColor(() => "#ff5968")
        .pointAltitude(0.025)
        .pointRadius(0.22)
        .pointResolution(12)
        .pointLabel((d: any) => `<div style="padding:6px 8px;color:#10202b;background:#fff;border-radius:6px;font:12px sans-serif"><b>${String(d.title ?? "").replace(/[<>]/g, "")}</b><br/>${String(d.location ?? "").replace(/[<>]/g, "")}</div>`);

      instance.controls().autoRotate = false;
      instance.controls().enableDamping = true;
      instance.pointOfView({ lat: 57, lng: -98, altitude: 2.25 }, 0);
      const reset = () => flyTo(57, -98, 2.25);
      const focusRegion: EventListener = (event) => {
        const d = (event as CustomEvent<{latitude:number;longitude:number}>).detail;
        if (d && Number.isFinite(d.latitude) && Number.isFinite(d.longitude)) flyTo(d.latitude, d.longitude, 1.7);
      };
      const focusCountry: EventListener = (event) => {
        const d = (event as CustomEvent<{latitude:number;longitude:number}>).detail;
        if (d && Number.isFinite(d.latitude) && Number.isFinite(d.longitude)) flyTo(d.latitude, d.longitude, 1.85);
      };
      const global = () => flyTo(15, 0, 3.2);
      handlers = [["cw-globe-reset", reset], ["earth-globe-focus", focusRegion], ["earth-globe-country", focusCountry], ["earth-globe-global", global]];
      handlers.forEach(([name, fn]) => window.addEventListener(name, fn));
      resizeObserver = new ResizeObserver(() => {
        if (host.current && instance) instance.width(host.current.clientWidth).height(host.current.clientHeight);
      });
      resizeObserver.observe(host.current);
      globe.current = instance;
      setStatus("ready");
    }).catch(err => {
      if (!cancelled) { setError(err instanceof Error ? err.message : "Globe unavailable"); setStatus("error"); }
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      handlers.forEach(([name, fn]) => window.removeEventListener(name, fn));
      if (instance) instance._destructor?.();
      globe.current = null;
    };
  }, [language]);

  useEffect(() => {
    if (!globe.current || status !== "ready") return;
    globe.current.pointsData(markers);
  }, [markers, status]);

  return <div className="cw-cesium-wrap">
    <div ref={host} className="cw-cesium-canvas" role="img" aria-label={fr ? "Globe terrestre 3D interactif centré sur le Canada. Faites glisser pour tourner et utilisez la molette pour zoomer." : "Interactive 3D Earth centred on Canada. Drag to rotate and use the wheel to zoom."} />
    {status !== "ready" && <div className="cw-cesium-status">{status === "loading" ? (fr ? "Chargement du globe 3D…" : "Loading 3D Earth…") : (fr ? "Le globe 3D est indisponible. Vérifiez la connexion et actualisez." : "3D globe unavailable. Check connectivity and refresh.")}{error && <small>{error}</small>}</div>}
    <div className="cw-cesium-attribution">Globe.gl · Three.js · {fr ? "vue nationale du Canada" : "Canada national view"}</div>
  </div>;
}
