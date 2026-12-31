import {NextRequest,NextResponse} from "next/server";
import {readRegional} from "../intake";

const regions:Record<string,string>={CA:"Canada",AB:"Alberta",BC:"British Columbia",MB:"Manitoba",NB:"New Brunswick",NL:"Newfoundland and Labrador",NS:"Nova Scotia",NT:"Northwest Territories",NU:"Nunavut",ON:"Ontario",PE:"Prince Edward Island",QC:"Québec",SK:"Saskatchewan",YT:"Yukon"};
export async function GET(request:NextRequest){
  const code=request.nextUrl.searchParams.get("region")||"CA";
  if(!Object.hasOwn(regions,code))return NextResponse.json({articles:[]},{status:400});
  const results=await Promise.allSettled(["en","fr"].map(async lang=>{
    const topic=lang==="fr"?"cyberattaque OR rançongiciel OR \"fuite de données\"":"cyberattack OR ransomware OR \"data breach\"";
    const location=lang==="fr"?({BC:"Colombie-Britannique",NB:"Nouveau-Brunswick",NL:"Terre-Neuve-et-Labrador",NS:"Nouvelle-Écosse",NT:"Territoires du Nord-Ouest",PE:"Île-du-Prince-Édouard"} as Record<string,string>)[code]||regions[code]:regions[code];
    const params=new URLSearchParams({q:'"'+location+'" ('+topic+') when:90d',hl:lang+"-CA",gl:"CA",ceid:"CA:"+lang});
    const r=await fetch("https://news.google.com/rss/search?"+params,{next:{revalidate:1800},signal:AbortSignal.timeout(6500),redirect:"error"});
    if(!r.ok)throw Error();
    return readRegional(await r.text());
  }));
  const articles=new Map<string,ReturnType<typeof readRegional>[number]>();
  for(const result of results)if(result.status==="fulfilled")for(const a of result.value)articles.set(a.key,a);
  const connected=results.filter(r=>r.status==="fulfilled").length;
  return NextResponse.json({region:code,connected,articles:[...articles.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,15)},{status:connected?200:503});
}
