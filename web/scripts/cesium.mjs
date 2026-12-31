// Serve the pinned distribution and its workers locally, including Natural Earth II.
import {cpSync,mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const root=dirname(createRequire(import.meta.url).resolve("cesium/package.json"));
const out="public/cw-cesium";
mkdirSync(out,{recursive:true});
for(const file of ["Cesium.js","Workers","Assets","Widgets","ThirdParty"]){
  cpSync(join(root,"Build/Cesium",file),join(out,file),{recursive:true});
}
cpSync(join(root,"LICENSE.md"),join(out,"LICENSE.md"));
