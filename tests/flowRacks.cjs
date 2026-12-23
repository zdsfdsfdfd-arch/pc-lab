// Use the same Three.js mounting geometry, rotor centres, fan defaults
// and free grilles as the live UI. No renderer or DNS access required.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const path=require('node:path')
const entry=String.raw`
import {make,coords,dispose} from './model'
import {byKey} from './parts'
import {caseRack} from './fanRack'
import {thermalProfile,withFans} from './thermal'
import {airField} from './field'
import {plumeGeometry} from './plumes'
import {Vector3} from 'three'
import rigs from './rigs.json'
window.check=()=>{
 const rows=[]
 for(const {title,ids,front} of rigs){
  const p=byKey(ids)
  if(p.cooler.aio)p.cooler={...p.cooler,front:!!front}
  const o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,p.fan,null,p)
  o.installed=true
  const g={}
  for(const k of ['case','gpu','fan','radiator']){
   if(!p[k]&&!(k==='radiator'&&p.cooler.aio))continue
   const a=g[k]=make(k,p[k],o,0,k==='case')
   if(o[k])a.position.set(...o[k])
   a.updateMatrixWorld(true)
  }
  const fans=[]
  g.gpu.traverse(mesh=>{
   if(mesh.userData.rotor)fans.push({key:'gpu',pos:mesh.getWorldPosition(new Vector3()).toArray(),r:Math.min(85,Math.abs(mesh.getWorldScale(new Vector3()).x)*55)})
  })
  const {sites}=caseRack(g,o,p)
  const run=(blocked,spacing,slots=sites)=>{
   const profile=withFans(thermalProfile(p,o),slots,o)
   const field=airField(o,profile,fans,blocked,false,spacing,.84,true)
   const {intake,imbalance,absoluteResidual,gpu}=field.stats
   if(!(imbalance<.001&&absoluteResidual<.05&&intake>=0&&gpu>0))
    throw Error(title+' continuity or card flow '+JSON.stringify(field.stats))
   if(field.stats.intakes.length<2&&field.stats.mixed>0)throw Error('Mixing without two inlets')
   for(const marker of field.tracers.mixed){
    if(marker.id===marker.other||marker.share<.2-1e-6||marker.share>.501)throw Error('Invalid marker')
   }
   if(!spacing){
    const trails=plumeGeometry(field)
    const counts=trails.userData.counts
    if(!counts.cpu||!counts.gpu)throw Error(title+' no cooling path')
    if(!slots.some(s=>s.installed&&s.powered&&s.rpm&&!s.exhaust)&&counts.spin)throw Error('Spurious rotation')
    trails.dispose()
   }
   return intake
  }
  const normal=run(false),restricted=run(true),fine=run(false,o.compact?8:12)
  const change=(fine/normal-1)*100
  if(!(restricted<normal&&Math.abs(change)<6))throw Error(title+' '+JSON.stringify({normal,restricted,fine}))
  const reversed=run(false,undefined,sites.map(s=>({...s,exhaust:!s.exhaust})))
  const stopped=run(false,undefined,sites.map(s=>({...s,powered:false})))
  if(!(normal>stopped))throw Error(title+' stopped fans')
  rows.push({title,normal,restricted,fine,change,reversed,stopped})
  for(const a of Object.values(g))dispose(a)
 }
 return rows
}
`
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage()
  await page.addScriptTag({content:buildSync({stdin:{contents:entry,resolveDir:path.resolve(__dirname,'../src')},bundle:true,write:false}).outputFiles[0].text})
  const rows=await page.evaluate(()=>window.check())
  console.table(rows.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='number'?v.toFixed(2):v]))))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
