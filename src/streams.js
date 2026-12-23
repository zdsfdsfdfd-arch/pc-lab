import * as T from 'three'
import {airField} from './field'

function buildLines(field){
 const {low,high,solid,sample,inlets,outlets,blocked,card}=field
 const step=(high[2]-low[2])<160?3.1:4.4
 const inside=q=>q.every((x,i)=>x>=low[i]&&x<=high[i])
 const advance=(q,v,s)=>q.map((x,i)=>x+s*v[i])
 const norm=v=>Math.hypot(v[0],v[1],v[2])
 function trace(q,sign){
  const result=[]
  for(let i=0;i<196;i++){
   if(!inside(q)||solid(...q))break
   const v=sample(q),speed=norm(v)
   if(speed<.012)break
   result.push({q,h:v[3],g:v[4],speed})
   const mid=advance(q,v,sign*.5*step/speed),d=sample(mid)
   let next=advance(q,d,step*sign/Math.max(.01,norm(d)))
   // Slide along a solid surface, preserving the tangential velocity.
   if(solid(...next)){
    let best=.03,slide=null
    for(let j=0;j<3;j++){
     const t=next.slice();t[j]=q[j]
     const len=Math.hypot(...t.map((x,i)=>x-q[i]))
     if(len>best&&!solid(...t)){slide=t;best=len}
    }
    if(!slide)break
    next=slide
   }
   if(i>=15&&Math.hypot(...next.map((x,j)=>x-result[i-15].q[j]))<step*1.5)break
   q=next
  }
  return result
 }
 const position=[],tangent=[],index=[],data=[],strand=[],gpu=[]
 function add(line,opacity,local=false){
  if(line.length<(local?3:9))return
  const phase=(strand.length*.312361)%1,base=position.length/3
  let time=0
  for(let i=0;i<line.length;i++){
   const {q,speed,h}=line[i],a=line[i-1]?.q||q,b=line[i+1]?.q||q
   const len=Math.hypot(...q.map((v,k)=>v-a[k]))
   time+=len/(.32+Math.min(1.8,speed)*.9)
   const fade=Math.min(1,i/(local?2:6),(line.length-1-i)/(local?2:5))*opacity
   for(const side of [-1,1]){
    position.push(...q)
    tangent.push(...b.map((x,k)=>x-a[k]))
    data.push(side,time,phase,h)
    gpu.push(line[i].g||0,local?1:0)
    strand.push(fade)
   }
   const v=base+2*i
   if(i)index.push(v-2,v-1,v,v,v-1,v+1)
  }
 }
 let seq=0
 for(const f of [...inlets,...outlets]){
  const sign=f.exhaust?-1:1,a=f.axis,b=(a+1)%3,c=(a+2)%3
  const num=Math.ceil((f.exhaust?38:60)/(f.exhaust?outlets:inlets).length)
  for(let j=0;j<num;j++){
   const r=Math.sqrt((j+.5)/num)*f.r*.89,theta=(seq++)*2.399963
   const q=f.center.slice()
   q[b]+=r*Math.cos(theta);q[c]+=r*Math.sin(theta);q[a]-=f.side*.2
   if(!inside(q)||solid(...q))continue
   const traceIn=trace(q,sign)
   if(!traceIn.length)continue
   const far=blocked&&!f.exhaust?6:16
   for(let i=1;i<=far;i++){
    const outside=q.slice();outside[a]+=i*f.side*step
    outside[b]+=Math.cos(theta)*i*.26;outside[c]+=Math.sin(theta)*i*.26
    traceIn.unshift({q:outside,speed:.8,h:f.exhaust?traceIn[0].h:0,g:f.exhaust?traceIn[0].g:0})
   }
   add(f.exhaust?traceIn.reverse():traceIn,blocked&&!f.exhaust?.42:.91)
  }
 }
 // Trace up to the impeller from the air side, then seed distinct hot
 // streamlines along the fins. No segment traverses the solid card.
 for(const f of card.intake)for(let j=0;j<13;j++){
  const theta=j*2.399963,r=f.r*(.34+.48*Math.sqrt(j/13))
  const q=f.center.slice()
  q[0]+=Math.cos(theta)*r;q[card.edge]+=Math.sin(theta)*r
  q[card.axis]-=.45
  const line=trace(q,-1).slice(0,38)
  if(card.axis===2&&line.length&&line.at(-1).q[2]-low[2]<step*1.2){
   const at=line.at(-1).q
   for(let i=1;i<=11;i++)line.push({q:[at[0],at[1],low[2]-step*i],speed:.8,h:0})
  }
  add(line.reverse(),1,true)
 }
 for(const f of card.outlets)for(let j=0;j<12;j++){
  const q=f.center.slice(),s=(j+.5)/6-1
  q[card.blower?card.edge:0]+=f.r*.88*s
  q[card.axis]+=Math.sin(j*3.6)*f.width*.68
  if(card.blower){
   const line=Array.from({length:18},(_,i)=>({q:[q[0]-step*i,q[1]+i*.24,q[2]],h:0,g:1,speed:.9}))
   add(line,1,true)
  }else{
   q[card.edge]+=.5
   const line=trace(q,1).slice(0,48)
   for(let i=0;i<line.length;i++)line[i].g=Math.max(line[i].g,.98*Math.exp(-i/22))
   add(line,.94,true)
  }
 }
 // Interior tracers also reveal recirculation pockets which don't reach a vent.
 for(let j=0;j<(blocked?70:31);j++){
  const q=low.map((v,i)=>v+(high[i]-v)*(((j+1)*[.618034,.754878,.56984][i])%1))
  const start=trace(q,-1).slice(1,53).reverse(),end=trace(q,1).slice(0,56)
  add(start.concat(end),.61)
 }
 const geo=new T.BufferGeometry()
 for(const [name,array,n] of [['position',position,3],['tangentFlow',tangent,3],['signals',data,4],['strength',strand,1]])
  geo.setAttribute(name,new T.Float32BufferAttribute(array,n))
 geo.setAttribute('gpuFlow',new T.Float32BufferAttribute(gpu,2))
 geo.setIndex(index)
 return geo
}

const ramp=`
 vec3 palette(float heat){
  vec3 cold=mix(vec3(.07,.49,1.),vec3(.12,.98,.98),smoothstep(0.,.27,heat));
  vec3 hot=mix(vec3(1.,.74,.22),vec3(1.,.19,.1),smoothstep(.58,1.,heat));
  return mix(cold,hot,smoothstep(.27,.62,heat));
 }`
function ribbons(geo,uniforms,hidden){
 const material=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:true,depthFunc:hidden?T.GreaterDepth:T.LessEqualDepth,
  uniforms:{...uniforms,weight:{value:hidden?.35:1}},
  vertexShader:`
  attribute vec3 tangentFlow;
  attribute vec4 signals;
  attribute float strength;
  attribute vec2 gpuFlow;
  varying vec2 card;
  varying vec4 flow;
  varying float alpha,depth;
  uniform float mode;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   vec2 dir=(modelViewMatrix*vec4(tangentFlow,0.)).xy;
   vec2 ortho=vec2(-dir.y,dir.x)/max(.01,length(dir));
   p.xy+=ortho*signals.x*(mode==1.?3.15:2.23);
   gl_Position=projectionMatrix*p;
   flow=signals;alpha=strength;depth=position.z;card=gpuFlow;
  }`,
  fragmentShader:ramp+`
  varying vec4 flow;
  varying vec2 card;
  varying float alpha,depth;
  uniform float phase,gpuPhase,heatScale,gpuScale,weight,mode,zCut,focus;
  void main(){
   float particles=float(mode==1.);
   float f=fract((mix(phase,gpuPhase,card.y)-flow.y)/mix(mix(152.,93.,card.y),48.,particles)+flow.z);
   float trace=pow(1.-f,mix(4.5,9.,particles));
   float dotGlow=exp(-20.*f);
   float edge=exp(-4.3*flow.x*flow.x);
   float body=mix(.24,0.,particles)+trace*.9+dotGlow*.62;
   float a=edge*alpha*body*weight*mix(1.,card.y,focus);
   if(mode==2.)a*=1.-smoothstep(14.,44.,abs(depth-zCut));
   if(a<.012)discard;
   gl_FragColor=vec4(mix(palette(flow.w*heatScale+card.x*gpuScale),vec3(1.),dotGlow*.6),min(a,1.));
  }`
 })
 material.forceSinglePass=true
 const obj=new T.Mesh(geo,material)
 obj.renderOrder=hidden?193:194
 return obj
}

export function streams(o,m,fans){
 const openings=fans.map(({mesh,key})=>{
  const axis=new T.Vector3(0,0,1).transformDirection(mesh.matrixWorld).toArray().map(Math.abs)
  return {key,axis:axis.indexOf(Math.max(...axis)),pos:mesh.getWorldPosition(new T.Vector3()).toArray(),r:Math.min(85,Math.abs(mesh.getWorldScale(new T.Vector3()).x)*55)}
 })
 const root=new T.Group(),sets=new Map()
 const uniforms={phase:{value:0},gpuPhase:{value:0},heatScale:{value:1},gpuScale:{value:1},mode:{value:0},zCut:{value:0},focus:{value:0}}
 const size=90,map=new Uint8Array(size*size*4)
 const texture=new T.DataTexture(map,size,size)
 texture.magFilter=texture.minFilter=T.LinearFilter
 const slice=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
  uniforms:{...uniforms,tex:{value:texture}},
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:ramp+`
   varying vec2 st;uniform sampler2D tex;uniform float heatScale,gpuScale;
   void main(){
    vec4 val=texture2D(tex,st);
    float k=val.r*heatScale+val.g*gpuScale;
    float d=abs(fract(k*8.)-.5);
    float ring=1.-smoothstep(0.,max(.01,fwidth(k)*8.),d);
    vec2 frame=min(st,1.-st);
    float outline=1.-step(.003,min(frame.x,frame.y));
    vec3 ink=mix(palette(k),vec3(.84,1.,1.),ring*.46+outline*.52);
    gl_FragColor=vec4(ink,max(outline*.7,val.a*(.43+.15*ring)));
   }`
 }))
 slice.renderOrder=190;slice.material.forceSinglePass=true
 root.add(slice)
 let lastField,lastZ,lastFocus
 function updateSlice(field,depth,focus){
  const low=field.low.slice(),high=field.high.slice()
  if(focus){
   const [gx,gy,gz]=o.gpu
   low[0]=Math.max(low[0],gx-o.len/2-28)
   high[0]=Math.min(high[0],gx+o.len/2+28)
   low[1]=Math.max(low[1],gy-(o.compact?o.gHeight/2:o.gDepth)-55)
   high[1]=Math.min(high[1],gy+(o.compact?o.gHeight/2:16)+55)
   if(o.compact){
    // The card sits behind the motherboard, with its fan face toward -Z.
    high[2]=gz+16
    depth=1-depth
   }
  }
  const z=low[2]+(high[2]-low[2])*depth
  uniforms.zCut.value=z
  if(lastField===field&&lastZ===z&&lastFocus===focus)return
  lastField=field;lastZ=z;lastFocus=focus
  const w=high[0]-low[0],h=high[1]-low[1]
  slice.position.set((low[0]+high[0])/2,(low[1]+high[1])/2,z)
  slice.scale.set(w,h,1)
  for(let i=0;i<size*size;i++){
   const x=low[0]+w*((i%size)+.5)/size,y=low[1]+h*(Math.floor(i/size)+.5)/size
   const v=field.sample([x,y,z])
   map[i*4]=Math.round(v[3]*255)
   map[i*4+1]=Math.round(v[4]*255)
   map[i*4+3]=field.solid(x,y,z)?0:255
  }
  texture.needsUpdate=true
 }
 return {root,update(time,load,blocked,visible,mode,depth,cpu,gpu=cpu,gpuTime=time,focus=false,idleGPU=false){
  root.visible=visible
  if(!visible)return
  const regime=Number(blocked)+2*Number(idleGPU&&m.gpuFans.count>0)
  if(!sets.has(regime)){
   const field=airField(o,m,openings,blocked,idleGPU)
   const geo=buildLines(field),lines=[ribbons(geo,uniforms,false),ribbons(geo,uniforms,true)]
   root.add(...lines);sets.set(regime,{field,geo,lines})
  }
  for(const [state,{lines}] of sets)for(const line of lines)line.visible=state===regime
  uniforms.phase.value=time*166
  uniforms.gpuPhase.value=gpuTime*143
  uniforms.focus.value=Number(focus)
  uniforms.mode.value=mode
  uniforms.heatScale.value=Math.min(1.55,.18+.24*load+.017*Math.max(0,cpu-25))
  uniforms.gpuScale.value=Math.min(1.45,.13+.024*Math.max(0,gpu-25))
  slice.visible=mode===2
  if(slice.visible)updateSlice(sets.get(regime).field,depth,focus)
 },dispose(){
  root.removeFromParent()
  for(const {geo,lines} of sets.values()){
   geo.dispose();for(const l of lines)l.material.dispose()
  }
  slice.geometry.dispose();slice.material.dispose();texture.dispose()
 }}
}
