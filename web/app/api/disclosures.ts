// Reviewed public disclosures. Dates are calendar days, never inferred from headquarters or publication timestamps.
const cases = [
  {
    id:"sault-vch-202612", source:"City of Sault Ste. Marie",
    url:"https://saultstemarie.ca/city-takes-immediate-action-following-cybersecurity-incident/",
    chronology:"https://www.sootoday.com/local-news/city-of-sault-ste-marie-hit-by-cybersecurity-breach-13163184",
    incidentDate:"2026-12-20", detectedAt:"2026-12-21", reportedAt:"2026-12-22",
    en:["Sault Ste. Marie · Virtual City Hall", "The city reported that someone accessed and copied personal information associated with its online property tax service."],
    fr:["Sault Ste. Marie · Service municipal en ligne", "La Ville a signalé un accès non autorisé et une copie de renseignements personnels liés au service de taxes foncières."]
  },
  {
    id:"cgmh-202611", source:"Collingwood General and Marine Hospital",
    url:"https://cgmh.on.ca/news-article/cybersecurity-incident",
    incidentDate:"2026-11-25", reportedAt:"2026-12-08",
    en:["Collingwood General and Marine Hospital · Staff information copied","The hospital confirmed that copied files included some staff information. Its December notice reported no interruption to patient care."],
    fr:["Hôpital de Collingwood · Données du personnel copiées","L’hôpital a confirmé la copie de données de membres du personnel. En décembre, il indiquait que les soins se poursuivaient sans interruption."]
  },
  {
    id:"opc-crimestoppers-202610", source:"Office of the Privacy Commissioner of Canada",
    url:"https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261027/",
    incidentDate:null, reportedAt:"2026-10-27",
    en:["Crime Stoppers · Federal privacy investigation","The Commissioner opened an investigation into a breach involving tips shared with Canadian Crime Stoppers programs. The investigation does not establish liability."],
    fr:["Échec au crime · Enquête fédérale","Le Commissariat a ouvert une enquête sur une atteinte touchant des signalements transmis aux programmes canadiens. La responsabilité reste à établir."]
  },
  {
    id:"ndmh-202609", source:"Nipigon District Memorial Hospital",
    url:"https://www.ndmh.ca/upload/documents/cyber-incident-public-notification-includes-faq-updated-october-13-2026.pdf",
    incidentDate:null, detectedAt:"2026-09-14", reportedAt:"2026-09-15",
    en:["Nipigon District Memorial Hospital · Patient files","The hospital later confirmed that files containing patient information had been taken. It said its electronic medical record was unaffected."],
    fr:["Hôpital de Nipigon · Dossiers de patients","L’hôpital a ensuite confirmé le vol de fichiers contenant des renseignements de patients. Selon lui, le dossier médical électronique était intact."]
  }
];

type Row = Record<string,unknown>;
function timestamp(value:unknown){
  if(value instanceof Date) return value.getTime();
  const ms=Date.parse(String(value??""));
  return Number.isFinite(ms)?ms:0;
}
export function newestFirst(a:Row,b:Row){
  return timestamp(b.publishedAt)-timestamp(a.publishedAt);
}

export function mergeReports(rows:Row[],language:"en"|"fr",recent:boolean,now=new Date()):Row[]{
  const cutoff=new Date(now);
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth()-6);
  cutoff.setUTCDate(Math.min(now.getUTCDate(),new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0)).getUTCDate()));
  const key=(v:unknown)=>String(v).split(/[?#]/)[0].replace(/\/+$/,"");
  const result=[...rows];
  for(const entry of cases){
    if(entry.reportedAt>now.toISOString().slice(0,10) || (recent && entry.reportedAt<cutoff.toISOString().slice(0,10))) continue;
    const [title,summary]=entry[language];
    const found=result.findIndex(r=>key(r.url)===key(entry.url) || (entry.chronology && key(r.url)===key(entry.chronology)));
    const original=found<0?{}:result[found];
    const item={...original,id:original.id??entry.id,source:entry.source,title,summary,url:entry.url,
      incidentDate:entry.incidentDate,detectedAt:entry.detectedAt,reportedAt:entry.reportedAt,publishedAt:entry.reportedAt,
      chronology:entry.chronology,category:"Canadian incident",region:"Canada",verification:"confirmed-incident"};
    if(found<0) result.push(item); else result[found]=item;
  }
  return result.sort(newestFirst);
}
