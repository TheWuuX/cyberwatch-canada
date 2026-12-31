"use client";

import { useEffect, useRef, useState } from "react";
import { eligible, mountEarth, publicLink, type RecordPin } from "./earth";

export default function ThreatMap({language}:{language:"en"|"fr"}) {
  const fr=language==="fr";
  const canvas=useRef<HTMLCanvasElement>(null);
  const [period,setPeriod]=useState("6m");
  const [retry,setRetry]=useState(0);
  const [selected,select]=useState("");
  const [pins,setPins]=useState<RecordPin[]>([]);
  const [status,setStatus]=useState("loading");
  const [limited,setLimited]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    let active=true;
    const timer=setTimeout(()=>controller.abort(),15000);
    setStatus("loading"); setPins([]); select(""); setLimited(false);
    fetch("/api/incidents?window="+period+"&limit=200",{signal:controller.signal})
      .then(async response=>{
        if(!response.ok) throw Error();
        const data=await response.json();
        if(data.status!=="live" || !Array.isArray(data.incidents)) throw Error();
        if(!active) return;
        const rows: RecordPin[]=data.incidents.filter(eligible);
        setPins(Array.from(new Map(rows.map(p=>[p.id,p])).values()));
        setLimited(data.incidents.length>=200);
        setStatus("ready");
      }).catch(()=>{if(active) setStatus("error");}).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);controller.abort();};
  },[period,retry]);
  useEffect(()=>mountEarth(canvas.current!,pins,select),[pins]);
  const record=pins.find(p=>p.id===selected);
  const date=(value:string)=>value && Number.isFinite(Date.parse(value)) ?
    new Date(value).toLocaleDateString(fr?"fr-CA":"en-CA",{timeZone:"UTC"}):"—";
  return <div className="cw-earth">
    <div className="cw-earth-controls">
      <select aria-label={fr?"Période des incidents":"Incident period"} value={period} onChange={e=>setPeriod(e.target.value)}>
        {["7d","30d","6m","1y"].map((id,i)=><option key={id} value={id}>{(fr?["7 jours","30 jours","6 mois","1 an"]:["7 days","30 days","6 months","1 year"])[i]}</option>)}
      </select>
      <button onClick={()=>window.dispatchEvent(new Event("cw-globe-reset"))}>{fr?"Recentrer":"Re-centre"}</button>
    </div>
    <canvas ref={canvas} tabIndex={0} aria-label={fr?"Globe. Glissez ou utilisez les flèches.":"Earth. Drag or use arrow keys to rotate."}/>
    <small>{fr?"Glissez pour tourner · Carte":"Drag to rotate · Map"} Natural Earth</small>
    <p role="status">{status==="loading"?(fr?"Chargement…":"Checking records…"):status==="error"?
      (fr?"Données indisponibles.":"Incident records unavailable."):pins.length?
      (fr?"Incidents cartographiés":"Mapped incidents")+" · "+pins.length:
      (fr?"Aucun lieu vérifié à afficher pour cette période.":"No verified victim locations to plot for this period.")}</p>
    {status==="error" && <button onClick={()=>setRetry(n=>n+1)}>{fr?"Réessayer":"Retry"}</button>}
    {limited && <small>{fr?"Les 200 dossiers les plus récents seulement.":"Only the latest 200 records are included."}</small>}
    {pins.length>0 && <select aria-label={fr?"Choisir un incident":"Choose an incident"} value={selected} onChange={e=>select(e.target.value)}>
      <option value="">{fr?"Voir un dossier":"Explore a record"}</option>
      {pins.map(p=><option key={p.id} value={p.id}>{p.location} · {p.title}</option>)}
    </select>}
    {record && <article>
      <h3>{record.title}</h3><p>{record.location}</p>
      <p>{fr?"Date de l’incident":"Incident date"} · {date(record.incidentDate)}<br/>
      {fr?"Publication sur CyberWatch":"Published on CyberWatch"} · {date(record.publishedAt)}</p>
      {record.evidence.filter(e=>publicLink(e?.url) && ["incident_confirmation","location_confirmation"].includes(e.evidence)).map((e,i)=>
        <a key={i} href={e.url} target="_blank" rel="noopener noreferrer">{e.evidence==="location_confirmation"?(fr?"Lieu":"Location"):"Incident"} · {e.name||new URL(e.url).hostname} ↗</a>)}
    </article>}
    <small>{fr?"Les points indiquent uniquement les lieux documentés des victimes. Une carte vide ne signifie pas qu’aucun incident ne s’est produit.":"Pins show documented victim locations only. An empty map does not mean there were no incidents."}</small>
    <a href="#reports">{fr?"Voir aussi les incidents sans repère":"Explore reports including those without pins"} ↓</a>
  </div>;
}
