"use client";

import {useEffect,useRef,useState,type RefObject} from "react";
import type {CesiumWidget,ImageryLayer} from "cesium";
import {mountEarth,type CityPin} from "./earth";
// Natural Earth 1:50m admin_1_states_provinces_lines, Canada only, public domain.
import borders from "./provinces.json";

type Engine=typeof import("cesium");
type Layer="earth"|"satellite"|"streets";
const base="/cw-cesium/";
let pending:Promise<Engine>|undefined;
function load(){
  if(pending)return pending;
  const w=window as Window & {Cesium?:Engine;CESIUM_BASE_URL?:string};
  w.CESIUM_BASE_URL=base;
  if(!document.querySelector("link[data-earth]")){
    const css=document.createElement("link");
    css.rel="stylesheet";css.href=base+"Widgets/widgets.css";css.dataset.earth="true";
    document.head.append(css);
  }
  pending=new Promise<Engine>((resolve,reject)=>{
    if(w.Cesium){resolve(w.Cesium);return;}
    const script=document.createElement("script");
    script.src=base+"Cesium.js";
    script.onload=()=>w.Cesium?resolve(w.Cesium):reject(Error("Missing engine"));
    script.onerror=()=>{script.remove();reject(Error("Load failed"));};
    document.head.append(script);
  }).catch(e=>{pending=undefined;throw e;});
  return pending;
}

type Props={host:RefObject<HTMLDivElement|null>;pins:CityPin[];fr:boolean;
  choose:(id:string)=>void;onZoom:(n:number)=>void;onLimit:(n:number)=>void};
const home=10300000,min=4500;
export default function CesiumGlobe({host,pins,fr,choose,onZoom,onLimit}:Props){
  const sceneHost=useRef<HTMLDivElement>(null);
  const fallback=useRef<HTMLCanvasElement>(null);
  const markers=useRef<HTMLDivElement>(null);
  const latest=useRef({pins,choose});
  const [mode,setMode]=useState<"loading"|"ready"|"basic">("loading");
  const [layer,setLayer]=useState<Layer>("earth");
  const [offline,setOffline]=useState(false);
  const [attempt,retry]=useState(0);
  useEffect(()=>{latest.current={pins,choose};},[pins,choose]);
  useEffect(()=>{
    const node=host.current!;
    let disposed=false,widget:CesiumWidget|undefined,observer:ResizeObserver|undefined;
    let extra:ImageryLayer|undefined;
    const cleanup:Array<()=>void>=[];
    const fail=()=>{if(!disposed)setMode("basic");};
    if(mode==="basic"){
      onLimit(12);onZoom(1);
      const c=fallback.current!;
      const stop=mountEarth(c,()=>latest.current.pins,id=>latest.current.choose(id),onZoom);
      const relay=(e:Event)=>c.dispatchEvent(new CustomEvent("globe-control",{detail:(e as CustomEvent).detail}));
      node.addEventListener("globe-control",relay);
      return ()=>{node.removeEventListener("globe-control",relay);stop();};
    }
    const timer=setTimeout(fail,20000);
    load().then(C=>{
      if(disposed)return;
      const natural=new C.UrlTemplateImageryProvider({
        url:base+"Assets/Textures/NaturalEarthII/{z}/{x}/{reverseY}.jpg",
        tilingScheme:new C.GeographicTilingScheme(),maximumLevel:2,credit:"Natural Earth"
      });
      const earth=new C.CesiumWidget(sceneHost.current!,{
        baseLayer:new C.ImageryLayer(natural),scene3DOnly:true,skyBox:false,
        requestRenderMode:true,maximumRenderTimeChange:Infinity,showRenderLoopErrors:false,
        targetFrameRate:36,msaaSamples:1,orderIndependentTranslucency:false
      });
      widget=earth;
      const {scene,camera,canvas}=earth;
      scene.backgroundColor=C.Color.fromCssColorString("#040e1c");
      scene.globe.baseColor=C.Color.fromCssColorString("#123454");
      scene.globe.enableLighting=false;
      scene.globe.showGroundAtmosphere=true;
      scene.globe.maximumScreenSpaceError=2.4;
      const controller=scene.screenSpaceCameraController;
      controller.minimumZoomDistance=min;
      controller.maximumZoomDistance=home;
      controller.enableTilt=false;controller.enableLook=false;
      controller.inertiaZoom=.45;
      canvas.tabIndex=0;
      canvas.setAttribute("aria-label",node.getAttribute("aria-label")||"Globe");
      canvas.addEventListener("webglcontextlost",fail);
      cleanup.push(()=>canvas.removeEventListener("webglcontextlost",fail),scene.renderError.addEventListener(fail));
      const lines=scene.primitives.add(new C.PolylineCollection());
      const material=C.Material.fromType("Color",{color:C.Color.fromCssColorString("#a5f3fc").withAlpha(.8)});
      for(const line of borders) lines.add({positions:C.Cartesian3.fromDegreesArray(line.flat()),width:1.3,material});
      function go(x:number,y:number,height:number,animate=false){
        camera.cancelFlight();
        const view={destination:C.Cartesian3.fromDegrees(x,y,Math.min(home,Math.max(min,height))),
          orientation:{heading:0,pitch:-Math.PI/2,roll:0}};
        if(animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches)camera.flyTo({...view,duration:1.1});
        else camera.setView(view);
        scene.requestRender();
      }
      function changeLayer(value:Layer){
        if(extra){scene.imageryLayers.remove(extra);extra=undefined;}
        setLayer(value);setOffline(false);
        if(value!=="earth"){
          const satellite=value==="satellite";
          const provider=new C.UrlTemplateImageryProvider({
            url:satellite?"https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg":"https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            maximumLevel:satellite?8:19,
            credit:satellite?"NASA GIBS Blue Marble":"© OpenStreetMap contributors"
          });
          const added=scene.imageryLayers.addImageryProvider(provider);
          extra=added;
          let failures=0;
          provider.errorEvent.addEventListener(()=>{
            if(disposed||extra!==added||++failures<2)return;
            queueMicrotask(()=>{if(!disposed&&extra===added){changeLayer("earth");setOffline(true);}});
          });
        }
        scene.requestRender();
      }
      const control=(e:Event)=>{
        const action=(e as CustomEvent).detail;
        if(action==="reset")go(-96,55,home);
        else if(typeof action==="number"){
          const p=camera.positionCartographic;
          go(C.Math.toDegrees(p.longitude),C.Math.toDegrees(p.latitude),p.height/action);
        }else if(typeof action==="string")changeLayer(action as Layer);
        else if(action?.id)go(action.longitude,action.latitude,85000,true);
        scene.requestRender();
      };
      // Handle pinches across both the canvas and the HTML marker buttons.
      controller.zoomEventTypes=[C.CameraEventType.RIGHT_DRAG,C.CameraEventType.WHEEL];
      let span=0;
      const pinch=(e:TouchEvent)=>{
        if(e.touches.length!==2){span=0;return;}
        const [a,b]=Array.from(e.touches);
        const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
        if(e.cancelable)e.preventDefault();
        if(span>0&&distance>0&&e.type==="touchmove")
          control(new CustomEvent("globe-control",{detail:distance/span}));
        span=distance;
      };
      for(const type of ["touchstart","touchmove","touchend","touchcancel"] as const){
        node.addEventListener(type,pinch,{passive:false});
        cleanup.push(()=>node.removeEventListener(type,pinch));
      }
      const keys=(e:KeyboardEvent)=>{
        if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","0","Home","=","+","-"].includes(e.key))return;
        e.preventDefault();
        if(e.key.startsWith("Arrow")){
          const p=camera.positionCartographic,d=Math.min(10,p.height/400000);
          go(C.Math.toDegrees(p.longitude)+(e.key==="ArrowLeft"?-d:e.key==="ArrowRight"?d:0),
            C.Math.clamp(C.Math.toDegrees(p.latitude)+(e.key==="ArrowUp"?d:e.key==="ArrowDown"?-d:0),-89,89),p.height);
        }else control(new CustomEvent("globe-control",{detail:e.key==="Home"||e.key==="0"?"reset":e.key==="-"?1/1.5:1.5}));
      };
      node.addEventListener("globe-control",control);canvas.addEventListener("keydown",keys);
      cleanup.push(()=>node.removeEventListener("globe-control",control),()=>canvas.removeEventListener("keydown",keys));
      go(-96,55,home);
      let first=true;
      onLimit(home/min);
      cleanup.push(scene.postRender.addEventListener(()=>{
        if(disposed)return;
        if(first){first=false;clearTimeout(timer);setMode("ready");}
        const h=camera.positionCartographic.height;
        onZoom(Math.round(home/Math.max(h,min)*100)/100);
        if(lines.show!==(h>250000)){lines.show=h>250000;scene.requestRender();}
        const used:{x:number;y:number}[]=[];
        const width=canvas.clientWidth,height=canvas.clientHeight;
        latest.current.pins.forEach((p,i)=>{
          const el=markers.current?.children[i] as HTMLElement|undefined;
          if(!el)return;
          const point=C.Cartesian3.fromDegrees(p.longitude,p.latitude);
          const normal=C.Ellipsoid.WGS84.geodeticSurfaceNormal(point);
          const toEye=C.Cartesian3.subtract(camera.positionWC,point,new C.Cartesian3());
          const screen=C.SceneTransforms.worldToWindowCoordinates(scene,point);
          if(!screen||C.Cartesian3.dot(normal,toEye)<=0||screen.x<0||screen.x>width||screen.y<0||screen.y>height){
            el.style.display="none";return;
          }
          const {x,y}=screen;
          let dx=0,dy=0;
          place:for(const radius of [32,53,78,100,125]){
            for(let n=0;n<16;n++){
              const angle=(p.longitude<-77?.75:-.25)*Math.PI+n*Math.PI/8;
              const tx=x+Math.cos(angle)*radius,ty=y+Math.sin(angle)*radius;
              if(tx<22||tx>width-22||ty<22||ty>height-45||used.some(o=>Math.hypot(o.x-tx,o.y-ty)<43))continue;
              dx=tx-x;dy=ty-y;break place;
            }
          }
          used.push({x:x+dx,y:y+dy});
          el.style.display="block";el.style.transform="translate("+x+"px,"+y+"px)";
          const stem=el.firstElementChild as HTMLElement,btn=el.lastElementChild as HTMLElement;
          stem.style.width=Math.hypot(dx,dy)+"px";stem.style.transform="rotate("+Math.atan2(dy,dx)+"rad)";
          btn.style.transform="translate("+dx+"px,"+dy+"px)";
        });
      }));
      observer=new ResizeObserver(()=>{earth.resize();scene.requestRender();});
      observer.observe(node);
      scene.requestRender();
    }).catch(fail);
    return ()=>{
      disposed=true;clearTimeout(timer);observer?.disconnect();
      cleanup.forEach(fn=>fn());
      if(widget&&!widget.isDestroyed())widget.destroy();
      sceneHost.current?.replaceChildren();
    };
  },[host,onLimit,onZoom,mode==="basic",attempt]);
  const command=(detail?:unknown)=>host.current?.dispatchEvent(new CustomEvent("globe-control",{detail}));
  useEffect(()=>{host.current?.dispatchEvent(new CustomEvent("globe-control"));},[pins,host]);
  const label=fr?"Globe interactif. Flèches pour tourner et plus ou moins pour zoomer.":"Interactive globe. Use arrow keys to rotate and plus or minus to zoom.";
  return <>
    <div className="cw-orbit" ref={host} aria-label={label}>
      <div ref={sceneHost} className="cw-world" hidden={mode==="basic"}/>
      {mode==="basic"?<canvas ref={fallback} tabIndex={0} aria-label={label}/>:<div ref={markers} className="cw-flags">
        {pins.map(p=><div key={p.id}><i/><button aria-label={p.id+" · "+p.count} title={p.id} onClick={()=>{choose(p.id);command(p);}}>{p.count}</button></div>)}
      </div>}
      {mode==="loading"&&<div className="cw-cesium-status">{fr?"Chargement du globe…":"Loading CesiumJS…"}</div>}
    </div>
    {mode==="ready"&&<div className="cw-earth-controls cw-layers">
      {(["earth","satellite","streets"] as const).map((l,i)=><button key={l} aria-pressed={l===layer} onClick={()=>command(l)}>{(fr?["Terre","Satellite","Rues"]:["Earth","Satellite","Streets"])[i]}</button>)}
      <small>{layer==="streets"?<a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>:layer==="satellite"?"NASA GIBS · Blue Marble":"CesiumJS · Natural Earth"}</small>
    </div>}
    {offline&&<small role="status">{fr?"Couche indisponible. Fond local rétabli.":"Layer unavailable. Restored the local map."}</small>}
    {mode==="basic"&&<small>{fr?"Globe simplifié":"Basic globe"} · <button onClick={()=>{setMode("loading");setLayer("earth");setOffline(false);retry(v=>v+1);}}>{fr?"Réessayer la 3D":"Retry 3D"}</button></small>}
  </>;
}
