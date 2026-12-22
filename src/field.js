// Coarse finite-volume teaching model. Velocities have relative units.
// The 3-D pressure solve redirects fan jets around obstructions. The field
// only changes with the assembly or intake restriction, not with every frame.
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const sq=x=>x*x
export function airField(o,m,fans,blocked){
 const {R,L,U,B,Z,slot,cx,cy,compact}=o
 const bottom=compact?B+5:B+(o.hasDeck?18:99),back=compact?-Z+3:o.back+4
 const low=[L,bottom,back],high=[R,U,Z-3]
 const step=compact?10:15
 const size=low.map((v,i)=>clamp(Math.round((high[i]-v)/step),6,40))
 const [nx,ny,nz]=size,delta=size.map((n,i)=>(high[i]-low[i])/n)
 const [dx,dy,dz]=delta,plane=nx*ny,n=plane*nz
 const arr=()=>new Float32Array(n),v=[arr(),arr(),arr()],heat=arr(),source=arr(),mask=arr(),pressure=arr(),div=arr()
 const dirs=[-1,1,-nx,nx,-plane,plane]
 const links=new Int32Array(n*6).fill(-1)
 const inlets=[],outlets=[]
 // Positive face is the high-coordinate wall. Radiator fans share
 // one aperture with the grille, even with push/pull mounting.
 function vent(axis,side,xyz,r,exhaust=false,passive=false){
  const center=xyz.slice()
  center[axis]=side>0?high[axis]:low[axis]
  const group=exhaust?outlets:inlets
  if(!group.some(f=>f.axis===axis&&f.side===side&&Math.hypot(...f.center.map((p,i)=>p-center[i]))<r*.65))
   group.push({axis,side,center,r,exhaust,passive})
 }
 for(const f of fans){
  const [x,y,z]=f.pos
  if(f.key==='radiator'){
   if(m.front)vent(0,1,f.pos,f.r)
   else vent(1,1,f.pos,f.r,true)
  }else if(f.key==='case'||f.key==='fan'){
   if(f.axis===1&&y>U-65)vent(1,1,f.pos,f.r,true)
   else if(f.axis===1&&y<bottom+65)vent(1,-1,f.pos,f.r)
   else if(f.axis===2&&x>cx+70)vent(2,-1,f.pos,f.r)
   else if(x<L+64)vent(0,-1,f.pos,f.r,true)
   else if(x>R-78&&!m.front)vent(0,1,f.pos,f.r)
  }
 }
 if(compact){
  vent(2,1,[cx,cy,0],45);vent(2,-1,[o.gpu[0]-30,o.gpu[1],0],49)
  vent(2,-1,[o.gpu[0]+64,o.gpu[1],0],46)
 }
 if(!inlets.length){
  for(const y of [.22,.55,.82])vent(m.restriction<1?2:0,1,[R-42,bottom+(U-bottom)*y,18],46,false,true)
 }
 if(!outlets.length)vent(1,1,[cx,0,9],62,true,true)
 if(!compact&&!m.exhaust)vent(0,-1,[L,U-80,15],53,true,true)
 const openings=[...inlets,...outlets]
 const radial=(a,b,c,r)=>Math.exp(-(a*a+b*b+c*c)/(r*r))
 const [gx,gy,gz]=o.gpu,[px,py,pz]=o.psu
 const [pd,pw,ph]=o.psuSize
 function solid(x,y,z){
  if(compact){
   if(Math.abs(z)<4&&y<U-48)return true
   if(Math.abs(x-px)<pw*.5&&Math.abs(y-py)<pd*.5&&Math.abs(z-pz)<ph*.5)return true
   return Math.abs(x-gx)<o.len*.5&&Math.abs(y-gy)<o.gHeight*.5&&z<gz+14&&z>gz+16-o.gDepth
  }
  if(Math.abs(x-gx)<o.len*.5&&y<gy+16&&y>gy+16-o.gDepth&&Math.abs(z-gz)<o.gHeight*.5)return true
  if(Math.abs(x-px)<pd*.5&&Math.abs(y-py)<ph*.5&&Math.abs(z-pz)<pw*.5)return true
  if(Math.abs(x-o.ram[0])<13&&Math.abs(y-o.ram[1])<64&&z<o.back+42)return true
  return m.water&&Math.abs(x-cx)<33&&Math.abs(y-cy)<33&&z<o.cooler[2]+43
 }
 for(let k=0,i=0;k<nz;k++)for(let j=0;j<ny;j++)for(let h=0;h<nx;h++,i++){
  const x=L+dx*(h+.5),y=bottom+dy*(j+.5),z=back+dz*(k+.5)
  if(solid(x,y,z)){mask[i]=1;continue}
  const q=[x,y,z],axial=blocked?.14:m.restriction
  const card=compact?radial((x-gx)*.52,y-gy,z+46,44):radial((x-gx)*.44,y-slot+o.gDepth*.5,(z-o.gpu[2]-o.gHeight*.33)*.63,54)
  const tower=radial(x-cx,y-cy,(z-o.cooler[2]-72)*.72,64)
  const rad=m.water?Math.exp(-sq((m.front?x-o.radiator[0]:y-o.radiator[1])/37)-sq((z-o.radiator[2])/69)-sq((m.front?y-o.radiator[1]:x-o.radiator[0])/(o.h.mm*.54))):0
  source[i]=.174*card+(m.water?.21*rad:.14*tower)
  v[0][i]=-(m.water||compact?0:.68*tower)
  v[1][i]=.36*card+.17*tower+.053
  v[2][i]=compact?0:.52*card
  for(const f of openings){
   const a=f.axis,b=(a+1)%3,c=(a+2)%3,t=Math.abs(q[a]-f.center[a])
   const rb=q[b]-f.center[b],rc=q[c]-f.center[c],r=f.r+t*.22
   const amp=(f.passive?.38:1.52)*(f.exhaust?(blocked?.43:1):axial)
   const s=amp*Math.exp(-((sq(rb)+sq(rc))/sq(r*.91)+t/(f.exhaust?69:126)))
   v[a][i]+=s*f.side*(f.exhaust?1:-1)
   v[b][i]-=s*rc*.34/r;v[c][i]+=s*rb*.34/r
  }
  if(blocked){
   // Stalled inlet produces a short return loop in the warm compartment.
   const d=radial(x-R+93,y-cy+42,z-20,92)
   v[0][i]-=(y-cy+42)*d*.012;v[1][i]+=(x-R+93)*d*.012
  }
  for(let u=0;u<6;u++){
   const a=u>>1,sign=u%2?1:-1
   if([h,j,k][a]!== (sign<0?0:size[a]-1))links[i*6+u]=i+dirs[u]
   else if(openings.some(f=>f.axis===a&&f.side===sign&&sq(q[(a+1)%3]-f.center[(a+1)%3])+sq(q[(a+2)%3]-f.center[(a+2)%3])<sq(f.r)))links[i*6+u]=-2
  }
 }
 const count=arr()
 for(let i=0;i<n;i++)if(!mask[i]){
  for(let u=0;u<6;u++){
   const t=links[i*6+u],a=u>>1
   if(t>=0&&mask[t])links[i*6+u]=-1
   else if(t!==-1){
    count[i]++
    div[i]+=(u%2?1:-1)*(v[a][i]+(t<0?v[a][i]:v[a][t]))*.5
   }
  }
 }
 // Open faces have zero reference pressure. Walls have zero normal flux.
 for(let iter=0;iter<48;iter++)for(let i=0;i<n;i++)if(count[i]){
  let sum=0
  for(let u=0;u<6;u++){
   const t=links[i*6+u]
   if(t>=0)sum+=pressure[t]
  }
  pressure[i]+=1.48*((sum-div[i])/count[i]-pressure[i])
 }
 for(let i=0;i<n;i++)if(count[i])for(let a=0;a<3;a++){
  const l=links[i*6+a*2],r=links[i*6+a*2+1]
  const p=t=>t===-1?pressure[i]:t===-2?0:pressure[t]
  v[a][i]-=(p(r)-p(l))*.5
  if(l===-1&&v[a][i]<0||r===-1&&v[a][i]>0)v[a][i]=0
 }
 // Upwind advection of a normalized heat tracer, not a measured temperature.
 for(let it=0;it<24;it++)for(let j=0;j<n;j++){
  const i=it%2?j:n-1-j
  if(!count[i])continue
  let mixed=0,sum=0
  for(let u=0;u<6;u++){
   const t=links[i*6+u]
   if(t===-1)continue
   const w=Math.max(0,v[u>>1][i]*(u%2?-1:1))+.032
   mixed+=t<0?0:w*heat[t];sum+=w
  }
  heat[i]=Math.min(1,(mixed+source[i])/(sum+.012+source[i]))
 }
 function sample(q){
  const pos=q.map((x,a)=>clamp((x-low[a])/delta[a]-.5,0,size[a]-1.00001))
  const [x,y,z]=pos.map(Math.floor),i=x+y*nx+z*plane
  const a=pos[0]-x,b=pos[1]-y,c=pos[2]-z
  let vx=0,vy=0,vz=0,h=0,total=0
  for(let u=0;u<8;u++){
   const t=i+(u&1)+(u&2?nx:0)+(u&4?plane:0)
   if(mask[t])continue
   const w=(u&1?a:1-a)*(u&2?b:1-b)*(u&4?c:1-c)
   vx+=v[0][t]*w;vy+=v[1][t]*w;vz+=v[2][t]*w;h+=heat[t]*w;total+=w
  }
  return [vx,vy,vz,h/(total||1)]
 }
 return {sample,solid,inlets,outlets,low,high,blocked}
}
