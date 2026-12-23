// Independent reference cases + refinement and conservation checks.
// Run via npm test after tests/check.cjs builds the application fixture.
const assert=require('node:assert/strict')
const lab=require('../dist/check.cjs')
const rigs=require('../src/rigs.json')
const {byKey,coords,thermalProfile,withFans,airField,pressureGrid,streams,heatStep}=lab
function near(actual,expected,tol){
 assert(Math.abs(actual-expected)<tol,actual+' vs '+expected+' ± '+tol)
}
// Straight channel, free-slip walls and equal/opposite fans. At steady
// state the symmetric end planes have p=0, |u|=sqrt(head/resistance).
// Vary aspect, spacing, sign, rpm and pressure loss independently.
for(let a=0;a<3;a++)for(const drive of [0,1,-1,.5])for(const R of [2,8]){
 const size=[8,7,6],d=[12,10,16],n=size[0]*size[1]*size[2]
 const g=pressureGrid(size,d,new Uint8Array(n))
 const head=8*drive*Math.abs(drive),target=Math.sign(head)*Math.sqrt(Math.abs(head)/R)
 for(let i=0;i<n;i++)for(let side=0;side<2;side++){
  const u=6*i+2*a+side
  if(g.adj[u]===i)g.ports.push({u,i,a,R,head:(side?1:-1)*head})
 }
 const stats=g.solve()
 near(stats.worstCell,0,1e-5)
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){
  near(g.v[k][i],k===a?target:0,1e-5)
  for(let side=0;side<2;side++){
   const u=6*i+2*k+side,t=g.adj[u]
   if(t!==i)assert.equal(g.F[u]+g.F[t*6+2*k+1-side],0)
   else if(k!==a)assert.equal(g.F[u],0)
  }
 }
}
console.log('24 analytic channel cases OK')
// Known mixtures at a junction. Deliberately no mixing with one inlet
// or with a weak contribution below the 20% display threshold.
for(const second of [0,.1,.3,.5]){
 const grid=pressureGrid([1,1,1],[10,10,10],new Uint8Array(1))
 const openings=[{axis:0,side:-1},{axis:1,side:-1},{axis:0,side:1}]
 for(const [k,u] of [0,2,1].entries()){
  grid.F[u]=[second-1,-second,1][k]*.001
  grid.ports.push({f:openings[k],i:0,u})
 }
 const result=lab.transportDyes({grid,mask:[0],pos:()=>[0,0,0],source:[0],heat:[.2],cardHeat:[.35],
  hot:[0],card:{},inlet:[],returnAir:[],openings,transfer:0})
 assert.equal(result.mixed.length,Number(second>=.2))
 if(result.mixed.length)near(result.mixed[0].share,second,1e-5)
}
const table=[]
for(const {ids,front,title} of rigs){
 const p=byKey(ids)
 if(p.cooler.aio)p.cooler={...p.cooler,front:!!front}
 const o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,null,null,p)
 const m=thermalProfile(p,o)
 const solve=(blocked=false,spacing,idle=false,model=m)=>{
  const f=airField(o,model,[],blocked,idle,spacing)
  const s=f.stats
  assert(s.intake>=0&&s.exhaust>=0&&Number.isFinite(s.gpu))
  near(s.imbalance,0,.001)
  assert(s.absoluteResidual<.05,'Continuity '+s.absoluteResidual+' m³/h')
  return f
 }
 const normal=solve(),limited=solve(true),fine=solve(false,o.compact?8:12),idle=solve(false,undefined,true)
 assert(limited.stats.intake<normal.stats.intake)
 assert(idle.stats.gpu<normal.stats.gpu)
 if(m.alternate)assert.equal(idle.stats.gpu,0)
 const temp=field=>heatStep({ambient:23,cpu:25,gpu:25},{...m,airStats:field.stats},90,.73,field.blocked)
 assert(temp(normal).ambient<temp(limited).ambient)
 const change=100*(fine.stats.intake/normal.stats.intake-1)
 assert(Math.abs(change)<6,'Mesh sensitivity '+title)
 table.push({title,normal:normal.stats.intake.toFixed(2),limited:limited.stats.intake.toFixed(2),fine:fine.stats.intake.toFixed(2),change:change.toFixed(1)+'%'})
 const flow=streams(o,m,[])
 for(const depth of [.12,.47,.65,.92]){
  flow.update(1,1,false,true,3,depth,54)
  const layer=flow.root.children.find(v=>v.geometry.attributes.arrow)
  assert(layer?.visible&&layer.geometry.attributes.arrow.count>100)
  const {position,arrow}=layer.geometry.attributes
  assert(position.array.every(Number.isFinite)&&arrow.array.every(Number.isFinite))
  for(let i=0;i<position.count;i+=2){
   const xyz=[0,1,2].map(a=>(position.array[3*i+a]+position.array[3*i+a+3])*.5)
   assert(!normal.solid(...xyz),'vector inside solid')
   const [x,y,z]=normal.sample(xyz)
   near(arrow.array[i*4+2],Math.hypot(x,y,z),.001)
  }
 }
 for(const axis of [0,1]){
  flow.update(1,1,false,true,3,.96,54,65,0,0,false,0,31,false,axis)
  const layer=flow.root.children.find(v=>v.geometry.attributes.arrow)
  layer.updateMatrixWorld()
  const {position,arrow}=layer.geometry.attributes
  assert(position.count>100)
  for(let j=0;j<position.count;j+=10){
   const p=new lab.T.Vector3().fromBufferAttribute(position,j)
   p.lerp(new lab.T.Vector3().fromBufferAttribute(position,j+1),.5).applyMatrix4(layer.matrixWorld)
   const q=p.toArray()
   near(q[axis],normal.low[axis]+(normal.high[axis]-normal.low[axis])*.96,.001)
   assert(!normal.solid(...q))
   near(arrow.array[j*4+2],Math.hypot(...normal.sample(q).slice(0,3)),.001)
  }
 }
 for(const restricted of [false,true]){
  const stats=flow.stats(restricted,false,1)
  for(const key of ['cpu','gpu','flow']){
   near(stats.paths[key].reduce((v,o)=>v+o.fraction,0),1,1e-6)
  }
  for(const channel of [0,1,2,3]){
   flow.update(1,1,restricted,true,4,.6,55,65,1,0,false,1,28,false,2,channel,-1,true,true)
   const [main,hidden]=flow.root.children.filter(m=>m.visible&&m.geometry.attributes.trail)
   assert(main&&hidden&&main.geometry===hidden.geometry)
   assert.equal(main.material.uniforms.channel.value,channel)
   assert.equal(flow.root.children.filter(v=>v.visible&&v.isPoints).length,Number(channel===1))
   assert(!flow.root.children.some(v=>v.visible&&v.geometry.attributes.arrow))
   if(channel)continue
   const geo=main.geometry,pts=geo.attributes.position,counts=geo.userData.counts
   assert(counts.cpu>0&&counts.gpu>0&&counts.inlet>0&&counts.exit>0)
   for(const item of Object.values(geo.attributes))assert(item.array.every(Number.isFinite))
   for(let i=0;i<pts.count;i+=2){
    const q=[pts.getX(i),pts.getY(i),pts.getZ(i)]
    if(q.every((v,a)=>v>=normal.low[a]&&v<=normal.high[a]))
     assert(!normal.solid(...q),title+' plume in solid at '+q)
   }
  }
 }
 flow.update(1,1,false,true,0,.5,55)
 assert(!flow.root.children.some(v=>v.visible&&(v.isPoints||v.geometry.attributes.trail)))
 flow.dispose()
 if(o.compact)continue
 const site=(side,exhaust,rpm)=>({axis:0,side,pos:[side>0?o.R:o.L,side>0?-39:o.U-83,15],size:120,installed:true,rpm,exhaust,face:side>0?'front':'rear'})
 const config=(rpm,rev)=>solve(false,undefined,false,withFans(m,[site(1,rev,rpm),site(-1,true,1100)],o))
 const faster=config(1800,false),slower=config(900,false),reverse=config(1800,true)
 assert(faster.stats.intake>slower.stats.intake)
 assert(faster.sample([o.R-7,-39,44])[0]<0)
 assert(reverse.sample([o.R-7,-39,44])[0]>0)
}
console.table(table)

// Average circumferential velocity on a ring behind a 120 mm fan.
// Reverse only the spin, leaving the same axial pressure law.
{
 const p=byKey(rigs[0].ids),o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,p.fan,null,p)
 for(const spin of [-1,0,1]){
  const sites=[{face:'front',axis:0,side:1,pos:[o.R-14,-63,0],spin,size:120,installed:true,rpm:1100,exhaust:false},
   {face:'rear',axis:0,side:-1,pos:[o.L+24,o.U-83,15],size:120,installed:true,rpm:1100,exhaust:true}]
  const f=airField(o,withFans(thermalProfile(p,o),sites,o),[],false)
  function ring(depth){
   let vt=0,axial=0
   for(let i=0;i<64;i++){
    const s=Math.sin(i*Math.PI/32),c=Math.cos(i*Math.PI/32)
    const [u,v,w]=f.sample([o.R-depth,-63+35*c,35*s])
    vt+=(w*c-v*s)/64;axial+=u/64
   }
   assert(axial<0)
   return vt
  }
  const nearFan=ring(18),far=ring(90)
  if(spin){
   assert(nearFan*spin>.25&&Math.abs(far)<Math.abs(nearFan))
  }else near(nearFan,0,.01)
  near(f.stats.imbalance,0,.001)
 }
}

// Validate the direct duct independently of exhaust through the case fans.
// The same I/O plate is horizontal in a tower and vertical in a sandwich case.
for(const rig of [rigs[0],rigs[2]])for(const kind of ['split','blower','open']){
 const ids=rig.ids.slice()
 if(kind!=='open')ids[5]=kind==='split'?'rtxdualrtx4060o8g':'d2aa8b7b7236ed9cb'
 const p=byKey(ids),o=coords(p.case,p.board,p.gpu,p.cooler,p.disk,null,null,p)
 const f=airField(o,thermalProfile(p,o),[],false,false,undefined,1,true)
 const {card,stats:s}=f,{center,slots}=card.rear,jets=lab.bracketJets(f)
 assert.equal(card.axis,rig===rigs[2]?2:1)
 near(s.imbalance,0,.001)
 assert(s.gpu>0)
 const fraction=s.paths.flow.find(row=>row.name==='Планка GPU')?.fraction||0
 near(fraction,s.gpuRear/s.exhaust,.001)
 if(kind==='open'){
  assert.equal(s.gpuRear,0)
  assert.equal(jets.length,0)
  continue
 }
 if(kind==='split')assert(s.gpuRear>0&&s.gpuRear<s.gpu)
 else near(s.gpuRear,s.gpu,.001)
 assert(jets.length>0)
 for(const {q,speed} of jets){
  assert(q[0]<o.L&&speed>0&&Number.isFinite(speed))
  const height=q[card.axis]-center[card.axis],lateral=q[card.edge]-center[card.edge]
  assert(height<0,'Exhaust must stay below the video connectors')
  assert(slots.some(slot=>{
   const t=(height-slot.y)/slot.h
   return Math.abs(t)<.5&&Math.abs(lateral-slot.x-slot.lean*t)<slot.width/2
  }),'Exhaust must start within the slot')
 }
}
