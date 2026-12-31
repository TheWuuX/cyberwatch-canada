// Reviewed public disclosures. Dates are calendar days, never inferred from headquarters or publication timestamps.
const montreal={city:"Montréal",province:"QC",latitude:45.508822,longitude:-73.554077,geo:"https://geonames.nrcan.gc.ca/search-place-names/unique?id=EHHUN"};
const toronto={city:"Toronto",province:"ON",latitude:43.7417,longitude:-79.3733,geo:"https://geonames.nrcan.gc.ca/search-place-names/unique?id=FEUZB"};
// Each reviewed event is tied to its own disclosure. Never match incidents by a company name alone.
const businesses=[
{
  "id": "air-creebec-2026",
  "source": "Air Creebec",
  "reportedAt": "2026-11-04",
  "incidentDate": "2026-06-23",
  "detectedAt": "2026-10-22",
  "url": "https://www.aircreebec.ca/cybersecurity-public-notice/",
  "en": [
    "Air Creebec · Passenger and employee records",
    "The airline reported data theft between June 23 and July 6, discovered on October 22. It issued a detailed notice on November 26."
  ],
  "fr": [
    "Air Creebec · Passagers et personnel",
    "La compagnie a signalé un vol de données entre le 23 juin et le 6 juillet, découvert le 22 octobre. Elle a publié un avis détaillé le 26 novembre."
  ],
  "business": {
    "city": "Waskaganish",
    "province": "QC",
    "latitude": 51.483333,
    "longitude": -78.75,
    "geo": "https://geonames.nrcan.gc.ca/search-place-names/unique?id=ELBIF",
    "office": "https://reseauquebecoisdesaeroports.ca/new/air-creebec-40-ans-services-territoire/",
    "sector": "Transportation",
    "reports": [
      [
        "APTN News",
        "https://www.aptnnews.ca/featured/air-creebec-data-breach-affecting-employees-and-passengers/"
      ],
      [
        "Northern Ontario Business",
        "https://www.northernontariobusiness.com/industry-news/transportation/air-creebec-reports-cyber-hack-affecting-customer-and-employees-12979796"
      ]
    ]
  },
  "aliases": [
    "https://www.aircreebec.ca/fr/cybersecurite-avis-public/",
    "https://www.aircreebec.ca/cybersecurity-incident/"
  ]
},
{
  "id": "rogers-2026",
  "source": "Rogers Communications",
  "reportedAt": "2026-12-26",
  "incidentDate": null,
  "detectedAt": null,
  "url": "https://www.reuters.com/legal/litigation/canadas-rogers-says-cyber-incident-hit-some-internet-tv-customers-data-accessed-2026-12-26/",
  "en": [
    "Rogers · Customer information",
    "Rogers confirmed unauthorized access. It warned that information about some internet and TV customers in Ontario, New Brunswick and Newfoundland and Labrador may have been exposed."
  ],
  "fr": [
    "Rogers · Données des clients",
    "Rogers a confirmé un accès non autorisé. Certaines données de clients Internet et télé en Ontario, au Nouveau-Brunswick et à Terre-Neuve-et-Labrador pourraient avoir été exposées."
  ],
  "business": {...toronto,
    "office": "https://about.rogers.com/wp-content/uploads/Rogers-2025-AIF.pdf#page=4",
    "sector": "Telecommunications",
    "reports": [
      [
        "Reuters",
        "https://www.reuters.com/legal/litigation/canadas-rogers-says-cyber-incident-hit-some-internet-tv-customers-data-accessed-2026-12-26/"
      ],
      [
        "Global News",
        "https://globalnews.ca/news/12207217/rogers-cyberattack-customer-data/"
      ]
    ]
  }
},
{
  "id": "kpmg-2026",
  "source": "KPMG Canada",
  "reportedAt": "2026-11-18",
  "incidentDate": null,
  "detectedAt": null,
  "url": "https://www.reuters.com/world/americas/client-files-kpmg-canada-compromised-data-breach-globe-mail-reports-2026-11-18/",
  "en": [
    "KPMG Canada · Tax records",
    "KPMG Canada confirmed unauthorized access to some clients’ tax documents. The company did not specify the number of clients affected."
  ],
  "fr": [
    "KPMG Canada · Dossiers fiscaux",
    "KPMG Canada a confirmé un accès non autorisé à des documents fiscaux de certains clients, sans préciser le nombre de personnes touchées."
  ],
  "business": {...toronto,
    "office": "https://assets.pcaobus.org/pcaob-dev/docs/default-source/inspections/reports/documents/104-2026-105-kpmg-canada.pdf#page=1",
    "sector": "Professional services",
    "reports": [
      [
        "Reuters",
        "https://www.reuters.com/world/americas/client-files-kpmg-canada-compromised-data-breach-globe-mail-reports-2026-11-18/"
      ],
      [
        "The Globe and Mail via Rogers Cybersecure Catalyst",
        "https://cybersecurecatalyst.ca/kpmg-canada-client-files-compromised-in-data-breach-accounting-giant-confirms/"
      ]
    ]
  }
},
{
  "id": "loblaw-2026",
  "source": "Loblaw Companies",
  "reportedAt": "2026-03-10",
  "incidentDate": null,
  "detectedAt": null,
  "url": "https://www.loblaw.ca/en/loblaw-notifies-customers-of-a-low-level-data-breach/",
  "en": [
    "Loblaw · Customer data",
    "Loblaw announced unauthorized access to some customer contact information. The federal privacy investigation update in October concerns this same breach."
  ],
  "fr": [
    "Loblaw · Renseignements de clients",
    "Loblaw a annoncé un accès non autorisé à des coordonnées de clients. Le suivi du Commissariat en octobre concerne la même atteinte."
  ],
  "business": {
    "city": "Brampton",
    "province": "ON",
    "latitude": 43.6883334,
    "longitude": -79.7608333,
    "geo": "https://geonames.nrcan.gc.ca/search-place-names/unique?id=FALIF&wbdisable=true",
    "office": "https://dis-prod.assetful.loblaw.ca/content/dam/loblaw-companies-limited/creative-assets/loblaw-ca/investor-relations-reports/annual/2026/Loblaw%20AIF%202026%20Final%20Tagged%20for%20AODA%20purposes.pdf#page=5",
    "sector": "Retail",
    "reports": [
      [
        "Reuters",
        "https://www.reuters.com/sustainability/boards-policy-regulation/canadian-retailer-loblaw-investigates-data-breach-2026-03-10/"
      ],
      [
        "Office of the Privacy Commissioner of Canada",
        "https://www.priv.gc.ca/en/opc-news/news-and-announcements/2026/nr-c_261026/"
      ]
    ]
  },
  "aliases": [
    "https://www.loblaw.ca/fr/loblaw-notifies-customers-of-a-low-level-data-breach/"
  ]
}
,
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
    id:"abbatiello-202602",source:"Le Journal de Québec",reportedAt:"2026-02-18",incidentDate:"2026-02-17",
    url:"https://www.journaldequebec.com/2026/02/18/le-groupe-abbatiello-proprietaire-des-restaurants-salvatore-victime-dune-cyberattaque",
    en:["Groupe Abbatiello · Employee information","Le Journal de Québec reported that the restaurant group notified affected individuals after an attack involving personal information. The legal proceedings do not establish liability."],
    fr:["Groupe Abbatiello · Données du personnel","Selon Le Journal de Québec, le groupe de restauration a averti les personnes touchées après une cyberattaque impliquant des renseignements personnels. Une procédure judiciaire ne détermine pas la responsabilité."]
  },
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

// Keep identifiers in query strings (e.g. court docket numbers). Ignore only tracking parameters.
export function sourceKey(v:unknown){
  try {
    const u=new URL(String(v));
    const release=u.hostname==="www.priv.gc.ca" && u.pathname.match(/\/(nr-c_\d{6})\/?$/);
    if(release) return "opc:"+release[1];
    for(const k of [...u.searchParams.keys()]) if(/^(utm_|ref$|trk$|fbclid$|rssa$)/i.test(k)) u.searchParams.delete(k);
    u.searchParams.sort();
    return u.origin+u.pathname.replace(/\/+$/,"")+u.search;
  } catch {return "";}
}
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
  cutoff.setUTCMonth(cutoff.getUTCMonth()-12);
  cutoff.setUTCDate(Math.min(now.getUTCDate(),new Date(Date.UTC(cutoff.getUTCFullYear(),cutoff.getUTCMonth()+1,0)).getUTCDate()));
  cutoff.setUTCHours(0,0,0,0);
  const key=sourceKey;
  const result:Row[]=[];
  const seen=new Set<string>();
  for(const row of rows){
    if(row.category==="Canadian incident"){
      const key=sourceKey(row.url);
      const date=timestamp(row.publishedAt);
      if(!key || date>now.getTime() || (recent && date<cutoff.getTime()))continue;
      if(seen.has(key))continue;
      seen.add(key);
    }
    result.push(row);
  }
  for(const entry of cases){
    if(entry.reportedAt>now.toISOString().slice(0,10)) continue;
    const [title,summary]=entry[language];
    const urls=[entry.url,entry.chronology,...("business" in entry? [...(entry.aliases??[]),...entry.business.reports.map(r=>r[1])]:[])].filter(Boolean).map(key);
    const matches=(r:Row)=>r.category==="Canadian incident" && !!key(r.url) && urls.includes(key(r.url));
    const found=result.findIndex(matches);
    if(found>=0) for(let i=result.length-1;i>found;i--) if(matches(result[i])) result.splice(i,1);
    if(recent && entry.reportedAt<cutoff.toISOString().slice(0,10)){if(found>=0)result.splice(found,1);continue;}
    const original=found<0?{}:result[found];
    const item={...original,id:original.id??entry.id,source:entry.source,title,summary,url:entry.url,
      incidentDate:entry.incidentDate,detectedAt:entry.detectedAt,reportedAt:entry.reportedAt,publishedAt:entry.reportedAt,
      business:"business" in entry?entry.business:undefined,chronology:entry.chronology,category:"Canadian incident",region:"Canada",verification:"confirmed-incident"};
    if(found<0) result.push(item); else result[found]=item;
  }
  return result.sort(newestFirst);
}
