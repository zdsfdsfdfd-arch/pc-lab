import * as T from 'three'
import {bracketJets} from './field'

// Integrate paths in all three dimensions. Only the short extensions into
// the room are schematic. The in-case wake uses the projected velocity.
const tau=2*Math.PI
const length=v=>Math.hypot(v[0],v[1],v[2])
const shift=(q,v,d)=>[q[0]+v[0]*d,q[1]+v[1]*d,q[2]+v[2]*d]
const cold=[.13,.74,1]
export function plumeGeometry(field){
 const {low,high,solid,sample,tracers,card,outlets}=field
 const step=Math.min(...field.stats.delta)*.245
 const inside=q=>q.every((v,k)=>v>=low[k]&&v<=high[k])
 const fluid=q=>inside(q)&&!solid(...q)
 const points=[],normal=[],track=[],ink=[],origin=[],indices=[]
 const counts={inlet:0,cpu:0,gpu:0,exit:0,spin:0}
 function point(q){
  const v=sample(q,true)
  return {q,v,speed:length(v),h:v[3],g:v[4],rgb:v.slice(5)}
 }
 function follow(start,sign=1,limit=266){
  const line=[]
  let q=start
  for(let i=0;i<limit&&fluid(q);i++){
   const p=point(q)
   if(p.speed<.018)break
   line.push(p)
   const m=shift(q,p.v,sign*step*.5/p.speed)
   const v=sample(m)
   let next=shift(q,v,step*sign/Math.max(.018,length(v)))
   if(!inside(next))break
   if(!fluid(m)||!fluid(next)){
    // Remove penetration introduced by interpolation at a voxel corner.
    // Stop if a tangential continuation would have to enter a component.
    let dist=step*.18,slide
    for(let a=0;a<3;a++){
     const t=next.slice();t[a]=q[a]
     if(!fluid(t)||!fluid(shift(q,t.map((x,k)=>x-q[k]),.5)))continue
     const d=Math.hypot(...t.map((x,k)=>x-q[k]))
     if(d>dist){dist=d;slide=t}
    }
    if(!slide)break
    next=slide
   }
   if(i>12&&Math.hypot(...next.map((x,k)=>x-line[i-12].q[k]))<step*1.6)break
   q=next
  }
  return line
 }
 function extend(line,f,enter){
  if(!line.length)return
  const a=f.axis,p=enter?line[0]:line.at(-1)
  const tail=[]
  const len=enter?(field.blocked?18:51):68
  for(let j=1;j<=12;j++){
   const t=j/12
   const q=p.q.map((x,k)=>k===a?f.center[k]+f.side*len*t:x+(x-f.center[k])*t*t*(enter?.34:.25))
   tail.push({...p,q,speed:p.speed*(1-t*.37),h:enter?0:p.h,g:enter?0:p.g})
  }
  if(enter)line.unshift(...tail.reverse())
  else line.push(...tail)
 }
 function escape(line){
  const p=line.at(-1)
  if(!p)return
  for(const f of outlets){
   const a=f.axis,b=(a+1)%3,c=(a+2)%3
   if(Math.abs(p.q[a]-f.center[a])>step*1.3||p.v[a]*f.side<.02)continue
   if(Math.hypot(p.q[b]-f.center[b],p.q[c]-f.center[c])>f.r)continue
   extend(line,f,false)
   return
  }
 }
 // kind 0 = inlet, 1 = CPU, 2 = GPU, 3 = outlet, 4 = circulation arrow.
 function append(line,kind,index=-1,strength=1){
  if(line.length<5)return
  counts[['inlet','cpu','gpu','exit','spin'][kind]]++
  let elapsed=0,arc=0
  const phase=(points.length*.00358)%1,base=points.length/3
  for(let j=0;j<line.length;j++){
   const p=line[j],q=p.q,a=line[j-1]?.q||q,b=line[j+1]?.q||q
   const ds=Math.hypot(q[0]-a[0],q[1]-a[1],q[2]-a[2])
   elapsed+=ds/Math.max(.12,p.speed)
   arc+=ds
   const fade=Math.min(1,(j+1)/5,(line.length-j)/6)*strength
   const rgb=length(p.rgb)>.08?p.rgb:cold
   for(const side of [-1,1]){
    points.push(...q)
    normal.push(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    track.push(side,elapsed,phase,fade)
    ink.push(...rgb,kind)
    origin.push(p.h,p.g,index,arc)
   }
   const i=base+2*j
   if(j)indices.push(i-2,i-1,i,i,i-1,i+1)
  }
 }
 // A curved arrow is a glyph for mean circumferential velocity, not a
 // particle orbit. Require coherent swirl along an open arc and take
 // the direction and angular rate from local samples of the solved field.
 function circulation(f,distance,scale){
  const a=f.axis,b=(a+1)%3,c=(a+2)%3
  const r=f.r*scale
  const at=t=>{
   const q=f.center.slice()
   q[a]-=f.side*distance;q[b]+=Math.cos(t)*r;q[c]+=Math.sin(t)*r
   return q
  }
  let swirl=0,total=0,valid=0
  for(let i=0;i<32;i++){
   const t=tau*i/32,q=at(t)
   if(!fluid(q))continue
   valid++
   const v=sample(q),vt=v[c]*Math.cos(t)-v[b]*Math.sin(t)
   swirl+=vt;total+=Math.abs(vt)
  }
  if(valid<16||Math.abs(swirl)<Math.max(valid*.085,total*.74))return
  const sign=Math.sign(swirl),speed=Math.abs(swirl)/valid
  const line=[]
  function finish(){
   if(line.length>9)append(line,4,f.id,Math.min(1,speed*2.8))
   line.length=0
  }
  for(let i=0;i<=96;i++){
   const t=sign*tau*i/96,q=at(t)
   if(!fluid(q)){finish();continue}
   const p=point(q)
   if(sign*(p.v[c]*Math.cos(t)-p.v[b]*Math.sin(t))<0){finish();continue}
   line.push({...p,speed,rgb:f.rgb})
  }
  finish()
 }
 for(const f of tracers.intakes){
  const a=f.axis,b=(a+1)%3,c=(a+2)%3
  const count=Math.max(8,Math.min(47,Math.round(36*Math.sqrt(f.flux/.010))))
  for(let j=0;j<count;j++){
   const t=j*2.399963+f.id*.8,r=f.r*Math.sqrt((f.passive?0:.11)+.76*(j+.5)/count)
   const q=f.center.slice()
   q[a]-=f.side*.65;q[b]+=Math.cos(t)*r;q[c]+=Math.sin(t)*r
   if(!fluid(q)||sample(q)[a]*f.side>=-.02)continue
   const line=follow(q)
   if(line.length<6)continue
   extend(line,f,true);escape(line)
   append(line,0,f.id,Math.min(1,.38+Math.sqrt(f.flux/.023)))
  }
  if(!f.passive&&!f.exhaust){
   circulation(f,.34*f.r,.76)
   circulation(f,.92*f.r,.63)
   circulation(f,1.55*f.r,.54)
  }
 }
 for(const f of outlets){
  const a=f.axis,b=(a+1)%3,c=(a+2)%3
  for(let j=0;j<22;j++){
   const t=j*2.399963,r=f.r*Math.sqrt(.12+.74*j/22)
   const q=f.center.slice()
   q[a]-=f.side*.6;q[b]+=Math.cos(t)*r;q[c]+=Math.sin(t)*r
   if(!fluid(q)||sample(q)[a]*f.side<.02)continue
   const line=follow(q,-1,30).reverse()
   extend(line,f,false)
   append(line,3,-1,.74)
  }
 }
 for(const [kind,seeds] of [[1,tracers.cpu],[2,tracers.gpu]]){
  const count=Math.min(52,seeds.length*2)
  for(let j=0;j<count;j++){
   const start=seeds[Math.floor(j*seeds.length/count)]
   const q=start.map((x,k)=>x+step*Math.sin((j+1)*(k+1)*1.631))
   const line=follow(fluid(q)?q:start)
   escape(line)
   append(line,kind)
  }
 }
 for(const {q,speed} of bracketJets(field)){
  const line=[{q,speed,h:0,g:1,rgb:cold}]
  // Expand about each slot, not the connector line above the grille.
  for(let i=1;i<=16;i++){
   const t=i/16,p=q.slice()
   p[0]-=(52+Math.min(52,speed*12))*t
   p[card.edge]+=(q[card.edge]-card.rear.center[card.edge])*.2*t*t
   line.push({q:p,speed:speed/(1+t*.55),h:0,g:1,rgb:cold})
  }
  append(line,2)
 }
 const geo=new T.BufferGeometry()
 for(const [name,list,size] of [['position',points,3],['heading',normal,3],['trail',track,4],['dye',ink,4],['sourceData',origin,4]]){
  geo.setAttribute(name,new T.Float32BufferAttribute(list,size))
 }
 geo.setIndex(indices)
 geo.userData.counts=counts
 return geo
}

export function plumeLayer(geo,uniforms,hidden){
 const mat=new T.ShaderMaterial({
  uniforms:{...uniforms,behind:{value:hidden?1:0}},transparent:true,
  depthWrite:false,depthTest:true,depthFunc:hidden?T.GreaterDepth:T.LessEqualDepth,
  side:T.DoubleSide,
  vertexShader:`
   attribute vec3 heading;
   attribute vec4 trail,dye,sourceData;
   varying vec4 path,colour,info;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec2 dir=(modelViewMatrix*vec4(heading,0.)).xy;
    vec2 normalDir=vec2(-dir.y,dir.x)/max(.001,length(dir));
    p.xy+=normalDir*trail.x*(dye.w>3.5?4.2:4.6);
    gl_Position=projectionMatrix*p;
    path=trail;colour=dye;info=sourceData;
   }`,
  fragmentShader:`
   varying vec4 path,colour,info;
   uniform float phase,heatScale,gpuScale,behind,channel,inletId,turns;
   void main(){
    float k=colour.w;
    bool fromFan=k<.5;
    bool cpu=k>.5&&k<1.5;
    bool gpu=k>1.5&&k<2.5;
    bool outlet=k>2.5&&k<3.5;
    bool spin=k>3.5;
    bool fans=channel==1.;
    bool selected=channel>=2.;
    if(spin&&(turns<.5||selected))discard;
    if(fans&&(cpu||gpu))discard;
    if(fans&&inletId>=0.&&abs(info.z-inletId)>.25)discard;
    float a=path.w;
    float h=info.x,g=info.y;
    float hot=h*heatScale+g*gpuScale;
    vec3 processor=vec3(1.,.51,.105),card=vec3(1.,.19,.48);
    vec3 ink=colour.rgb/max(.28,max(colour.r,max(colour.g,colour.b)));
    if(!fans)ink=mix(vec3(.12,.71,1.),vec3(.06,.99,.92),clamp(ink.g-ink.b*.52,0.,1.));
    if(selected){
     bool showCPU=channel==2.;
     bool tag=showCPU?cpu:gpu;
     float tracer=showCPU?h:g;
     if(!tag&&tracer<.035)discard;
     ink=showCPU?processor:card;
     a*=tag?1.:.7*smoothstep(.02,.48,tracer);
    }else if(!fans&&!spin){
     vec3 tint=mix(processor,card,g*gpuScale/max(.001,hot));
     float mixHeat=smoothstep(.045,.42,hot);
     if(cpu||gpu){
      tint=cpu?processor:card;
      mixHeat=max(mixHeat,.82);
      a*=.45+.55*min(1.,cpu?heatScale:gpuScale);
     }
     ink=mix(ink,tint,mixHeat);
    }
    if(fans&&inletId>=0.)a*=1.24;
    if(behind>.5)a*=spin?.92:selected||fans?.57:cpu||gpu?.51:.36;
    // Pulse position uses integrated travel time, not vertex index.
    float period=spin?167.:cpu||gpu?172.:218.;
    float u=fract((phase-path.y)/period+path.z);
    float edge=abs(path.x);
    float bright=exp(-u*(spin?3.3:5.6));
    float core=exp(-edge*edge*(spin?11.:16.));
    float halo=exp(-edge*edge*3.9);
    float head=1.-smoothstep(.02,.055,min(u,1.-u));
    if(spin){
     float arrow=(1.-step(.09,u))*smoothstep(edge-.14,edge+.14,u*10.2);
     float arc=max(core*(.32+bright),arrow);
     gl_FragColor=vec4(mix(ink,vec3(1.),.18+.55*arrow),a*min(1.,arc+.16*halo));
     return;
    }
    float arrow=(1.-step(.065,u))*smoothstep(edge-.13,edge+.13,u*10.4);
    float shaft=max(core*(.19+.81*bright+.62*head),arrow*.84);
    float body=shaft+halo*(.025+.19*bright);
    if(fromFan||outlet)body*=.93;
    else if(!fans)body*=1.16;
    if(body*a<.008)discard;
    gl_FragColor=vec4(mix(ink,vec3(1.),.43*head*core+.09*bright+.27*arrow),min(1.,body*a));
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.renderOrder=hidden?191:192
 return mesh
}

// Local diagnostic markers. They stay attached to cells while the trails
// move through them. No motion or additive blending between distant cells.
export function mixedLayer(field,uniforms){
 const positions=[],pairs=[]
 for(const {q,id,other,share} of field.tracers.mixed){
  if(field.solid(...q))continue
  positions.push(...q)
  pairs.push(id,other,share)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('pair',new T.Float32BufferAttribute(pairs,3))
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 pair;
   varying float strength;
   uniform float inletId;
   void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(3800.*projectionMatrix[1][1],6.,28.);
    strength=pair.z;
    if(inletId>=0.&&min(abs(pair.x-inletId),abs(pair.y-inletId))>.25)strength=0.;
   }`,
  fragmentShader:`
   varying float strength;
   void main(){
    float d=length(gl_PointCoord-.5);
    if(d>.5||strength==0.)discard;
    float a=exp(-d*d*20.)*.52+1.-smoothstep(.06,.145,d);
    gl_FragColor=vec4(1.,.88,.26,min(1.,strength*1.8*a));
   }`
 })
 const dots=new T.Points(geo,mat)
 dots.renderOrder=195
 return dots
}
