import * as T from 'three'
const bound=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=bound(x);return x*x*(3-2*x)}
const radial=(v,c,h)=>smooth(1-Math.abs(v-c)/h)
export const tint=(base,rec,t=.59)=>rec?new T.Color(base).lerp(new T.Color(rec.tone),t).getHex():base
function sample(s,u,v){
 const j=4*((Math.round(bound(v)*(s.height-1))*s.width)+Math.round(bound(u)*(s.width-1)))
 return (s.bytes[j]*.26+s.bytes[j+1]*.61+s.bytes[j+2]*.13)/255
}
function height(s,u,v){
 const k=s.kind,l=sample(s,u,v)
 const m=(sample(s,u-.018,v)+sample(s,u+.018,v)+sample(s,u,v-.018)+sample(s,u,v+.018))/4
 let h=.32+.42*m+.18*(l-m)
 if(k==='front'){
  h=.29+.47*m+.15*(l-m)
  if(s.ribs?.length&&v<.912){
   h=.145
   for(const [x0,x1] of s.ribs)if(u>=x0&&u<=x1)h+=.69*smooth(Math.min(u-x0,x1-u)*950)
  }
  if(!s.ribs?.length&&s.bands?.length)for(let [mid,r] of s.bands){
   let d=Math.hypot((u-.5)/.45,(v-mid)/r)
   h=.8*h+.24*radial(d,.98,.1)+.18*radial(d,0,.32)
  }
 }else if(k==='shroud'||k==='air'||k==='aio'||k==='fan'){
  const wells=s.wells?.length?s.wells:[[.5,.5,.48,.48]]
  h=.63+.3*m
  for(const [x,y,w,h0] of wells){
   const a=(u-x)/w,b=(v-y)/h0,d=Math.hypot(a,b)
   if(d>1.1)continue
   const hub=smooth((.29-d)*27)
   const arc=(Math.atan2(b,a)+d*.77)*9
   const blades=.16*(.5+.5*Math.sin(arc))+.15*smooth((l-m)*7+.5)
   const bowl=.23+.27*m+blades
   h+=((bowl*(1-hub)+.84*hub)-h)*smooth((1.04-d)*15)+.09*radial(d,1.04,.05)
  }
 }else if(k==='cpu')h=.15+.77*smooth((m-.35)*5)
 else if(k==='board')h=.1+.43*m+.42*smooth((l-.3)*4)
 else if(k==='module')h=.36+.46*m+.16*smooth((m-l)*5)
 else if(k==='syringe')h=Math.sqrt(Math.max(.01,1-(u-.5)**2*4))
 return bound(h)
}
// Use the connected silhouette at the edges of each column as the boundary of the mesh.
function contour(s,u){
 let top=0,base=1
 if(['shroud','module','board','fan','ssd','disk'].includes(s.kind)){
  const n=s.kind==='board'?60:36
  while(top<.125&&sample(s,u,top)>.953)top+=1/n
  while(base>.875&&sample(s,u,base)>.953)base-=1/n
  if(top>=.125)top=0
  if(base<=.875)base=1
 }
 return [top,base]
}
export function relief(parent,s,x,y,z,w,h,depth,rx=0,ry=0,rz=0){
 if(!s?.canvas)return false
 const lines=s.ribs?[...new Set([0,1,...s.ribs.flatMap(([u,v])=>[u,u+.0012,v-.0012,v])])].sort((a,b)=>a-b):null
 const nx=lines?lines.length-1:Math.max(26,Math.min(154,Math.ceil(w*.69),s.width)),ny=Math.max(19,Math.min(156,Math.ceil(h*.72),s.height))
 const geo=new T.PlaneGeometry(w,h,nx+2,ny+2),pos=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<=nx+2;i++){
  const u=lines?lines[Math.max(0,Math.min(nx,i-1))]:bound((i-1)/nx)
  const [v0,v1]=contour(s,u)
  for(let j=0;j<=ny+2;j++){
   const wall=i===0||j===0||i===nx+2||j===ny+2
   const v=v0+(v1-v0)*bound((j-1)/ny),idx=j*(nx+3)+i
   pos.setXYZ(idx,(u-.5)*w,(.5-v)*h,wall?-.08:depth*height(s,u,v))
   uv.setXY(idx,u,1-v)
  }
 }
 geo.computeVertexNormals()
 const shape=geo.toNonIndexed();geo.dispose();shape.userData.temp=true
 const map=new T.CanvasTexture(s.canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const mat=new T.MeshPhongMaterial({map,alphaTest:.45,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.57,color:0xacacac,specular:0x101010,shininess:14})
 mat.userData.photoGenerated=true
 const o=new T.Mesh(shape,mat)
 o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');parent.add(o)
 return true
}
