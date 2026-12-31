// Natural Earth public domain 1:110m land outlines, rounded to tenths of degrees.
// https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson
import rings from "./land.json";

export type CityPin={id:string; latitude:number;longitude:number;count:number};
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
export function mountEarth(canvas: HTMLCanvasElement, getPins:()=>CityPin[], select:(id:string)=>void, onZoom:(zoom:number)=>void) {
  const ctx = canvas.getContext("2d")!;
  const land = makeLand();
  let lon=-96,lat=53,zoom=1,frame=0;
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
    const r=Math.min(w,h)*.447*zoom, cx=w/2, cy=h/2;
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
    const size=Math.max(1.1,Math.min(8,r*.0125));
    ctx.fillStyle="#73e7dd";
    for(const point of land) {
      const [x,y,z]=project(point);
      if(z<=0) continue;
      ctx.globalAlpha=.28+.69*z;
      ctx.fillRect(x-size/2,y-size/2,size,size);
    }
    ctx.globalAlpha=1; hits=[];
    const labels:{x:number;y:number}[]=[];
    for (const p of getPins()) {
      const [x,y,z]=project(xyz(p.longitude,p.latitude));
      if(z<=0 || x<0 || x>w || y<0 || y>h) continue;
      // Offset labels, keeping the leader anchored to the true city coordinate.
      let bx=x,by=y;
      const start=p.longitude < -77 ? Math.PI*.75 : -Math.PI*.25;
      // Let close cities fan out without moving their geographic anchors.
      search: for(const radius of [33,55,79,104]){
        for(let step=0;step<16;step++){
          const theta=start+step*Math.PI/8;
          const tx=x+Math.cos(theta)*radius,ty=y+Math.sin(theta)*radius;
          if(tx<16||ty<16||tx>w-16||ty>h-16)continue;
          if(labels.every(q=>Math.hypot(q.x-tx,q.y-ty)>34)){bx=tx;by=ty;break search;}
        }
      }
      labels.push({x:bx,y:by});
      hits.push({x:bx,y:by,id:p.id},{x,y,id:p.id});
      ctx.strokeStyle="#ffcc82";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(bx,by);ctx.stroke();
      circle(x,y,3);ctx.fillStyle="#ffd086";ctx.fill();
      circle(bx,by,13);ctx.fillStyle="#ffbf62";ctx.fill();ctx.strokeStyle="#fff2ce";ctx.stroke();
      ctx.fillStyle="#071829";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 14px sans-serif";
      ctx.fillText(String(p.count),bx,by+1);
    }
  }
  function draw(){ if(!frame) frame=requestAnimationFrame(paint); }
  function turn(x:number,y:number){lon=(lon+x)%360; lat=Math.max(-90,Math.min(90,lat+y));draw();}
  const pointers=new Map<number,{x:number;y:number}>();
  let tap:{x:number;y:number}|null=null;
  function distance(){
    const [a,b]=Array.from(pointers.values());
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  function scale(value:number){
    zoom=Math.max(1,Math.min(12,value));
    onZoom(zoom);
    draw();
  }
  function reset(){lon=-96;lat=53;scale(1);}
  function control(event:Event){
    draw();
    const action=(event as CustomEvent).detail;
    if(action==="reset") reset();
    else if(typeof action==="number") scale(zoom*action);
    else if(action && Number.isFinite(action.latitude) && Number.isFinite(action.longitude)){
      lon=action.longitude;lat=action.latitude;scale(Math.max(zoom,5));
    }
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0 || pointers.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    const point={x:e.clientX,y:e.clientY};
    pointers.set(e.pointerId,point);
    tap=pointers.size===1?point:null;
  };
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId);
    if(!last) return;
    const before=pointers.size===2?distance():0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){
      if(before>1) scale(zoom*distance()/before);
      return;
    }
    if(tap && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<5) return;
    tap=null;
    const speed=125/Math.min(canvas.clientWidth,canvas.clientHeight)/zoom;
    turn((last.x-e.clientX)*speed/Math.max(.28,Math.cos(lat*rad)),(e.clientY-last.y)*speed);
  };
  canvas.onpointerup=e=>{
    if(!pointers.delete(e.pointerId)) return;
    if(tap && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<6){
      const box=canvas.getBoundingClientRect();
      const distanceTo=(p:typeof hits[number])=>Math.hypot(p.x+box.left-e.clientX,p.y+box.top-e.clientY);
      const hit=hits.slice().sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
      if(hit && distanceTo(hit)<21) select(hit.id);
    }
    tap=null;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{pointers.delete(e.pointerId);tap=null;};
  function wheel(e:WheelEvent){
    if(e.ctrlKey || e.metaKey) return;
    if((zoom===1 && e.deltaY>0)||(zoom===12 && e.deltaY<0)) return;
    e.preventDefault();
    scale(zoom*Math.exp(Math.max(-.45,Math.min(.45,-e.deltaY*(e.deltaMode===0?.0025:.07)))));
  }
  canvas.addEventListener("wheel",wheel,{passive:false});
  canvas.addEventListener("globe-control",control);
  canvas.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","+","=","-","0"].includes(e.key)) return;
    e.preventDefault();
    if(e.key==="Home"||e.key==="0") reset();
    else if(["+","=","-"].includes(e.key)) scale(zoom*(e.key==="-"?1/1.5:1.5));
    else turn((e.key==="ArrowLeft"?-12:e.key==="ArrowRight"?12:0)/zoom,(e.key==="ArrowUp"?10:e.key==="ArrowDown"?-10:0)/zoom);
  };
  const resize=new ResizeObserver(draw);
  resize.observe(canvas);
  draw();
  return ()=>{
    resize.disconnect(); cancelAnimationFrame(frame);
    canvas.removeEventListener("globe-control",control);
    canvas.removeEventListener("wheel",wheel);
    canvas.onpointerdown=null; canvas.onpointermove=null; canvas.onpointerup=null; canvas.onpointercancel=null;
    canvas.onlostpointercapture=null;canvas.onkeydown=null;
  };
}
