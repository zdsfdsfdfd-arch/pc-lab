const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),file=path.join(root,'dist','check.cjs')
fs.mkdirSync(path.dirname(file),{recursive:true})
require('esbuild').buildSync({
 stdin:{resolveDir:path.join(root,'src'),contents:[
 "export * from './parts.js'", "export * from './grouping.js'", "export * from './casekit.js'",
 "export * from './practice.js'", "export * from './model.js'", "export * as T from 'three'"
 ].join('\n')},bundle:true,platform:'node',outfile:file
})
const {catalog,rowOf,filterRows,sortProducts,modelGroups,byKey,defaultSet,check,practice,design,caseTools,coords,T}=require(file)
const rows=Object.values(catalog).flat().map(rowOf)
const defaults={q:'',quality:'',sort:'ready'}
const ready=filterRows(rows,{...defaults,quality:'ready'})
const simple=filterRows(rows,{...defaults,quality:'simple'})
assert(ready.length>0&&simple.length>0)
assert.equal(ready.length+simple.length,rows.length)
assert.equal(new Set([...ready,...simple].map(r=>r.a.id)).size,rows.length)
assert(ready.every(r=>r.ready));assert(simple.every(r=>!r.ready))
for(const sort of ['ready','simple']){
 const ranked=sortProducts(rows,sort,[])
 assert(ranked.slice(0,sort==='ready'?ready.length:simple.length).every(x=>x.ready===(sort==='ready')))
}
const search=filterRows(ready,{...defaults,q:'A4H2O'})
const groups=modelGroups(search,defaults,[])
assert.equal(groups.length,1);assert.equal(groups[0].items.length,2)
const p={...byKey(defaultSet),case:groups[0].sample.a}
const errors=check(p)
for(const part of ['psu','board','cooler'])assert(errors.some(e=>e.a===part))
const selected=(type,id)=>catalog[type].find(a=>a.id===id)
const fit={...p,board:selected('board','d17897afd15d3d9cb'),psu:selected('psu','d07ca613393da2ff4'),cooler:selected('cooler','d259e3edff8c9d582')}
assert(fit.board?.itx&&fit.psu&&fit.cooler?.mm===240)
assert.deepEqual(check(fit),[])
assert(check({...fit,cooler:{...fit.cooler,front:true}}).some(e=>e.a==='cooler'))
const steps=practice(fit)
assert(steps.find(s=>s.part==='mbfix').points.length===4)
assert(steps.some(s=>s.part==='gpu'&&s.compact))
assert(steps.some(s=>s.part==='paste'))
for(const step of steps)if(step.point)assert(step.point.every(Number.isFinite))
const objects={group:(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}}
for(const f of ['box','mesh','circ','plane','torus','screw','glass','label','light','tex','vent'])objects[f]=()=>{}
const kit=caseTools(objects)
let count=0
for(const a of catalog.case){
 const o=coords(a),d=design(a),root=new T.Group()
 assert([o.W,o.H,o.D].every(n=>Number.isFinite(n)&&n>0))
 kit.io(root,o,d,0,0,true)
 const ports=root.userData.strips.flatMap(r=>r.ports)
 if(o.compact)assert.deepEqual(ports.map(e=>e.key),['power','typec','mic','audio','usb'])
 assert(ports.some(e=>e.key==='power'),a.name)
 for(const port of ports){
  const [x,y,z]=port.point.map(Math.abs)
  assert(x<o.R+13&&y<o.U+9&&z<o.Z+12,a.name)
 }
 count+=ports.filter(p=>p.key==='power').length
}
console.log({items:rows.length,ready:ready.length,schematic:simple.length,cases:catalog.case.length,powerButtons:count})
