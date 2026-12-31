// Natural Earth public domain 1:110m land outlines, rounded to tenths of degrees.
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson
import rings from "./land.json";

export type RecordPin = {
  id: string; latitude: number; longitude: number; title: string;
  locationRole: string; location: string; incidentDate: string; publishedAt: string;
  evidence: { name: string; url: string; evidence: string }[];
};
export function publicLink(url: string) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password;
  } catch { return false; }
}
// Only consume the server's independently corroborated /api/incidents response.
export function eligible(p: RecordPin) {
  return p?.locationRole === "victim" && !!p.id && typeof p.title === "string"
    && Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90
    && Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180
    && Array.isArray(p.evidence)
    && p.evidence.some(e => e?.evidence === "location_confirmation" && publicLink(e.url))
    && new Set(p.evidence.filter(e => e?.evidence === "incident_confirmation" && publicLink(e.url)).map(e => e.url)).size >= 2;
}

const rad = Math.PI / 180;
function xyz(lon: number, lat: number) {
  return [Math.cos(lat*rad)*Math.cos(lon*rad), Math.cos(lat*rad)*Math.sin(lon*rad), Math.sin(lat*rad)];
}
function makeLand() {
  const mask = document.createElement("canvas");
  mask.width = 1440;
  mask.height = 720;
  const ctx = mask.getContext("2d")!;
  for (const ring of rings) {
    ctx.beginPath();
    for (const [x,y] of ring) ctx.lineTo(720+x*.4,360-y*.4);
    ctx.fill();
  }
  const pixels = ctx.getImageData(0,0,1440,720).data;
  const points: number[][] = [];
  for(let lat=-89;lat<90;lat+=1.05) {
    for(let lon=-180;lon<180;lon+=1.05/Math.cos(lat*rad)) {
      if(pixels[4*(Math.floor(360-4*lat)*1440+Math.floor(720+4*lon))+3]>125)
        points.push(xyz(lon,lat));
    }
  }
  return points;
}
export function mountEarth(canvas: HTMLCanvasElement, pins: RecordPin[], select: (id:string)=>void) {
  const ctx = canvas.getContext("2d")!;
  const land = makeLand();
  let lon=-96,lat=53,frame=0;
  let hits: {x:number;y:number;id:string}[]=[];
  function paint() {
    frame=0;
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio || 1);
    if(!w || !h) return;
    if(canvas.width!==Math.round(w*d) || canvas.height!==Math.round(h*d)) {
      canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
    }
    ctx.setTransform(d,0,0,d,0,0);
    ctx.clearRect(0,0,w,h);
    const r=Math.min(w,h)*.447, cx=w/2, cy=h/2;
    const a=Math.cos(lon*rad),b=Math.sin(lon*rad),s=Math.sin(lat*rad),c=Math.cos(lat*rad);
    function project([x,y,z]:number[]) {
      const t=x*a+y*b;
      return [cx+r*(y*a-x*b),cy-r*(z*c-t*s),z*s+t*c];
    }
    function circle(x:number,y:number,size:number) {
      ctx.beginPath(); ctx.arc(x,y,size,0,2*Math.PI);
    }
    const sea=ctx.createRadialGradient(cx-r*.32,cy-r*.42,0,cx,cy,r);
    sea.addColorStop(0,"#144b68"); sea.addColorStop(.86,"#051930"); sea.addColorStop(1,"#116281");
    circle(cx,cy,r); ctx.shadowColor="#18adf9";ctx.shadowBlur=23;ctx.fillStyle=sea;ctx.fill();
    ctx.shadowBlur=0;ctx.strokeStyle="#5bcdee";ctx.stroke();
    ctx.strokeStyle="rgba(117,200,226,.19)";ctx.lineWidth=.7;
    for (let n=-180;n<180;n+=20) {
      for(const meridian of [true,false]) {
        if(!meridian && Math.abs(n)>90) continue;
        ctx.beginPath();
        let visible=false;
        for(let i=-180;i<=180;i+=2) {
          if(meridian && Math.abs(i)>90) continue;
          const [x,y,z]=project(meridian?xyz(n,i):xyz(i,n));
          if(z>=0) { if(visible) ctx.lineTo(x,y); else ctx.moveTo(x,y); }
          visible=z>=0;
        }
        ctx.stroke();
      }
    }
    const size=Math.max(1.1,r*.0125);
    ctx.fillStyle="#73e7dd";
    for(const point of land) {
      const [x,y,z]=project(point);
      if(z<=0) continue;
      ctx.globalAlpha=.28+.69*z;
      ctx.fillRect(x-size/2,y-size/2,size,size);
    }
    ctx.globalAlpha=1; hits=[];
    for (const p of pins) {
      const [x,y,z]=project(xyz(p.longitude,p.latitude));
      if(z<=0) continue;
      hits.push({x,y,id:p.id});
      circle(x,y,9);ctx.fillStyle="#ffae4266";ctx.fill();
      circle(x,y,5);ctx.fillStyle="#ffb347";ctx.fill();ctx.strokeStyle="white";ctx.stroke();
    }
  }
  function draw(){ if(!frame) frame=requestAnimationFrame(paint); }
  function turn(x:number,y:number){lon=(lon+x)%360; lat=Math.max(-90,Math.min(90,lat+y));draw();}
  let start: {x:number;y:number;lon:number;lat:number;id:number}|null=null;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    start={x:e.clientX,y:e.clientY,lon,lat,id:e.pointerId};
  };
  canvas.onpointermove=e=>{
    if(!start || e.pointerId!==start.id) return;
    turn(start.lon-lon+(start.x-e.clientX)*.42,start.lat-lat+(e.clientY-start.y)*.42);
  };
  canvas.onpointerup=e=>{
    if(!start || e.pointerId!==start.id) return;
    if(Math.hypot(start.x-e.clientX,start.y-e.clientY)<6) {
      const box=canvas.getBoundingClientRect();
      const hit=hits.find(p=>Math.hypot(p.x+box.left-e.clientX,p.y+box.top-e.clientY)<15);
      if(hit) select(hit.id);
    }
    start=null;
  };
  canvas.onpointercancel=()=>{start=null;};
  function reset(){lon=-96;lat=53;draw();}
  canvas.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home"].includes(e.key)) return;
    e.preventDefault();
    if(e.key==="Home") reset();
    else turn(e.key==="ArrowLeft"?-12:e.key==="ArrowRight"?12:0,e.key==="ArrowUp"?10:e.key==="ArrowDown"?-10:0);
  };
  const resize=new ResizeObserver(draw);
  resize.observe(canvas);
  window.addEventListener("cw-globe-reset",reset);
  draw();
  return ()=>{
    resize.disconnect(); cancelAnimationFrame(frame);
    window.removeEventListener("cw-globe-reset",reset);
    canvas.onpointerdown=null; canvas.onpointermove=null; canvas.onpointerup=null; canvas.onpointercancel=null;
    canvas.onkeydown=null;
  };
}
