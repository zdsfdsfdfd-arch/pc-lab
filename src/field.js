import {transportDyes} from './airDyes'
import {pressureGrid} from './pressure'

const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const sq=x=>x*x
// The impellers are recessed behind the shroud. Project their world-space
// centres onto its intake face, and return heated air at the exposed fin edge.
// In a sandwich case the same cooler faces the opposite side panel.
function cardDucts(o,m,fans){
 const {gpu:[x,y,z],compact,gDepth:d,gHeight:h,L}=o
 const axis=compact?2:1,edge=compact?1:2
 const face=o.gpu[axis]+16-d
 const rotors=fans.filter(f=>f.key==='gpu')
 const intake=m.gpuFans.offsets.map((offset,i)=>{
  const rotor=rotors[i],center=rotor?.pos.slice()||[x+offset,y,z]
  center[axis]=face
  return {axis,center,r:rotor?.r||m.gpuFans.diameter*.48,spin:m.alternate&&i%2?-1:1}
 })
 const outlets=(intake.length?intake:[{center:[x,y,z],r:o.len*.35}]).map(f=>{
  const center=f.center.slice()
  center[axis]=face+d*.60
  center[edge]+=h/2
  return {axis:edge,center,r:f.r,width:Math.max(9,d*.35)}
 })
 const grille=m.grille
 const rearShare=grille?.rearShare||0
 const center=[L,y,z]
 center[axis]=face+d/2
 center[edge]+=2+((grille?.span||h)-h)/2
 const rear={axis:0,center,slots:grille?.slots||[],side:-1}
 if(m.blower)outlets.splice(0,outlets.length,rear)
 if(m.split){
  // Horizontal fin channels connect the rear grille and the far end.
  const end=[x+o.len/2,y,z]
  end[axis]=face+d*.6
  outlets.splice(0,outlets.length,{axis:0,center:end,r:h*.43,width:d*.32,end:true})
 }
 // Only cards with a vented backplate and a short PCB have a straight
 // flow-through path. In a sandwich chassis the divider is behind the card.
 const pass=m.gpuFans.bypass
 if(pass&&!compact)outlets.push({axis,center:[x+pass.x,y+16,z],r:pass.r,width:pass.r,through:true})
 return {axis,edge,face,intake,outlets,blower:m.blower,rear,rearShare}
}
export function airField(o,m,fans,blocked,idleGPU=false,spacing,duty=1,paint=false){
 const {R,L,U,B,Z,cx,cy,compact}=o
 const card=cardDucts(o,m,fans)
 card.stopped=idleGPU&&m.alternate
 if(card.stopped)card.intake=[]
 const fanDrive=idleGPU?.32:duty
 const bottom=compact?B+5:B+(o.hasDeck?18:99),back=compact?-Z:o.back+4
 const low=[L,bottom,back],high=[R,U,Z-3]
 const step=spacing||(compact?10:15)
 const size=low.map((v,i)=>clamp(Math.round((high[i]-v)/step),6,54))
 const [nx,ny,nz]=size,delta=size.map((n,i)=>(high[i]-low[i])/n)
 const [dx,dy,dz]=delta,plane=nx*ny,n=plane*nz
 const arr=()=>new Float32Array(n),heat=arr(),source=arr(),mask=arr(),cardHeat=arr(),hot=arr()
 const openings=[]
 function vent(axis,side,xyz,r,exhaust=false,passive=false,drive=1,radiator=false,spin=side){
  const center=xyz.slice()
  center[axis]=side>0?high[axis]:low[axis]
  if(openings.some(f=>f.axis===axis&&f.side===side&&Math.hypot(...f.center.map((p,i)=>p-center[i]))<r*.65))return
  openings.push({axis,side,center,r,exhaust,passive,drive:passive?0:drive,radiator,spin,net:0})
 }
 if(m.apertures)for(const f of m.apertures)vent(f.axis,f.side,f.pos,f.r,f.exhaust,!f.drive,f.drive,f.radiator,f.spin)
 else if(m.vents)for(const f of m.vents)vent(f.axis,f.side,f.pos,f.r,f.exhaust,!f.drive,f.drive,f.radiator,f.spin)
 else for(const f of fans){
  const [x,y]=f.pos
  if(f.key==='radiator')vent(m.front?0:1,1,f.pos,f.r,!m.front,false,1.27,true)
  else if(f.key==='case'||f.key==='fan'){
   if(f.axis===1)vent(1,y>bottom+65?1:-1,f.pos,f.r,y>bottom+65)
   else if(f.axis===2)vent(2,-1,f.pos,f.r)
   else if(x<L+64)vent(0,-1,f.pos,f.r,true)
   else if(x>R-78&&!m.front)vent(0,1,f.pos,f.r)
  }
 }
 // Geometry-only previews don't have a rack. Infer stock vents only there.
 if(!m.vents&&!openings.length){
  if(m.water)for(let j=0;j<m.sections;j++){
   const pos=o.radiator.slice()
   pos[m.front?1:0]+=(j-(m.sections-1)/2)*120
   vent(m.front?0:1,1,pos,55,!m.front,false,1.27,true)
  }
  if(!compact&&!m.front)for(let j=0;j<m.intake;j++)vent(0,1,[R,(j-(m.intake-1)/2)*120,10],55)
  if(m.exhaust)vent(0,-1,[L,U-83,12],55,true)
 }
 if(compact){
  vent(2,1,[cx,cy,0],61,false,true)
  const offsets=m.gpuFans.offsets
  for(const offset of offsets.length?offsets:[0])vent(2,-1,[o.gpu[0]+offset,o.gpu[1],0],m.gpuFans.diameter*.53,false,true)
 }
 // Perforated expansion covers and panel leakage are passive, bidirectional.
 vent(0,-1,[L,Math.max(bottom+25,o.gpu[1]-o.gDepth-24),compact?-Z/2:16],compact?17:25,true,true)
 const [gx,gy,gz]=o.gpu,[px,py,pz]=o.psu
 const [pd,pw,ph]=o.psuSize
 const psu=m.psu?{compact,center:o.psu,size:compact?[pw,pd,ph]:[pd,ph,pw],grille:m.psu.grille,
  r:(Math.min(m.psu.fan,pd-9,pw-10)-4)*.48,
  intake:compact?[px,py,pz+ph/2]:[px,py-ph/2,pz],
  exhaust:compact?[px-m.psu.grille.offset,py-pd/2,pz]:[px-pd/2,py,pz+m.psu.grille.offset]}:null
 function solid(x,y,z){
  if(compact){
   if(Math.abs(z)<4&&y<U-48)return true
   if(Math.abs(x-px)<pw*.5&&Math.abs(y-py)<pd*.5&&Math.abs(z-pz)<ph*.5)return true
   if(Math.abs(x-gx)<o.len*.5&&Math.abs(y-gy)<o.gHeight*.5&&z<gz+16&&z>card.face)return true
   if(z<o.back)return false
  }else{
   if(Math.abs(x-gx)<o.len*.5&&y<gy+16&&y>card.face&&Math.abs(z-gz)<o.gHeight*.5)return true
   if(Math.abs(x-px)<pd*.5&&Math.abs(y-py)<ph*.5&&Math.abs(z-pz)<pw*.5)return true
  }
  if(Math.abs(x-o.ram[0])<13&&Math.abs(y-o.ram[1])<64&&z<o.back+42)return true
  return m.water&&Math.abs(x-cx)<33&&Math.abs(y-cy)<33&&z<o.cooler[2]+43
 }
 const pos=i=>[L+dx*(i%nx+.5),bottom+dy*(Math.floor(i/nx)%ny+.5),back+dz*(Math.floor(i/plane)+.5)]
 for(let i=0;i<n;i++){
  const q=pos(i)
  // Retain a flow layer for a card closer to the intake than half a cell.
  if(compact&&i<plane)q[2]=Math.min(q[2],(back+card.face)*.5)
  if(solid(...q)||compact&&q[1]<U-48&&Math.abs(q[2])<=dz*.5+.001)mask[i]=1
 }
 const grid=pressureGrid(size,delta,mask)
 const {F,adj,area,ports,drag,jump,v}=grid
 const inlet=[],returnAir=[]
 const {axis,edge}=card
 for(let i=0;i<n;i++)if(!mask[i]){
  const q=pos(i),[x,y,z]=q
  const tower=!m.water&&Math.abs(y-cy)<60&&Math.abs(z-o.cooler[2]-71)<56
  for(let a=0;a<3;a++){
   const u=i*6+2*a+1
   // Axial fan + porous fin stack on the air cooler. Free convection
   // and the detailed blades are not resolved on this grid.
   if(tower&&Math.abs(x+dx/2-cx)<40){
    drag[u]=(a?21:3)*delta[a]/80
    if(a===0&&x<=cx+24&&x+dx>cx+24)jump[u]=-4.2
    source[i]=.23
   }
   if(m.water&&Math.abs((m.front?x:y)-o.radiator[m.front?0:1])<25&&
    Math.abs(z-o.radiator[2])<64&&Math.abs((m.front?y:x)-o.radiator[m.front?1:0])<o.h.mm*.5)source[i]=.28
   const side=Math.abs(q[a]-low[a])<delta[a]? -1:Math.abs(q[a]-high[a])<delta[a]?1:0
   if(!side)continue
   const b=(a+1)%3,c=(a+2)%3
   for(const f of openings){
    if(f.axis!==a||f.side!==side)continue
    // Integrate the annular area on partially covered boundary faces.
    // Counting whole cells biases the fan capacity when the mesh shifts.
    const rb=q[b]-f.center[b],rc=q[c]-f.center[c]
    if(Math.hypot(rb,rc)>f.r+Math.hypot(delta[b],delta[c])*.5)continue
    let open=0
    for(let j=0;j<6;j++)for(let k=0;k<6;k++){
     const rr=(sq(rb+delta[b]*(j-2.5)/6)+sq(rc+delta[c]*(k-2.5)/6))/sq(f.r)
     if(rr<1&&(f.passive||rr>=.086))open++
    }
    if(!open)continue
    const fraction=open/36
    // Representative 120 mm endpoints (NF-A12x25 PWM, 2000 rpm).
    // Geometric similarity: Q0 ~ rpm D³, p0 ~ (rpm D)².
    const tip=f.drive*.55*f.r/55.2
    const head=(f.exhaust?1:-1)*2.34*9.80665*tip**2
    const free=102.1/3600/(Math.PI*.0552**2*(1-.086))*tip
    const loss=(f.radiator?4.7:1.25)/(a===0&&side>0?m.restriction**2:1)
    const R=loss+(free?Math.abs(head)/free**2:f.passive?1:0)
    // Inlet swirl boundary, v_t = c * omega cross r. The transferred
    // rotation fractions are estimates; a radiator straightens the jet.
    // No upstream spin is imposed on exhausts or passive grilles.
    const ratio=m.swirlRatio??(f.radiator?.06:.18)
    const omega=f.exhaust?0:f.spin*ratio*2*Math.PI*1100*f.drive/60000
    ports.push({i,a,u:u-Number(side<0),head,R,blocked,f,fraction,t1:-omega*rc,t2:omega*rb})
    break
   }
  }
  // GPU cooler is a paired boundary on the solid card, with prescribed
  // suction and an equal discharge through fins / backplate. Blowers
  // instead send that same amount straight to the room.
  const face=6*i+2*axis+1
  if(adj[face]===i&&q[axis]<card.face+delta[axis]*.5&&q[axis]>card.face-delta[axis]*1.5){
   for(const f of card.intake){
    const rad=sq((x-f.center[0])/f.r)+sq((q[edge]-f.center[edge])/f.r)
    if(rad<1)inlet.push({i,u:face,w:(1-.91*Math.exp(-rad/.09))*area[axis]})
   }
  }
  if(!card.blower)for(const f of card.outlets){
   const a=f.axis,u=i*6+2*a,b=f.through?edge:axis
   if(adj[u]!==i||Math.abs(q[a]-f.center[a]-delta[a]*.5)>delta[a])continue
   const across=f.end?edge:0
   const width=sq((q[across]-f.center[across])/f.r)+sq((q[b]-f.center[b])/f.width)
   if(width>1.5)continue
   returnAir.push({i,u,w:Math.exp(-width)*area[a]})
   hot[i]=1
  }
 }
 const sum=b=>b.reduce((s,d)=>s+d.w,0)
 const inArea=sum(inlet),outArea=sum(returnAir)
 const transfer=fanDrive*Math.min(inArea*1.05,card.rearShare===1?Infinity:outArea*2.9/(1-card.rearShare))
 const rearFlux=transfer*card.rearShare
 for(const {u,w} of inlet)F[u]+=transfer*w/inArea
 for(const {u,w} of returnAir)F[u]-=(transfer-rearFlux)*w/outArea
 const stats=grid.solve()
 let intake=0,exhaust=rearFlux
 for(const {u,f} of ports){
  f.net+=F[u]
  intake+=Math.max(0,-F[u]);exhaust+=Math.max(0,F[u])
 }
 const inlets=[],outlets=[]
 for(const f of openings)if(Math.abs(f.net)>1e-7){
  f.exhaust=f.net>0
  f.drive=Math.abs(f.net)/(Math.PI*sq(f.r/1000))
  ;(f.exhaust?outlets:inlets).push(f)
 }
 Object.assign(stats,{intake:intake*3600,exhaust:exhaust*3600,gpu:transfer*3600,gpuRear:rearFlux*3600,
  imbalance:Math.abs(intake-exhaust)*3600,size,delta})
 // Upwind transport of normalized heat tracers, separate from the
 // lumped temperature model. Walls neither generate nor remove tracer.
 for(let it=0;it<32;it++)for(let j=0;j<n;j++){
  const i=it%2?j:n-1-j
  if(mask[i])continue
  let h=0,g=0,den=0
  for(let u=0;u<6;u++){
   const k=6*i+u,t=adj[k]
   if(t===i&&F[k]===0)continue
   const w=Math.max(0,-F[k])/area[u>>1]+(t===i?0:.013)
   if(t!==i){h+=w*heat[t];g+=w*cardHeat[t]}
   else if(hot[i]&&F[k]<0)g+=w
   den+=w
  }
  const gpuSource=hot[i]?(transfer?1.65:.08):0
  den+=.005+source[i]+gpuSource
  heat[i]=(h+source[i])/den
  cardHeat[i]=(g+gpuSource)/den
 }
 const tracers=paint?transportDyes({grid,mask,pos,heat,cardHeat,source,hot,openings,card,transfer,inlet,returnAir}):null
 if(tracers){
  stats.paths=tracers.paths
  stats.mixed=tracers.mixed.length
  stats.intakes=tracers.intakes.map(({id,name,colour,flux})=>({id,name,colour,rate:flux*3600}))
 }
 function sample(q,colour=false){
  const pos=q.map((x,a)=>clamp((x-low[a])/delta[a]-.5,0,size[a]-1.00001))
  const [x,y,z]=pos.map(Math.floor),i=x+y*nx+z*plane
  const a=pos[0]-x,b=pos[1]-y,c=pos[2]-z
  let vx=0,vy=0,vz=0,h=0,g=0,total=0,red=0,green=0,blue=0
  for(let u=0;u<8;u++){
   const t=i+(u&1)+(u&2?nx:0)+(u&4?plane:0)
   if(mask[t])continue
   const w=(u&1?a:1-a)*(u&2?b:1-b)*(u&4?c:1-c)
   vx+=v[0][t]*w;vy+=v[1][t]*w;vz+=v[2][t]*w;h+=heat[t]*w;g+=cardHeat[t]*w;total+=w
   if(colour&&tracers){red+=tracers.dyes[3*t]*w;green+=tracers.dyes[3*t+1]*w;blue+=tracers.dyes[3*t+2]*w}
  }
  total||=1
  const result=[vx/total,vy/total,vz/total,h/total,g/total]
  if(colour)result.push(red/total,green/total,blue/total)
  return result
 }
 return {sample,solid,inlets,outlets,low,high,blocked,card,psu,stats,tracers}
}

// Sample only the free area of the actual slanted slots. The local
// horizontal axis maps to world Y in a sandwich chassis and Z in ATX.
export function bracketJets({card,stats}){
 if(!stats.gpuRear||!card.rear.slots.length)return []
 const {slots,center}=card.rear
 const area=slots.reduce((sum,f)=>sum+f.width*f.h,0)
 const speed=stats.gpuRear/3600/(area*1e-6)
 const jets=[]
 for(const f of slots)for(const t of [-.3,0,.3]){
  const q=center.slice()
  q[0]-=2
  q[card.edge]+=f.x+f.lean*t
  q[card.axis]+=f.y+f.h*t
  jets.push({q,speed})
 }
 return jets
}
