"use client";
import {useEffect,useState} from "react";

type Report = {
  business?:{city:string;province:string}; id:string; title:string; summary:string; source:string; url:string; category:string;
  incidentDate?:string|null; reportedAt?:string|null; detectedAt?:string; chronology?:string;
  locationRole?:string|null; latitude?:number|null; longitude?:number|null;
};
type Notice={title:string;url:string;date:string;lang:string};
type Source={lang:string;kind:string;available:boolean};
const notices=[
  {date:"2026-12-17",name:"Trévi · Yotpo",url:"https://www.journaldequebec.com/2026/12/17/fuite-de-donnees-chez-trevi",fr:"Accès non autorisé signalé chez le fournisseur Yotpo.",en:"Reported unauthorized access through supplier Yotpo."},
  {date:"2026-12-23",name:"Éconofitness · Altitude Sports · IKEA",url:"https://www.tvanouvelles.ca/2026/12/23/ikea-dormez-vous-econofitness-altitude-sports-la-vague-de-cyberattaques-se-poursuit",fr:"Avis aux clients. IKEA mentionne un fournisseur. Le nombre d’incidents distincts reste à confirmer.",en:"Customer notifications. IKEA cited a supplier. The number of distinct incidents remains unclear."}
];
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export default function ReportIndex({items,language,available}:{items:Report[];language:"en"|"fr";available:boolean}){
  const fr=language==="fr";
  const [region,regionChange]=useState("QC");
  const [regional,setRegional]=useState<{articles:Notice[];connected:number}|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    setRegional(null);
    fetch("/api/regions?region="+region,{signal:controller.signal}).then(r=>r.json()).then(body=>{
      if(!controller.signal.aborted)setRegional(body);
    }).catch(()=>{if(!controller.signal.aborted)setRegional({articles:[],connected:0});});
    return ()=>controller.abort();
  },[region]);
  const [query,setQuery]=useState("");
  const [news,setNews]=useState<Notice[]|null>(null);
  const [sources,setSources]=useState<Source[]>([]);
  const [more,setMore]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/notices?lang="+language,{signal:controller.signal}).then(r=>r.json())
      .then(data=>{if(!controller.signal.aborted){setNews(data.notices??[]);setSources(data.sources??[]);}}).catch(()=>{if(!controller.signal.aborted)setNews([]);});
    return ()=>controller.abort();
  },[language]);
  const reports=items.filter(r=>r.category==="Canadian incident" &&
    normalize([r.title,r.source,r.summary,r.business?.city,r.business?.province,r.id==="abbatiello-202602"?"Québec QC":"",r.business?.province==="QC"?"Québec":"",r.business?.province==="ON"?"Ontario":""].join(" ")).includes(normalize(query.trim())));
  const date=(v?:string|null)=>v && Number.isFinite(Date.parse(v))?
    new Date(v).toLocaleDateString(fr?"fr-CA":"en-CA",{dateStyle:"medium",timeZone:"UTC"}):(fr?"Non précisée":"Unknown");
  return <section id="reports" className="cw-panel cw-records" lang={language}>
    <span className="cw-kicker">{fr?"DOSSIERS PUBLICS":"PUBLIC RECORDS"}</span>
    <h2>{fr?"Incidents au Canada":"Canadian incident reports"}</h2>
    <p>{fr?"La carte regroupe les entreprises par ville du siège social et par date de signalement public.":"The business map groups reports by head-office city and public report date."}</p>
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
      {r.business?<a href="#map">{fr?"Ville du siège":"Head-office city"} · {r.business.city}, {r.business.province} ↑</a>:<p>{fr?"Ce rapport ne figure pas sur la carte des entreprises.":"This report is outside the reviewed business map."}</p>}
      <a href={r.url} target="_blank" rel="noreferrer">{r.source} ↗</a>
      {r.chronology && <a href={r.chronology} target="_blank" rel="noreferrer">{fr?"Chronologie":"Timeline"} · {new URL(r.chronology).hostname} ↗</a>}
    </details>)}
    {reports.length>5 && <button onClick={()=>setMore(!more)}>{more?(fr?"Réduire":"Show fewer"):(fr?"Tout afficher":"Show all reports")}</button>}</>:<p>{fr?"En attente des données.":"Incident records are not available yet."}</p>}
    <details id="regional-news"><summary>{fr?"Presse régionale · Québec et Canada":"Regional news · Québec and Canada"}</summary>
    <p>{fr?"Articles des 90 derniers jours par mot-clé. Ces mentions ne confirment ni un incident ni son emplacement.":"90 days of news matched by keyword. Articles do not establish incident counts or locations."}</p>
    <select aria-label={fr?"Région de presse":"News region"} value={region} onChange={e=>regionChange(e.target.value)}>
      {["CA","QC","AB","BC","MB","NB","NL","NS","NT","NU","ON","PE","SK","YT"].map(code=><option key={code} value={code}>{code==="CA"?"Canada":code==="QC"?"Québec":code}</option>)}
    </select>
    {!regional?"…":!regional.connected?<p>{fr?"Flux de presse indisponible":"Regional news unavailable"}</p>:<>
    <p>{regional.connected}/2 {fr?"flux accessibles via Google Actualités":"feeds available via Google News"}</p>
    {!regional.articles.length?<p>{fr?"Aucun article admissible":"No matching articles found"}</p>:regional.articles.map(a=><a key={a.url} target="_blank" rel="noreferrer" href={a.url}>{date(a.date)} · {a.title} ↗</a>)}</>}</details>
    <details id="customer-notices"><summary>{fr?"Québec · Avis aux clients et fournisseurs":"Québec · Customer and supplier notices"}</summary>
    <p>{fr?"Hors décompte. Plusieurs marques peuvent dépendre du même fournisseur.":"Excluded from incident totals. Multiple brands can share one supplier."}</p>
    {notices.map(n=><article key={n.url}><a href={n.url} target="_blank" rel="noreferrer">{n.name} ↗</a><p>{date(n.date)} · {fr?n.fr:n.en}</p></article>)}</details>
    <details id="official-notices"><summary>{fr?"Actualités du Commissariat à la protection de la vie privée":"Federal privacy news"}</summary>
    <p>{fr?"Sources fédérales en français et en anglais. Les traductions sont regroupées.":"Federal releases and findings. Translations of the same release are grouped."}</p>
    <p>{sources.map(s=>[s.lang.toUpperCase(),s.kind==="news"?(fr?"Nouvelles":"News"):(fr?"Enquêtes":"Findings"),s.available?"✓":(fr?"indisponible":"unavailable")].join(" ")).join(" · ")}</p>
    {news===null?"…":news.length?news.map(n=><a key={n.url} href={n.url} target="_blank" rel="noreferrer">{date(n.date)} · {n.title} ↗</a>):
    <a href="https://www.priv.gc.ca/en/rss-feeds/" target="_blank" rel="noreferrer">{fr?"Fil indisponible · Voir la source":"Feed unavailable · Visit the official source"} ↗</a>}</details>
  </section>;
}
