/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 300;

const API = "https://api.weather.gc.ca";
const CAPITALS: Record<string, { name: string; lat: number; lon: number; province: string }> = {
  BC:{name:"Victoria",lat:48.4284,lon:-123.3656,province:"BC"},
  AB:{name:"Edmonton",lat:53.5461,lon:-113.4938,province:"AB"},
  SK:{name:"Regina",lat:50.4452,lon:-104.6189,province:"SK"},
  MB:{name:"Winnipeg",lat:49.8951,lon:-97.1384,province:"MB"},
  ON:{name:"Toronto",lat:43.6532,lon:-79.3832,province:"ON"},
  QC:{name:"Québec",lat:46.8139,lon:-71.208,province:"QC"},
  NB:{name:"Fredericton",lat:45.9636,lon:-66.6431,province:"NB"},
  NS:{name:"Halifax",lat:44.6488,lon:-63.5752,province:"NS"},
  PE:{name:"Charlottetown",lat:46.2382,lon:-63.1311,province:"PE"},
  NL:{name:"St. John's",lat:47.5615,lon:-52.7126,province:"NL"},
  YT:{name:"Whitehorse",lat:60.7212,lon:-135.0568,province:"YT"},
  NT:{name:"Yellowknife",lat:62.454,lon:-114.3718,province:"NT"},
  NU:{name:"Iqaluit",lat:63.7467,lon:-68.517,"province":"NU"}
};
type Feature = { properties?: Record<string, any>; geometry?: { coordinates?: number[] } };
function value(v:any,lang="en"):any { if(v && typeof v==="object" && lang in v) return v[lang]; return v ?? null; }
function nested(root:any,...keys:string[]):any { return keys.reduce((v,k)=>v?.[k],root); }
async function getJson(url:string) {
  const response=await fetch(url,{headers:{Accept:"application/geo+json, application/json"},signal:AbortSignal.timeout(12000),next:{revalidate:300}});
  if(!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
  return response.json();
}
export async function GET(request:NextRequest) {
  const code=(request.nextUrl.searchParams.get("region")||"ON").toUpperCase();
  const capital=CAPITALS[code];
  if(!capital) return NextResponse.json({status:"error",error:"Unknown province or territory code."},{status:400});
  const bbox=[capital.lon-1.4,capital.lat-1.1,capital.lon+1.4,capital.lat+1.1].join(",");
  const cityUrl=`${API}/collections/citypageweather-realtime/items?f=json&limit=100&bbox=${bbox}`;
  const alertsUrl=`${API}/collections/weather-alerts/items?f=json&limit=100&province=${capital.province}`;
  const [cityResult,alertResult]=await Promise.allSettled([getJson(cityUrl),getJson(alertsUrl)]);
  let weather:any=null,cityError:string|null=null,alerts:any[]=[],alertsError:string|null=null;
  if(cityResult.status==="fulfilled") {
    const features:Feature[]=cityResult.value.features??[];
    const nearest=features.map(f=>{
      const coords=f.geometry?.coordinates??[];
      const lon=Number(coords[0]),lat=Number(coords[1]);
      return {f,distance:Number.isFinite(lat)&&Number.isFinite(lon)?Math.hypot(lat-capital.lat,lon-capital.lon):Infinity};
    }).sort((a,b)=>a.distance-b.distance)[0]?.f;
    if(nearest) {
      const p=nearest.properties??{},c=p.currentConditions??{},fc=p.forecastGroup??{};
      weather={
        city:value(p.name)??capital.name,
        region:value(p.region)??code,
        temperature:value(nested(c,"temperature","value")),
        temperatureUnit:value(nested(c,"temperature","unitType"))??"°C",
        condition:value(c.condition),
        humidity:value(nested(c,"relativeHumidity","value")),
        windSpeed:value(nested(c,"wind","speed","value")),
        windUnit:value(nested(c,"wind","speed","units"))??"km/h",
        windDirection:value(nested(c,"wind","direction")),
        gust:value(nested(c,"wind","gust","value")),
        pressure:value(nested(c,"pressure","value")),
        dewpoint:value(nested(c,"dewpoint","value")),
        observedAt:value(nested(c,"timestamp")),
        forecastIssuedAt:value(nested(fc,"timestamp")),
        forecasts:(Array.isArray(fc.forecasts)?fc.forecasts:[]).slice(0,6).map((f:any)=>({
          period:value(nested(f,"period","textForecastName"))??value(nested(f,"period","value"))??"Forecast",
          summary:value(f.textSummary)??value(nested(f,"textSummary"))??"",
          high:f.temperatures?.temp_high??null,
          low:f.temperatures?.temp_low??null,
          precipitationChance:f.abbreviated_forecast?.pop??null
        }))
      };
    } else cityError="No city-page forecast was returned near the regional capital.";
  } else cityError=cityResult.reason instanceof Error?cityResult.reason.message:"Weather feed unavailable.";
  if(alertResult.status==="fulfilled") {
    alerts=(alertResult.value.features??[]).map((f:Feature)=>{const p=f.properties??{};return {
      title:p.alert_name_en??p.alert_short_name_en??p.feature_name_en??"Weather alert",
      area:p.feature_name_en??null,
      severity:p.risk_colour_en??null,
      publishedAt:p.publication_datetime??null,
      expiresAt:p.expiration_datetime??null,
      description:p.alert_text_en??null,
      url:"https://weather.gc.ca/"
    };});
  } else alertsError=alertResult.reason instanceof Error?alertResult.reason.message:"Alert feed unavailable.";
  const ok=!!weather||alertResult.status==="fulfilled";
  return NextResponse.json({
    status:ok?"ok":"unavailable",region:code,capital:capital.name,
    generatedAt:new Date().toISOString(),
    weather,weatherSource:{name:"Environment and Climate Change Canada · MSC GeoMet",url:cityUrl,kind:"official city-page observations and forecast"},
    weatherError:cityError,alerts,alertsSource:{name:"Environment and Climate Change Canada · Weather Alerts",url:alertsUrl,kind:"official alerts"},alertsError,
    caveat:"City-page data is available for selected Canadian locations; the nearest returned city is shown, not a province-wide average. Official alert coverage and update timing are controlled by ECCC."
  },{headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=300"}});
}
