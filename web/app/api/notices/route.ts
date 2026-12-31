import { NextResponse } from "next/server";
export const revalidate=1800;

// Official news releases are discovery links only. Never infer an incident or a location from a headline.
export async function GET(){
  try{
    const response=await fetch("https://www.priv.gc.ca/en/rss/news/",{
      next:{revalidate:1800},signal:AbortSignal.timeout(6000),headers:{accept:"application/rss+xml, application/atom+xml, application/xml"}
    });
    if(!response.ok) throw Error();
    const xml=await response.text();
    const entries=[...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
    if(!entries.length) throw Error();
    const links=new Map<string,string>();
    for(const [, , block] of entries){
      const field=(name:string)=>(block.match(new RegExp("<"+name+"\\b[^>]*>([\\s\\S]*?)</"+name+">","i"))?.[1]??"")
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").replace(/&#39;|&apos;/g,"'").trim();
      const raw=field("link")||block.match(/<link\b[^>]*href=["']([^"']+)/i)?.[1];
      if(!raw) continue;
      try{
        const url=new URL(raw,"https://www.priv.gc.ca/");
        const title=field("title");
        if(url.origin==="https://www.priv.gc.ca" && !url.username && !url.password && url.pathname.startsWith("/en/opc-news/") && title)
          links.set(url.origin+url.pathname.replace(/\/+$/,""),title.slice(0,240));
      }catch{continue;}
    }
    if(!links.size) throw Error();
    return NextResponse.json({notices:Array.from(links,([url,title])=>({url,title})).slice(0,12)});
  }catch{return NextResponse.json({notices:[]},{status:503});}
}
