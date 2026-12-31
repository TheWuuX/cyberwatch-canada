// Reviewed public disclosures. Dates are calendar days, never inferred from headquarters or publication timestamps.
const montreal={city:"Montréal",province:"QC",latitude:45.508822,longitude:-73.554077,geo:"https://geonames.nrcan.gc.ca/search-place-names/unique?id=EHHUN"};
const toronto={city:"Toronto",province:"ON",latitude:43.7417,longitude:-79.3733,geo:"https://geonames.nrcan.gc.ca/search-place-names/unique?id=FEUZB"};
// Each reviewed event is tied to its own disclosure. Never match incidents by a company name alone.
const businesses=[
  {
    id:"bell-202611",source:"Bell Canada",reportedAt:"2026-11-20",incidentDate:"2026-11-17",detectedAt:null,
    url:"https://business.bell.ca/shop/medium-large/cybersecurity/cybernotice",
    chronology:"https://www.bleepingcomputer.com/news/security/bell-canada-says-agentic-hacker-stole-enterprise-customer-data/",
    en:["Bell Canada · November data breach","Bell confirmed unauthorized access to customer information. The federal Privacy Commissioner announced an investigation on December 17."],
    fr:["Bell Canada · Atteinte en novembre","Bell a confirmé un accès non autorisé à des renseignements de clients. Le Commissariat fédéral a annoncé une enquête le 17 décembre."],
    business:{...montreal,sector:"Telecommunications",office:"https://ised-isde.canada.ca/site/ised/en/memorandum-understanding-telecommunications-reliability",
      reports:[["Office of the Privacy Commissioner of Canada","https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261217/"],["BleepingComputer","https://www.bleepingcomputer.com/news/security/bell-canada-says-agentic-hacker-stole-enterprise-customer-data/"]]}
  },
  {
    id:"energir-202612",source:"Énergir",reportedAt:"2026-12-17",incidentDate:null,detectedAt:"2026-12-03",
    url:"https://energir.com/en/about/media/news/energir-provides-an-update-on-a-cyber-security-incident",
    aliases:["https://energir.com/en/cyber-security-incident","https://energir.com/fr/incident-cybersecurite"],
    en:["Énergir · Customer accounts","Énergir confirmed unauthorized access to customer accounts on December 3. The date of initial access was not specified."],
    fr:["Énergir · Comptes clients","Énergir a confirmé des accès non autorisés à des comptes clients le 3 décembre. La date du premier accès reste inconnue."],
    business:{...montreal,sector:"Energy",office:"https://energir.com/fr/nous-joindre-urgence/nos-etablissements",
      reports:[["CityNews","https://montreal.citynews.ca/2026/12/17/energir-customers-affected-cyberattack/"],["Le Journal de Québec","https://www.journaldequebec.com/2026/12/17/les-donnees-de-100-000-clients-denergir-touchees-par-une-cyberattaque"]]}
  },
  {
    id:"leons-202611",source:"Leon’s Furniture Limited",reportedAt:"2026-12-17",incidentDate:null,detectedAt:"2026-11-27",
    url:"https://www.newsfilecorp.com/release/328994/",
    en:["Leon’s Furniture · Retail disruption","Leon’s reported unauthorized activity and disruption over Black Friday. Its December 17 statement said it had found no evidence of access to personal customer information."],
    fr:["Meubles Léon · Perturbation des ventes","Léon a signalé une activité non autorisée durant le Vendredi fou. Le 17 décembre, la société indiquait ne pas avoir trouvé de preuve d’accès aux renseignements personnels des clients."],
    business:{...toronto,sector:"Retail",office:"https://s1.q4cdn.com/875319112/files/doc_financials/2025/q4/2025-Annual-FS-02-25-2026.pdf#page=13",
      reports:[["Furniture Today","https://www.furnituretoday.com/furniture-retailer/cyber-incident-impacts-lfls-black-friday-customer-data-not-accessed/"],["Yahoo Finance","https://finance.yahoo.com/news/leon-says-cyber-attack-hurt-200218587.html"]]}
  }
];
export type Business = typeof businesses[number]["business"];
export function businessReports(language:"en"|"fr",now=new Date()){
  return businesses.filter(r=>r.reportedAt<=now.toISOString().slice(0,10) &&
    new Set(r.business.reports.map(([,url])=>new URL(url).hostname)).size>=2 &&
    r.business.office.startsWith("https://") && r.business.geo.startsWith("https://geonames.nrcan.gc.ca/"))
    .map(r=>({id:r.id,name:r.source,url:r.url,summary:r[language][1],reportedAt:r.reportedAt,
      incidentDate:r.incidentDate,detectedAt:r.detectedAt,...r.business}));
}
export type BusinessReport=ReturnType<typeof businessReports>[number];

const cases = [
  ...businesses,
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
    const urls=[entry.url,entry.chronology,...("business" in entry? [...(entry.aliases??[]),...entry.business.reports.map(r=>r[1])]:[])].filter(Boolean).map(key);
    const matches=(r:Row)=>r.category==="Canadian incident" && urls.includes(key(r.url));
    const found=result.findIndex(matches);
    if(found>=0) for(let i=result.length-1;i>found;i--) if(matches(result[i])) result.splice(i,1);
    const original=found<0?{}:result[found];
    const item={...original,id:original.id??entry.id,source:entry.source,title,summary,url:entry.url,
      incidentDate:entry.incidentDate,detectedAt:entry.detectedAt,reportedAt:entry.reportedAt,publishedAt:entry.reportedAt,
      business:"business" in entry?entry.business:undefined,chronology:entry.chronology,category:"Canadian incident",region:"Canada",verification:"confirmed-incident"};
    if(found<0) result.push(item); else result[found]=item;
  }
  return result.sort(newestFirst);
}
