"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import {mountEarth,type CityPin} from "./earth";
import type {BusinessReport} from "../api/disclosures";

export default function ThreatMap({language}:{language:"en"|"fr"}){
  const fr=language==="fr";
  const canvas=useRef<HTMLCanvasElement>(null);
  const current=useRef<CityPin[]>([]);
  const [zoom,setZoom]=useState(1);
  const [data,setData]=useState<{asOf:string;reports:BusinessReport[]}|null>(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [sector,setSector]=useState("");
  const [province,setProvince]=useState("");
  const [period,periodChange]=useState(365);
  const [city,select]=useState("");
  const [day,setDay]=useState(0);
  const [playing,play]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    setError(false);setData(null);
    fetch("/api/businesses?lang="+language,{signal:controller.signal}).then(async r=>{
      if(!r.ok) throw Error();
      const body=await r.json();
      if(body.locationRole!=="business_city"||!Array.isArray(body.reports)) throw Error();
      if(!controller.signal.aborted) setData(body);
    }).catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[language,retry]);
  const end=data?Date.parse(data.asOf):0;
  const date=(ms:number|string)=>new Date(ms).toLocaleDateString(fr?"fr-CA":"en-CA",{dateStyle:"medium",timeZone:"UTC"});
  const rows=useMemo(()=>(data?.reports??[]).filter(r=>{
    const age=(end-Date.parse(r.reportedAt))/86400000;
    return age>=day && age<period && (!province||province===r.province) && (!sector||sector===r.sector);
  }).sort((a,b)=>b.reportedAt.localeCompare(a.reportedAt)),[data,day,end,period,province,sector]);
  const pins=useMemo(()=>Array.from(new Set(rows.map(r=>r.city))).map(id=>{
    const group=rows.filter(r=>r.city===id);
    return {id,latitude:group[0].latitude,longitude:group[0].longitude,count:new Set(group.map(r=>r.name)).size};
  }),[rows]);
  const count=new Set(rows.map(r=>r.name)).size;
  const active=pins.find(p=>p.id===city);
  useEffect(()=>{
    const node=canvas.current!;
    return mountEarth(node,()=>current.current,id=>{select(id);play(false);},setZoom);
  },[]);
  useEffect(()=>{
    current.current=pins;
    canvas.current?.dispatchEvent(new CustomEvent("globe-control"));
  },[pins]);
  useEffect(()=>{
    if(!playing) return;
    if(!day){play(false);return;}
    const timer=setTimeout(()=>setDay(Math.max(0,day-Math.ceil(period/40))),350);
    return ()=>clearTimeout(timer);
  },[playing,day,period]);
  function control(detail:unknown){canvas.current?.dispatchEvent(new CustomEvent("globe-control",{detail}));}
  function clear(){select("");play(false);setDay(0);}
  const regions:Record<string,string>={AB:"Alberta",BC:fr?"Colombie-Britannique":"British Columbia",MB:"Manitoba",NB:fr?"Nouveau-Brunswick":"New Brunswick",NL:fr?"Terre-Neuve-et-Labrador":"Newfoundland and Labrador",NS:fr?"Nouvelle-Écosse":"Nova Scotia",NT:fr?"Territoires du Nord-Ouest":"Northwest Territories",NU:"Nunavut",ON:"Ontario",PE:fr?"Île-du-Prince-Édouard":"Prince Edward Island",QC:"Québec",SK:"Saskatchewan",YT:"Yukon"};
  const filterLabels:Record<string,string>={Transportation:"Transport","Professional services":"Services professionnels",Energy:"Énergie",Retail:"Commerce",Telecommunications:"Télécommunications"};
  return <div className="cw-earth">
    <div className="cw-earth-controls">
      <select aria-label={fr?"Période":"Reporting period"} value={period} onChange={e=>{clear();periodChange(Number(e.target.value));}}>
        {[7,30,183,365].map(n=><option key={n} value={n}>{n} {fr?"jours":"days"}</option>)}
      </select>
      <select aria-label="Province" value={province} onChange={e=>{clear();setProvince(e.target.value);}}>
        <option value="">{fr?"Toutes les provinces":"All provinces"}</option>
        {Object.entries(regions).map(([v,name])=><option key={v} value={v}>{name}</option>)}
      </select>
      <select aria-label={fr?"Secteur":"Sector"} value={sector} onChange={e=>{clear();setSector(e.target.value);}}>
        <option value="">{fr?"Tous les secteurs":"All sectors"}</option>
        {Array.from(new Set(data?.reports.map(r=>r.sector))).map(v=><option key={v} value={v}>{fr?filterLabels[v]??v:v}</option>)}
      </select>
    </div>
    <canvas ref={canvas} tabIndex={0} aria-label={fr?"Globe des entreprises. Flèches pour tourner, plus ou moins pour zoomer.":"Business globe. Arrow keys rotate, plus and minus zoom."}/>
    <div className="cw-earth-controls">
      <button aria-label={fr?"Zoom arrière":"Zoom out"} disabled={zoom<=1} onClick={()=>control(1/1.5)}>−</button>
      <output>{zoom.toFixed(1)}×</output>
      <button aria-label={fr?"Zoom avant":"Zoom in"} disabled={zoom>=12} onClick={()=>control(1.5)}>+</button>
      <button onClick={()=>{control("reset");select("");}}>{fr?"Recentrer":"Re-centre"}</button>
    </div>
    <small>{fr?"Pincez pour zoomer · Glissez pour tourner":"Pinch or scroll to zoom · Drag to rotate"} · Natural Earth</small>
    {error?<button onClick={()=>setRetry(n=>n+1)}>{fr?"Données indisponibles · Réessayer":"Records unavailable · Retry"}</button>:!data?<p>…</p>:<>
      <div className="cw-play">
        <button onClick={()=>{select("");if(!day)setDay(period-1);play(!playing);}}>{playing?"Pause":fr?"Rejouer":"Replay"}</button>
        <label>{fr?"Rapports jusqu’au ":"Reported through "}{date(end-day*86400000)}
          <input type="range" min={0} max={period-1} value={period-1-day} onChange={e=>{play(false);select("");setDay(period-1-Number(e.target.value));}}/>
        </label>
      </div>
      <p role="status">{count} {fr?(count===1?"entreprise":"entreprises"):(count===1?"business":"businesses")} · {pins.length} {fr?(pins.length===1?"ville":"villes"):(pins.length===1?"city":"cities")}</p>
      {pins.length===0 && <small>{fr?"Aucune entreprise vérifiée avec ces filtres. La couverture est partielle.":"No reviewed businesses match these filters. Coverage is incomplete."}</small>}
      <div className="cw-city">{pins.map(p=><button key={p.id} aria-pressed={active?.id===p.id} onClick={()=>{play(false);select(p.id);control(p);}}>{p.id} · {p.count}</button>)}</div>
      {rows.filter(r=>!active||r.city===active.id).map(r=><details open={!!active} key={r.id}>
        <summary>{r.name} · {r.city}, {r.province}</summary>
        <small>{fr?"Rapport public":"Public report"} · {date(r.reportedAt)}<br/>
        {r.incidentDate?"Incident · "+date(r.incidentDate):r.detectedAt?(fr?"Détection":"Detected")+" · "+date(r.detectedAt):""}</small>
        <p>{r.summary}</p>
        <a href={r.url} target="_blank" rel="noreferrer">{fr?"Source principale":"Main source"} ↗</a>
        {r.reports.filter(link=>link[1]!==r.url).map(([name,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{name} ↗</a>)}
        <a href={r.office} target="_blank" rel="noreferrer">{fr?"Siège social":"Business location"} ↗</a>
        <a href={r.geo} target="_blank" rel="noreferrer">{fr?"Ville":"City"} · Natural Resources Canada ↗</a>
      </details>)}
    </>}
    <small>{fr?"Sélection de rapports vérifiés. Les nombres indiquent les entreprises par ville, sans mesurer le risque.":"Selected verified reports. Numbers show businesses per city. They do not measure local risk."}</small>
    <a href="#reports">{fr?"Tous les rapports":"Explore all incident reports"} ↓</a>
  </div>;
}
