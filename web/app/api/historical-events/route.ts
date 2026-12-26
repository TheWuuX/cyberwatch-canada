/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 21600;

type EventRecord = {
  id: string; category: "Floods" | "Wildfires"; title: string; date: string | null;
  year: number | null; datePrecision: "day" | "year" | "unknown";
  latitude: number; longitude: number; locality: string | null;
  source: string; sourceUrl: string; note: string;
};

const FLOOD_SERVICE = "https://maps-cartes.services.geo.ca/server_serveur/rest/services/NRCan/historical_flood_event_en/MapServer";
const FIRE_WFS = "https://geoserver.cwfif.nrcan.gc.ca/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=public%3ANFDB_point&outputFormat=application%2Fjson&srsName=EPSG%3A4326&count=5000";

async function json(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json, application/geo+json" },
    signal: AbortSignal.timeout(18000),
    next: { revalidate: 21600 }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
function pick(properties: any, keys: string[]) {
  for (const key of keys) {
    const found = Object.keys(properties ?? {}).find(k => k.toLowerCase() === key.toLowerCase());
    const value = found ? properties[found] : null;
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return null;
}
function toYear(value: any): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && value > 100000000000) return new Date(value).getUTCFullYear();
  const text = String(value);
  const year = Number(text.length === 4 ? text : text.slice(0, 4));
  return Number.isInteger(year) && year >= 1500 && year <= 2100 ? year : null;
}
function coordinates(geometry: any): Array<[number, number]> {
  if (!geometry) return [];
  if (geometry.type === "Point") return [geometry.coordinates];
  if (geometry.type === "MultiPoint") return geometry.coordinates;
  if (geometry.type === "GeometryCollection") return (geometry.geometries ?? []).flatMap(coordinates);
  return [];
}
function makeEvents(features: any[], category: EventRecord["category"], source: string, sourceUrl: string): EventRecord[] {
  const result: EventRecord[] = [];
  for (const feature of features) {
    const p = feature.properties ?? {};
    const yearValue = category === "Floods"
      ? pick(p, ["EVENT_YEAR", "event_year", "YEAR", "year", "START_YEAR", "start_year", "EVENT_DATE", "event_date", "DATE", "date", "BEGIN_DATE"])
      : pick(p, ["FIRE_YEAR", "fire_year", "YEAR", "year", "REP_DATE", "rep_date", "FIRE_DATE", "fire_date"]);
    const year = toYear(yearValue);
    const rawDate = typeof yearValue === "string" && /^\\d{4}-\\d{2}-\\d{2}/.test(yearValue) ? yearValue.slice(0, 10) : null;
    const title = String(pick(p, category === "Floods"
      ? ["EVENT_NAME", "event_name", "FLOOD_NAME", "name", "EVENT_TYPE", "CAUSE", "cause"]
      : ["FIRE_NAME", "fire_name", "FIRE_ID", "fire_id", "FIRE_NUMBER", "fire_number", "FIRE_NUM"]) ?? (category === "Floods" ? "Historical flood event" : "Recorded wildfire"));
    const locality = pick(p, ["LOCALITY", "locality", "PLACE_NAME", "place_name", "COMMUNITY", "community", "LOCATION", "location", "PROVINCE", "province", "PROV"]);
    const points = coordinates(feature.geometry);
    for (let index = 0; index < points.length; index++) {
      const [longitude, latitude] = points[index];
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) continue;
      result.push({
        id: `${category.toLowerCase()}-${feature.id ?? result.length}-${index}`,
        category, title, date: rawDate, year,
        datePrecision: rawDate ? "day" : year ? "year" : "unknown",
        latitude, longitude, locality: locality ? String(locality) : null,
        source, sourceUrl,
        note: category === "Floods"
          ? "Point marks a locality reported as affected; it does not map the flood extent. The inventory may be incomplete."
          : "Agency-reported historical fire location. The national database may be incomplete and contain positional or attribute limitations."
      });
    }
  }
  return result;
}

export async function GET(request: NextRequest) {
  const country = (request.nextUrl.searchParams.get("country") ?? "CA").toUpperCase();
  if (country !== "CA") {
    return NextResponse.json({ country, events: [], sources: [], message: "Historical event coverage is currently being connected for Canada first." });
  }
  const results = await Promise.allSettled([
    (async () => {
      const service = await json(`${FLOOD_SERVICE}?f=pjson`);
      const layers = service.layers ?? [];
      const layer = layers.find((item: any) => /historical flood|flood event/i.test(item.name)) ?? layers[0];
      if (!layer) throw new Error("No public flood-event layer was listed by the service.");
      const query = new URL(`${FLOOD_SERVICE}/${layer.id}/query`);
      query.searchParams.set("where", "1=1");
      query.searchParams.set("outFields", "*");
      query.searchParams.set("returnGeometry", "true");
      query.searchParams.set("outSR", "4326");
      query.searchParams.set("f", "geojson");
      query.searchParams.set("resultRecordCount", "2000");
      const data = await json(query.toString());
      if (data.error) throw new Error(data.error.message ?? "Flood service query failed.");
      return makeEvents(data.features ?? [], "Floods", "Natural Resources Canada · Historical Flood Events", "https://open.canada.ca/data/en/dataset/fe83a604-aa5a-4e46-903c-685f8b0cc33c");
    })(),
    (async () => {
      const data = await json(FIRE_WFS);
      if (data.exceptions || data.ExceptionReport) throw new Error("The wildfire feature service returned an exception.");
      return makeEvents(data.features ?? [], "Wildfires", "Natural Resources Canada · Canadian National Fire Database", "https://cwfis.cfs.nrcan.gc.ca/ha/nfdb?type=pnt");
    })()
  ]);
  const floods = results[0].status === "fulfilled" ? results[0].value : [];
  const fires = results[1].status === "fulfilled" ? results[1].value : [];
  const events = [...floods, ...fires].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return NextResponse.json({
    country, events,
    sources: [
      { id: "floods", name: "Natural Resources Canada · Historical Flood Events", url: "https://open.canada.ca/data/en/dataset/fe83a604-aa5a-4e46-903c-685f8b0cc33c", status: results[0].status === "fulfilled" ? "connected" : "unavailable", records: floods.length, error: results[0].status === "rejected" ? String(results[0].reason?.message ?? "Unavailable") : null },
      { id: "wildfires", name: "Natural Resources Canada · Canadian National Fire Database", url: "https://cwfis.cfs.nrcan.gc.ca/ha/nfdb?type=pnt", status: results[1].status === "fulfilled" ? "connected" : "unavailable", records: fires.length, error: results[1].status === "rejected" ? String(results[1].reason?.message ?? "Unavailable") : null }
    ],
    generatedAt: new Date().toISOString(),
    caveat: "Historical coverage, dates, and location precision vary by source. A source may omit events or attributes; no missing record should be interpreted as no event."
  }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=21600" } });
}
