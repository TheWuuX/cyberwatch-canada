"use client";
import {useEffect,useState} from "react";

type Report = {
  id:string; title:string; summary:string; source:string; url:string; category:string;
  incidentDate?:string|null; reportedAt?:string|null; detectedAt?:string; chronology?:string;
  locationRole?:string|null; latitude?:number|null; longitude?:number|null;
};
type Notice={title:string;url:string};
export default function ReportIndex({items,language,available}:{items:Report[];language:"en"|"fr";available:boolean}){
  const fr=language==="fr";
  const [query,setQuery]=useState("");
  const [news,setNews]=useState<Notice[]|null>(null);
  const [more,setMore]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/notices",{signal:controller.signal}).then(r=>r.ok?r.json():{notices:[]})
      .then(data=>setNews(data.notices)).catch(()=>{if(!controller.signal.aborted)setNews([]);});
    return ()=>controller.abort();
  },[]);
  const reports=items.filter(r=>r.category==="Canadian incident" &&
    (r.title+" "+r.source+" "+r.summary).toLowerCase().includes(query.trim().toLowerCase()));
  const date=(v?:string|null)=>v && Number.isFinite(Date.parse(v))?
    new Date(v).toLocaleDateString(fr?"fr-CA":"en-CA",{dateStyle:"medium",timeZone:"UTC"}):(fr?"Non précisée":"Unknown");
  return <section id="reports" className="cw-panel cw-records" lang={language}>
    <span className="cw-kicker">{fr?"DOSSIERS PUBLICS":"PUBLIC RECORDS"}</span>
    <h2>{fr?"Incidents au Canada":"Canadian incident reports"}</h2>
    <p>{fr?"Fil des six derniers mois. La carte utilise la date de l’incident et exige des preuves géographiques distinctes.":"Six months of reporting. The map uses the incident date and requires separate evidence of the victim’s location."}</p>
    {available?<><input type="search" value={query} onChange={e=>{setQuery(e.target.value);setMore(false);}} aria-label={fr?"Rechercher":"Search reports"} placeholder={fr?"Organisation, sujet ou source":"Search organization, topic or source"}/>
    <span role="status">{reports.length} {fr?"résultat(s)":"results"}</span>
    {reports.slice(0,more?reports.length:5).map(r=><details key={r.id}>
      <summary>{r.title}</summary>
      <p>{r.summary}</p>
      <dl>
        <div><dt>{fr?"Date de l’incident":"Incident date"}</dt><dd>{date(r.incidentDate)}</dd></div>
        {r.detectedAt && <div><dt>{fr?"Détection":"Detected"}</dt><dd>{date(r.detectedAt)}</dd></div>}
        <div><dt>{fr?"Signalement public":"Public report"}</dt><dd>{date(r.reportedAt)}</dd></div>
      </dl>
      {(!r.incidentDate||r.locationRole!=="victim"||r.latitude==null||r.longitude==null) &&
      <p>{fr?"Sans repère sur la carte. ":"Off map. "}{!r.incidentDate && (fr?"Date de l’incident inconnue. ":"Incident date unknown. ")}
      {(r.locationRole!=="victim"||r.latitude==null||r.longitude==null) && (fr?"Lieu de la victime non vérifié pour la carte.":"Victim location has not been verified for mapping.")}</p>}
      <a href={r.url} target="_blank" rel="noreferrer">{r.source} ↗</a>
      {r.chronology && <a href={r.chronology} target="_blank" rel="noreferrer">{fr?"Chronologie":"Timeline"} · SooToday ↗</a>}
    </details>)}
    {reports.length>5 && <button onClick={()=>setMore(!more)}>{more?(fr?"Réduire":"Show fewer"):(fr?"Tout afficher":"Show all reports")}</button>}</>:<p>{fr?"En attente des données.":"Incident records are not available yet."}</p>}
    <details><summary>{fr?"Actualités du Commissariat à la protection de la vie privée":"Federal privacy news"}</summary>
    <p>{fr?"Communiqués en anglais. Ils ne sont pas comptés comme incidents.":"Official announcements. These links do not count as incidents."}</p>
    {news===null?"…":news.length?news.map(n=><a key={n.url} href={n.url} target="_blank" rel="noreferrer">{n.title} ↗</a>):
    <a href="https://www.priv.gc.ca/en/rss-feeds/" target="_blank" rel="noreferrer">{fr?"Fil indisponible · Voir la source":"Feed unavailable · Visit the official source"} ↗</a>}</details>
  </section>;
}
