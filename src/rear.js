// Rear view uses horizontal Z, vertical Y. These measurements are shared
// by the cutouts, I/O assembly, PCI slot blanks and practice drop targets.
export function rearLayout(o,card){
 const {back,top,psu,psuSize:[,w,h],gDepth:d,gHeight:g,compact,L}=o
 const ph=o.tiny?90:116
 const io=[back+14,top-18-ph/2,31,ph+1]
 const count=Math.max(1,Math.ceil((d-.8)/20.32))
 const span=Math.min(119,g-4)
 const mid=16-d/2
 const [gx,gy,gz]=o.gpu
 const center=compact?[gz+mid,gy-g/2+2+span/2]:[gz-g/2+2+span/2,gy+mid]
 const slot=compact?center[0]+d/2-10:center[1]+d/2-10
 const bracket=[...center,...(compact?[d+3,span+2]:[span+2,d+3])]
 const supply=[psu[2],psu[1],w+1,h+1]
 const n=(card.io||(card.low?'HV':'DDDH')).length
 const socket=(n-1)*.5*Math.min(24,(span-8)/n)
 o.video=compact?[L-2,center[1]+socket,center[0]+4]:[L-2,center[1]+4,center[0]+socket]
 if(!compact)o.mains=[L-2,psu[1]+h*.17,psu[2]+w/2-24]
 o.gpuBolts=[0,1].slice(0,count).map(i=>compact?[L-3,center[1]+span/2+5,slot-i*20.32]:[L-3,slot-i*20.32,center[0]+span/2+5])
 return {io,bracket,supply,count,slot}
}

// Split the panel into solid strips. This also handles overlapping apertures
// in narrow chassis without coplanar polygons or transparent decals.
export function punch(box,g,col,w,h,z,depth,holes){
 const xs=[-w/2,w/2],cuts=[]
 for(const [x,y,b,a] of holes){
  const l=Math.max(x-b/2,-w/2),r=Math.min(x+b/2,w/2)
  if(r<=l)continue
  xs.push(l,r);cuts.push([l,r,y-a/2,y+a/2])
 }
 xs.sort((a,b)=>a-b)
 for(let i=1;i<xs.length;i++){
  const left=xs[i-1],right=xs[i],width=right-left
  if(width<.01)continue
  let bottom=-h/2
  const strip=top=>{
   if(top>bottom+.01)box(g,col,(left+right)/2,(top+bottom)/2,z,width,top-bottom,depth)
  }
  for(const [,,y,t] of cuts.filter(([l,r])=>l<=left&&r>=right).sort((a,b)=>a[2]-b[2])){
   strip(Math.min(y,h/2));bottom=Math.max(t,bottom)
  }
  strip(h/2)
 }
}

export function rearHoles(o){
 const {io,bracket,supply}=o.rear
 return [...(o.hasBoard?[io]:[]),...(o.hasGPU?[bracket]:[]),...(o.hasPSU&&!o.compact?[supply]:[])]
}
