type Lang="en"|"fr";
type Notice={title:string;url:string;date:string;id:string;lang:Lang};
const feed=(lang:Lang,kind:string)=>"https://www.priv.gc.ca/"+lang+"/rss/"+kind+"/";
function field(block:string,name:string){
  const value=block.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+name+">","i"))?.[1]??"";
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g,"")
    .replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#8217;/g,"’").replace(/\s+/g," ").trim();
}
export function readNotices(xml:string,lang:Lang,now=Date.now()){
  const notices:Notice[]=[];
  for(const [, ,block] of xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
    const raw=field(block,"link")||block.match(/<link\b[^>]*href=["']([^"']+)/i)?.[1];
    if(!raw)continue;
    try {
      const url=new URL(raw,"https://www.priv.gc.ca/");
      const title=field(block,"title");
      const validPath=lang==="en"?/^\/en\/(opc-news|opc-actions-and-decisions)\//:/^\/fr\/(nouvelles-du-commissariat|mesures-et-decisions-prises-par-le-commissariat)\//;
      if(url.origin!=="https://www.priv.gc.ca"||url.username||url.password||!validPath.test(url.pathname)||!title)continue;
      const slug=url.pathname.split("/").filter(Boolean).pop()!;
      const release=slug.match(/^nr-c_(\d{2})(\d{2})(\d{2})$/);
      const day=release?"20"+release[1]+"-"+release[2]+"-"+release[3]:"";
      const ms=Date.parse(day||field(block,"pubDate")||field(block,"published")||field(block,"updated"));
      if(ms>now)continue;
      const date=Number.isFinite(ms)?new Date(ms).toISOString().slice(0,10):"";
      if(day && date!==day)continue;
      notices.push({id:release?slug:url.pathname,title:title.slice(0,350),url:url.origin+url.pathname,date,lang});
    }catch{continue;}
  }
  return notices;
}
export function bilingual(rows:Notice[],lang:Lang){
  const unique=new Map<string,Notice>();
  for(const n of rows) if(!unique.has(n.id)||n.lang===lang)unique.set(n.id,n);
  return [...unique.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
async function collect(lang:Lang,kind:string){
  try {
    const response=await fetch(feed(lang,kind),{redirect:"error",next:{revalidate:1800},signal:AbortSignal.timeout(6500),headers:{accept:"application/rss+xml, application/atom+xml, application/xml"}});
    if(!response.ok)throw Error();
    const xml=await response.text();
    const rows=readNotices(xml,lang);
    return {lang,kind,rows,available:rows.length>0};
  }catch{return {lang,kind,rows:[],available:false};}
}
export async function intake(lang:Lang,full=false){
  const sources=await Promise.all((["en","fr"] as const).flatMap(l=>(full?["news","pipeda"]:["news"]).map(kind=>collect(l,kind))));
  const all=sources.flatMap(s=>s.rows);
  const notices=bilingual(all,lang);
  return {notices,sources:sources.map(({lang,kind,available,rows})=>({lang,kind,available,count:rows.length})),all};
}

// Only explicit, dated federal breach investigations qualify. General guidance,
// dispositions, allegations, headlines from other publishers and location guesses never qualify.
export function officialReports(all:Notice[],lang:Lang,now=Date.now()){
  const results=[];
  for(const en of bilingual(all,"en")){
    if(en.lang!=="en" || !/^nr-c_\d{6}$/.test(en.id) || !en.date || Date.parse(en.date)>now)continue;
    if(!en.url.endsWith("/"+en.id+"/") && !en.url.endsWith("/"+en.id))continue;
    if(!en.url.includes("/opc-news/news-and-announcements/"+en.date.slice(0,4)+"/"))continue;
    const name=en.title.match(/^(?:News release: )?Privacy Commissioner of Canada to investigate (?:a )?data breach (?:at|involving) ([^?!:]{2,95})$/i)?.[1];
    if(!name||/possible|alleged|potential|suspected|claims?|rumou?r|reportedly|unconfirmed|update|may have/i.test(name))continue;
    const fr=all.find(n=>n.lang==="fr"&&n.id===en.id&&n.date===en.date);
    if(!fr || !/enquêt|enquet/i.test(fr.title)||!/atteinte|fuite|violation/i.test(fr.title)
        || /possibl|présum|potentiel|soupçon/i.test(fr.title))continue;
    const n=lang==="fr"?fr:en;
    results.push({id:"opc-"+en.id,source:"Commissariat • OPC",title:n.title,url:n.url,
      summary:lang==="fr"?"Le Commissariat a annoncé une enquête. La date est celle du communiqué.":"The federal Privacy Commissioner announced an investigation. The date is the announcement date.",
      category:"Canadian incident",verification:"confirmed-incident",region:"Canada",incidentDate:null,reportedAt:n.date,publishedAt:n.date});
  }
  return results;
}

// Discovery only. A matching news item never writes an incident, pin or corroboration vote.
const publishers=["cbc.ca","radio-canada.ca","ctvnews.ca","globalnews.ca","citynews.ca","reuters.com","ledevoir.com","lapresse.ca","journaldemontreal.com","journaldequebec.com","tvanouvelles.ca","theglobeandmail.com","aptnnews.ca","cabinradio.ca","nunatsiaq.com","yukon-news.com","thecanadianpressnews.ca","canada.ca","quebec.ca","priv.gc.ca","ici.radio-canada.ca","noovo.info","montrealgazette.com","thestar.com","thetelegram.com","sootoday.com","winnipegfreepress.com","vancouversun.com","calgaryherald.com","edmontonjournal.com","saskatoonstarphoenix.com"];
export function readRegional(xml:string,now=Date.now()){
  if(!/<channel\b/i.test(xml))throw Error("No news channel");
  const articles=[];
  for(const [,block] of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)){
    try{
      const link=new URL(field(block,"link"));
      const origin=new URL(block.match(/<source\b[^>]*url=["']([^"']+)/i)?.[1]||"");
      if(link.origin!=="https://news.google.com"||!link.pathname.startsWith("/rss/articles/")||link.username||link.password)continue;
      if(!publishers.some(host=>origin.hostname===host||origin.hostname.endsWith("."+host)))continue;
      const title=field(block,"title"),ms=Date.parse(field(block,"pubDate"));
      if(!Number.isFinite(ms)||ms>now||now-ms>90*86400000||!/cyber.?attack|cyberattaque|ransomware|data breach|rançongiciel|fuite de données/i.test(title))continue;
      if(/claim|alleg|allég|revendiqu|présum|rumou?r|rumeur|suspect|\?/i.test(title))continue;
      const key=title.split(" - ")[0].normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g,"");
      if(key) articles.push({key,title:title.slice(0,250),date:new Date(ms).toISOString().slice(0,10),url:link.href});
    }catch{continue;}
  }
  return articles;
}
