"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window { Cesium?: any; }
}

type Marker = { id: string; title: string; location?: string | null; latitude: number; longitude: number };

const CESIUM_VERSION = "1.124";
const CESIUM_BASE = `https://cesium.com/downloads/cesiumjs/releases/${CESIUM_VERSION}/Build/Cesium/`;
let cesiumLoader: Promise<any> | null = null;

function loadCesium(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser only"));
  if (window.Cesium) return Promise.resolve(window.Cesium);
  if (!cesiumLoader) {
    cesiumLoader = new Promise((resolve, reject) => {
      (window as any).CESIUM_BASE_URL = CESIUM_BASE;
      if (!document.querySelector('link[data-cw-cesium]')) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = CESIUM_BASE + "Widgets/widgets.css";
        link.dataset.cwCesium = "true";
        document.head.appendChild(link);
      }
      const existing = document.querySelector<HTMLScriptElement>('script[data-cw-cesium]');
      const script = existing ?? document.createElement("script");
      const done = () => window.Cesium ? resolve(window.Cesium) : reject(new Error("CesiumJS failed to initialise"));
      script.addEventListener("load", done, { once: true });
      script.addEventListener("error", () => reject(new Error("Unable to load CesiumJS")), { once: true });
      if (!existing) {
        script.src = CESIUM_BASE + "Cesium.js";
        script.async = true;
        script.dataset.cwCesium = "true";
        document.head.appendChild(script);
      } else if (window.Cesium) done();
    }).catch(error => { cesiumLoader = null; throw error; });
  }
  return cesiumLoader;
}

export default function CesiumGlobe({ markers, language }: { markers: Marker[]; language: "en" | "fr" }) {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<any>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const markerIds = useRef<string[]>([]);
  const [error, setError] = useState("");
  const fr = language === "fr";

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let resetCamera: (() => void) | null = null;
    let focusRegion: ((event: Event) => void) | null = null;
    let focusCountry: ((event: Event) => void) | null = null;
    let globalView: (() => void) | null = null;
    loadCesium().then((Cesium) => {
      if (cancelled || !host.current) return;
      const imagery = Cesium.ImageryLayer.fromProviderAsync(
        Cesium.ArcGisMapServerImageryProvider.fromUrl(
          "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer"
        )
      );
      const instance = new Cesium.Viewer(host.current, {
        baseLayer: imagery,
        terrainProvider: new Cesium.EllipsoidTerrainProvider(),
        animation: false, timeline: false, geocoder: false, homeButton: false,
        sceneModePicker: false, baseLayerPicker: false, navigationHelpButton: false,
        fullscreenButton: false, infoBox: false, selectionIndicator: false,
        shouldAnimate: true, requestRenderMode: false,
        creditContainer: document.createElement("div")
      });
      viewer.current = instance;
      instance.scene.globe.enableLighting = true;
      instance.scene.globe.showGroundAtmosphere = true;
      instance.scene.backgroundColor = Cesium.Color.fromCssColorString("#030b16");
      instance.scene.skyAtmosphere.show = true;
      instance.scene.screenSpaceCameraController.minimumZoomDistance = 3500000;
      instance.scene.screenSpaceCameraController.maximumZoomDistance = 26000000;
      instance.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(-98, 57, 18500000),
        orientation: { heading: Cesium.Math.toRadians(0), pitch: Cesium.Math.toRadians(-90), roll: 0 }
      });
      Cesium.GeoJsonDataSource.load("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson", {
        stroke: Cesium.Color.fromCssColorString("#6bd8d0").withAlpha(0.62),
        strokeWidth: 1,
        fill: Cesium.Color.fromCssColorString("#54bcb7").withAlpha(0.012),
        clampToGround: true
      }).then((source: any) => { if (!cancelled) instance.dataSources.add(source); }).catch(() => null);
      const handler = new Cesium.ScreenSpaceEventHandler(instance.scene.canvas);
      handler.setInputAction((movement: any) => {
        const picked = instance.scene.pick(movement.position);
        if (Cesium.defined(picked) && picked.id?.label) picked.id.label.show = true;
        const properties = picked?.id?.properties;
        if (properties) {
          const code = properties.ISO_A2?.getValue?.() ?? properties.ISO3166_1_Alpha_2?.getValue?.() ?? "";
          const name = properties.ADMIN?.getValue?.() ?? properties.name?.getValue?.() ?? "";
          if (code || name) window.dispatchEvent(new CustomEvent("earth-globe-country-picked", { detail: { code, name } }));
        }
      }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
      resetCamera = () => instance.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(-98, 57, 18500000),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
        duration: 1.1
      });
      focusRegion = (event: Event) => {
        const detail = (event as CustomEvent<{ latitude: number; longitude: number }>).detail;
        if (!detail || !Number.isFinite(detail.latitude) || !Number.isFinite(detail.longitude)) return;
        instance.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(detail.longitude, detail.latitude, 6500000),
          orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
          duration: 1.25
        });
      };
      focusCountry = (event: Event) => {
        const detail = (event as CustomEvent<{ latitude: number; longitude: number }>).detail;
        if (!detail || !Number.isFinite(detail.latitude) || !Number.isFinite(detail.longitude)) return;
        instance.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(detail.longitude, detail.latitude, 8500000),
          orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
          duration: 1.35
        });
      };
      globalView = () => instance.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(0, 15, 25500000),
        orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
        duration: 1.4
      });
      window.addEventListener("cw-globe-reset", resetCamera);
      window.addEventListener("earth-globe-focus", focusRegion);
      window.addEventListener("earth-globe-country", focusCountry);
      window.addEventListener("earth-globe-global", globalView);
      resizeObserver = new ResizeObserver(() => instance.resize());
      resizeObserver.observe(host.current);
      setStatus("ready");
    }).catch(err => {
      if (!cancelled) { setError(err instanceof Error ? err.message : "Globe unavailable"); setStatus("error"); }
    });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (resetCamera) window.removeEventListener("cw-globe-reset", resetCamera);
      if (focusRegion) window.removeEventListener("earth-globe-focus", focusRegion);
      if (focusCountry) window.removeEventListener("earth-globe-country", focusCountry);
      if (globalView) window.removeEventListener("earth-globe-global", globalView);
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, [language, fr]);

  useEffect(() => {
    const instance = viewer.current;
    if (!instance || status !== "ready") return;
    markerIds.current.forEach(id => instance.entities.removeById(id));
    markerIds.current = markers.map(marker => marker.id);
    markers.forEach(marker => {
      instance.entities.add({
        id: marker.id,
        name: marker.title,
        description: marker.location ?? (fr ? "Repère d’observation publique" : "Public observation marker"),
        position: window.Cesium.Cartesian3.fromDegrees(marker.longitude, marker.latitude, 2500),
        point: { pixelSize: 11, color: window.Cesium.Color.fromCssColorString("#ff5968"), outlineColor: window.Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: marker.location ?? marker.title, font: "11px sans-serif", fillColor: window.Cesium.Color.WHITE, outlineColor: window.Cesium.Color.BLACK, outlineWidth: 3, style: window.Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new window.Cesium.Cartesian2(0, -18), show: false, distanceDisplayCondition: new window.Cesium.DistanceDisplayCondition(0, 6500000) }
      });
    });
  }, [markers, status, fr]);

  return <div className="cw-cesium-wrap">
    <div ref={host} className="cw-cesium-canvas" role="img" aria-label={fr ? "Globe terrestre 3D interactif centré sur le Canada. Faites glisser pour tourner et utilisez la molette pour zoomer." : "Interactive 3D Earth centred on Canada. Drag to rotate and use the wheel to zoom."} />
    {status !== "ready" && <div className="cw-cesium-status">{status === "loading" ? (fr ? "Chargement du globe 3D…" : "Loading 3D Earth…") : (fr ? "Le globe 3D est indisponible. Vérifiez la connexion et actualisez." : "3D globe unavailable. Check connectivity and refresh.")}{error && <small>{error}</small>}</div>}
    <div className="cw-cesium-attribution">ESRI World Imagery · CesiumJS · {fr ? "vue nationale du Canada" : "Canada national view"}</div>
  </div>;
}
