import {pictureUrl,validImg,look} from './profile'
const cap=(v,a,b)=>Math.max(a,Math.min(b,v))
const data=new Map(),requests=new Map(),retries=new Map(),listeners=new Set()
const version=12,maxSize=512
let enabled=true,sequence=0,db,openDB
try{enabled=localStorage.getItem('pclab.autoShape')!=='off'}catch{}
export const activated=()=>enabled
export const onScan=fn=>listeners.add(fn)
const emit=a=>{for(let f of listeners)f(a)}
export function setScanning(v){enabled=!!v;try{localStorage.setItem('pclab.autoShape',enabled?'on':'off')}catch{}emit(null)}
export const scanOf=a=>enabled&&a?.id?data.get(a.id):null
export const progressOf=a=>!enabled?'off':scanOf(a)?scanOf(a).kind:!pictureUrl(a)?'missing':requests.has(a.id)?'loading':retries.has(a.id)?'failed':'waiting'
function database(){
 if(!openDB)openDB=new Promise(resolve=>{
  try{
   let q=indexedDB.open('pclab.photoForm',1)
   q.onupgradeneeded=()=>q.result.createObjectStore('surfaces')
   q.onerror=q.onblocked=()=>resolve(null)
   q.onsuccess=()=>{db=q.result;resolve(db)}
  }catch{resolve(null)}
 })
 return openDB
}
async function cache(key,result){
 try{
  if(!await database())return
  const t=db.transaction('surfaces',result?'readwrite':'readonly'),s=t.objectStore('surfaces')
  if(result){
   s.put(result,key)
   const count=s.count()
   count.onsuccess=()=>{
    let limit=count.result-96
    if(limit<1)return
    const it=s.openCursor()
    it.onsuccess=()=>{let c=it.result;if(!c||limit<1)return
     if(c.key!==key){c.delete();limit--}
     c.continue()
    }
   }
   return
  }
  return await new Promise(resolve=>{const req=s.get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve()})
 }catch{}
}
function populate(src){
 if(!src.bytes)return {...src,stamp:++sequence}
 const w=src.width,h=src.height
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 ctx.putImageData(new ImageData(new Uint8ClampedArray(src.bytes),w,h),0,0)
 if(src.kind==='board'){
  // Clear the connector footprints, so only the functional 3D sockets show.
  ctx.scale(w/244,h/src.layout)
  for(const [x,y,width,height] of [[66,30,101,118],[165,8,53,151],[220,58,24,99],[39,150,127,65],[39,src.layout-60,128,35],[0,src.layout-25,244,25],[1,0,43,17],[136,0,26,49],[40,116,32,36]])ctx.clearRect(x,y,width,height)
 }
 if(src.kind==='fan'&&src.light<126){
  const pixels=ctx.getImageData(0,0,w,h)
  for(let i=0;i<pixels.data.length;i+=4)if(Math.min(pixels.data[i],pixels.data[i+1],pixels.data[i+2])>240)pixels.data[i+3]=0
  ctx.putImageData(pixels,0,0)
 }
 return {...src,canvas,side:src.side?populate(src.side):null,stamp:++sequence}
}
function fitsImage(src,kind){
 const x=src.ratio
 if(kind==='ssd'||kind==='ram')return x>2.12&&x<6.9
 if(kind==='board')return x>.55&&x<1.3&&src.fill>.61
 if(kind==='cpu'||kind==='fan')return x>.76&&x<1.25&&src.fill>.69
 if(kind==='gpu')return x>1.18&&x<3.95&&src.fill>.60
 if(kind==='disk')return x>.5&&x<1.95&&src.fill>.65
 return false
}
const avg=a=>a.reduce((s,v)=>s+v,0)/Math.max(1,a.length)
function quant(a,f){a.sort((x,y)=>x-y);return a[Math.floor((a.length-1)*f)]||0}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
export {segment,corners,surface,project,quant}
function segment(img){
 const scale=Math.min(1,maxSize/Math.max(img.width,img.height))
 const w=Math.round(img.width*scale),h=Math.round(img.height*scale)
 if(w<55||h<55)throw Error('low resolution')
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h)
 const px=c.getImageData(0,0,w,h).data
 const col=new Uint16Array(w),row=new Uint16Array(h),gray=new Uint8Array(w*h)
 const top=new Int16Array(w).fill(h),bottom=new Int16Array(w),left=new Int16Array(h).fill(w),right=new Int16Array(h)
 let n=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let i=y*w+x,j=i*4,r=px[j],g=px[j+1],b=px[j+2],l=(r*2+g*3+b)/6
  gray[i]=l
  if(l<241||Math.min(r,g,b)<222){
   n++;col[x]++;row[y]++;top[x]=Math.min(top[x],y);bottom[x]=y;left[y]=Math.min(left[y],x);right[y]=x
  }
 }
 const ext=(list,d)=>{
  let start=list.findIndex(x=>x>=d),end=list.length-1
  while(end>0&&list[end]<d)end--
  return [start,end]
 }
 const [x,X]=ext(col,h*.04),[y,Y]=ext(row,w*.045),width=X-x+1,height=Y-y+1
 if(width<12||height<12||n<120)throw Error('empty')
 return {px,w,h,x,X,y,Y,col,row,top,bottom,left,right,width,height,gray,ratio:width/height,fill:Math.min(1,n/(width*height))}
}
function corners(s){
 let {x,y,X,Y,width:w,height:h,top}=s
 const ys=repeat(101,i=>quant(repeat(5,j=>top[cap(Math.round(x+(w-1)*i/100)+j-2,x,X)]),.5))
 // Find the ridge of the two visible faces, robust against small switches and feet.
 let best=0,split=0
 for(let i=22;i<=82;i++){
  let a=ys[3],b=ys[i],c=ys[97]
  let score=0
  for(let n=4;n<97;n++){
   let v=n<i?a+(b-a)*(n-3)/(i-3):b+(c-b)*(n-i)/(97-i)
   score+=Math.min(h*.14,Math.abs(ys[n]-v))
  }
  let strength=(a+c-2*b)/h-score/(h*43)
  if(strength>best){best=strength;split=i}
 }
 if(!split||best<.032)return null
 // With a visible lid this is the *far* corner. Fit the near
 // vertical seam to the lower silhouette plus vertical image gradients.
 const lower=repeat(101,i=>quant(repeat(5,j=>s.bottom[cap(Math.round(x+(w-1)*i/100)+j-2,x,X)]),.5))
 const first=quant(lower.slice(3,10),.55),last=quant(lower.slice(91,98),.55)
 const left=ys[3],right=ys[97],back=ys[split],near=left+right-back
 const topVisible=Math.min(left-back,right-back)>h*.016
 let index=topVisible?100-split:split,score=-Infinity
 const expect=index
 for(let i=25;i<85;i++){
  const col=Math.round(x+(w-1)*i/100)
  const distance=cap(Math.round(w*.013),2,6)
  const contrast=quant(repeat(18,j=>{
   const base=s.w*Math.round(s.y+h*(.33+j*.026))+col
   return Math.abs(s.gray[base-distance]-s.gray[base+distance])
  }),.4)
  let cost=0
  const peak=quant(lower.slice(i-2,i+3),.55)
  for(let j=7;j<=93;j+=2){
   const proj=j<=i?first+(peak-first)*(j-6)/(i-6):peak+(last-peak)*(j-i)/(94-i)
   cost+=Math.min(.09,Math.abs(lower[j]-proj)/h)
  }
  const rank=1.4*(peak-y)/h-.024*cost+Math.min(contrast,50)*.0018-.004*Math.abs(expect-i)
  if(rank>score){score=rank;index=i}
 }
 const u=index/100,mid=Math.round(x+u*(w-1)),rim=Math.max(1,Math.round(w*.012))
 const floor=quant(lower.slice(index-3,index+4),.63)
 const corner=topVisible?cap(near,Math.max(left,right),y+.38*h):back
 if(floor-corner<h*.45)return null
 const tl=[x+rim,left],tr=[X-rim,right],joint=[mid,corner],bottom=[mid,floor-h*.018]
 const side=[tl,joint,bottom,[x+rim,first-h*.022]]
 const quad=[joint,tr,[X-rim,last-h*.022],bottom]
 const roof=topVisible?[tl,[Math.round(x+w*split/100),back],tr,joint]:null
 let ratio3d
 if(topVisible&&Math.abs(index+split-100)<12){
  const a=mid-x,c=X-mid,dy=Math.max(1,right-back),dz=Math.max(1,left-back)
  const tilt=Math.sqrt(dy*dz/(a*c)),theta=Math.atan(Math.sqrt(c*dy/(a*dz)))
  if(tilt<.65&&theta>.26&&theta<1.33){
   const hh=(floor-corner)/Math.sqrt(1-tilt*tilt)
   const depth=a/Math.cos(theta)/hh,width=c/Math.sin(theta)/hh
   if(depth>.42&&depth<1.94&&width>.18&&width<1.08)ratio3d=[depth,width]
  }
 }
 return {split:u,signal:best,quad,side,roof,ratio3d}
}
const rect=(x,y,w,h)=>[[x,y],[x+w-1,y],[x+w-1,y+h-1],[x,y+h-1]]
function inset(q,l,t,r,b){return [[l,t],[1-r,t],[1-r,1-b],[l,1-b]].map(([x,y])=>project(q,x,y))}
function project(q,u,v){
 const a=(1-v)*(1-u),b=u*(1-v),c=u*v,d=(1-u)*v
 return [a*q[0][0]+b*q[1][0]+c*q[2][0]+d*q[3][0],a*q[0][1]+b*q[1][1]+c*q[2][1]+d*q[3][1]]
}
function edgeRuns(a,begin,end,limit){
 let r=[],b
 for(let i=begin;i<=end+1;i++){
  if(i<=end&&a[i]>=limit){if(b==null)b=i}
  else if(b!=null){if(i-b>2)r.push([b,i-1]);b=null}
 }
 return r
}
function surface(s,q,w,h){
 w=Math.round(cap(w,40,512));h=Math.round(cap(h,24,512))
 let bytes=new Uint8ClampedArray(w*h*4)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const [u,v]=project(q,i/(w-1),j/(h-1)),x=cap(u,0,s.w-1.001),y=cap(v,0,s.h-1.001)
  const a=x|0,b=y|0,ix=x-a,iy=y-b
  let offset=(j*w+i)*4,d=(b*s.w+a)*4
  for(let c=0;c<3;c++)bytes[offset+c]=(s.px[d+c]*(1-ix)+s.px[d+c+4]*ix)*(1-iy)+(s.px[d+c+s.w*4]*(1-ix)+s.px[d+c+s.w*4+4]*ix)*iy
  bytes[offset+3]=255
 }
 return {bytes,width:w,height:h}
}
function palette(s){
 const {x,y,width:w,height:h,px}=s
 let sh=[],buckets=new Map(),rgb=[],lum=[]
 for(let i=0;i<49;i++)for(let j=0;j<57;j++){
  const p=4*((y+Math.floor((j+.5)*h/57))*s.w+x+Math.floor((i+.5)*w/49))
  let r=px[p],g=px[p+1],b=px[p+2],l=Math.round(.28*r+.58*g+.14*b),sat=Math.max(r,g,b)-Math.min(r,g,b)
  if(l>242&&sat<17)continue
  lum.push(l)
  if(sat<43){sh.push([r,g,b,l]);continue}
  let k=(r>>6)*16+(g>>6)*4+(b>>6)
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push([r,g,b,l])
 }
 sh.sort((a,b)=>a[3]-b[3])
 let neutral=sh[Math.floor(sh.length*.62)]||[53,60,72],dominant=[...buckets.values()].sort((a,b)=>b.length-a.length)[0]
 const packed=(a,min=0)=>[0,1,2].reduce((v,i)=>v*256+cap(Math.round(a[i]),min,238),0)
 return {tone:packed(neutral,26),accent:dominant?.length>8?packed(repeat(3,i=>avg(dominant.map(row=>row[i])))):null,light:quant(lum,.61),saturation:dominant?.length||0}
}
function gpuFans(s,q,ratio,guess){
 // Search for the circular lip of the fans in the rectified shroud.
 let w=216,h=Math.round(w/ratio),patch=surface(s,q,w,h),d=patch.bytes
 let l=(x,y)=>{let j=(cap(Math.round(y),0,h-1)*w+cap(Math.round(x),0,w-1))*4;return (d[j]+d[j+1]+d[j+2])/3}
 let all=[]
 for(let n=1;n<=3;n++){
  if(n>1&&ratio<n*.65||ratio>n*1.53)continue
  let step=w/n,small=Math.min(step,h),wells=[],sum=0
  for(let j=0;j<n;j++){
   let best=0,record
   for(let dx=-3;dx<=3;dx++)for(let dy=-2;dy<=2;dy++)for(let m=0;m<7;m++){
    let x=step*(j+.5)+dx*step*.028,y=h*(.5+dy*.036),r=small*(.37+m*.018)
    let hits=0,score=0
    for(let i=0;i<40;i++){
     let t=i*Math.PI*.05,c=Math.cos(t),sn=Math.sin(t)
     let edge=Math.abs(l(x+c*(r+1),y+sn*(r+1))-l(x+c*(r-1),y+sn*(r-1)))
     score+=Math.min(44,edge)
     if(edge>11)hits++
    }
    let value=score/40+hits*.37-Math.abs(dx)*.42-Math.abs(dy)*.62
    if(value>best){best=value;record=[x/w,y/h,r/w,r/h]}
   }
   wells.push(record||[(j+.5)/n,.5,.44/n,.44]);sum+=best
  }
  all.push({n,wells,score:sum/n-8*Math.abs(ratio/n-1)+(n===guess?1.8:0)})
 }
 return all.sort((a,b)=>b.score-a.score)[0]
}
// A number of drives are sold in transparent blister packs. Search the dark
// PCB perimeter for an M.2-sized rectangle instead of mapping the outer box.
function blister(s){
 const {x,y,width:w,height:h,gray}=s
 if(s.ratio<.42||s.ratio>1.25||w<125)return null
 const l=(i,j)=>gray[cap(Math.round(y+j),0,s.h-1)*s.w+cap(Math.round(x+i),0,s.w-1)]
 let best=0,quad
 for(let width=.46*w;width<=w*.93;width+=Math.max(2,w/70)){
  let height=width*.273
  for(let cx=.39;cx<=.63;cx+=.029){
   const start=cx*w-width/2,end=start+width
   if(start<1||end>=w-1)continue
   for(let top=h*.32;top<h*.93-height;top+=Math.max(1,h/196)){
    let edges=0,inside=0,changes=0
    for(let j=1;j<=14;j++){
     let u=j/15,b=top+height
     let X=start+u*width,Y=top+u*height
     for(const value of [l(X,top),l(X,b),l(start,Y),l(end,Y)])if(value<105)edges++
     inside+=Math.abs(l(X,top+.51*height)-l(X,top+.8*height))
     changes+=Math.abs(l(X,top)-l(X,top-height*.16))+Math.abs(l(X,b)-l(X,b+height*.16))
    }
    if(edges<45||changes<850||inside<195)continue
    const score=edges+inside/140+changes/190-10*Math.abs(cx-.50)
    if(score>best){best=score;quad=rect(start+x,y+top,width,height)}
   }
  }
 }
 return quad
}
function radiatorFace(s,n){
 const {x,y,width:w,height:h,top,bottom}=s
 let left=Math.round(x+w*.133),right=Math.round(x+w*.95)
 let peak=Infinity
 for(let j=Math.round(x+w*.52);j<right;j++){
  if(top[j]>peak+.116*h){right=j-2;break}
  peak=Math.min(peak,top[j])
 }
 if(right-left<w*.38)return
 let size=(right-left)/n
 if(size<.078*w)return
 let t=quant(Array.from(top.slice(left,left+4)),.5),b=quant(Array.from(bottom.slice(left,left+5)),.5)
 const edge=Math.floor(left+size*.91)
 const delta=quant(Array.from(top.slice(edge,edge+4)),.5)-t
 if(b-t<h*.29||b-t>h*.97||Math.abs(delta)>h*.31||size/(b-t)>1.35)return
 return inset([[left,t],[edge,t+delta],[edge,b+delta],[left,b]],.01,.023,.005,.023)
}
// Work in face coordinates. Discard the outer rim, top controls and floor
// shadow. Only act on strong evidence; leave ambiguous glass reflections alone.
function caseSurfaces(s,ridge){
 if(!ridge||ridge.split<.21||ridge.split>.83||s.width<108||s.height<104)return null
 const {quad,side}=ridge
 // A row of isolated dark sockets with clear margins differs from the
 // many, closely spaced holes in an intake. Work in local panel coordinates.
 function controlRow(q){
  const {bytes:p}=surface(s,q,128,28)
  const scan=repeat(128,i=>repeat(28,j=>{
   const z=4*(j*128+i)
   return p[z]*.3+p[z+1]*.6+p[z+2]*.1
  }))
  const dark=scan.map(col=>quant(col.slice(),.75)-quant(col.slice(),.16))
  const med=quant(dark.slice(),.46)
  const spans=edgeRuns(dark,5,122,Math.max(med+14,med*2.5))
  if(spans.length<3||spans.length>8||spans.some(([a,b])=>b-a>20))return 0
  const coverage=spans.reduce((n,[a,b])=>n+1+b-a,0)
  if(coverage<13||coverage>71||spans.at(-1)[1]-spans[0][0]<29)return 0
  return avg(spans.map(([a,b])=>avg(dark.slice(a,b+1))))-med
 }
 function measure(q){
  const w=88,h=128,{bytes:p}=surface(s,inset(q,.12,.13,.12,.14),w,h)
  let l=[],chroma=[],grad=[],rows=[],cols=[]
  for(let i=0;i<p.length;i+=4){
   l.push(p[i]*.27+p[i+1]*.58+p[i+2]*.15)
   chroma.push(Math.max(p[i],p[i+1],p[i+2])-Math.min(p[i],p[i+1],p[i+2]))
  }
  for(let y=0;y<h;y++)rows.push(avg(chroma.slice(y*w,(y+1)*w)))
  for(let x=0;x<w;x++)cols.push(avg(repeat(h,y=>l[y*w+x])))
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
   let i=y*w+x
   grad.push(Math.abs(l[i]-(l[i-1]+l[i+1]+l[i-w]+l[i+w])*.25))
  }
  const delta=quant([...l],.91)-quant([...l],.09)
  const contrast=quant([...cols],.9)-quant([...cols],.1)
  const edges=quant(grad,.68)
  const sat=quant(chroma,.89)
  const bands=edgeRuns(rows,1,h-2,Math.max(21,quant([...rows],.82)*.53)).filter(([a,b])=>b-a>14)
  const peaks=bands.length>=2&&bands.length<=3?bands.length:0
  const plain=delta<14&&sat<18&&edges<1.9
  const holes=edges>3&&sat<17&&delta<edges*9.2
  const slats=contrast>16&&edgeRuns(cols,2,w-3,avg(cols)).length>=7
  return {delta,edges,sat,peaks,plain,holes,slats}
 }
 const front=measure(quad),wall=measure(side)
 const highGlass=wall.sat>40&&wall.delta>35&&front.sat>39&&!front.peaks&&front.edges<4
 const panels={}
 if(s.width>162&&s.height>161){
  const controls=[['brow',inset(quad,.05,.006,.05,.912)],['foot',inset(quad,.05,.91,.05,.008)]]
  if(ridge.roof){
   const band=inset(ridge.roof,.848,.04,.018,.04)
   controls.push(['top',[band[3],band[0],band[1],band[2]]])
  }
  const scores=controls.map(([k,q])=>[k,controlRow(q)]).sort((a,b)=>b[1]-a[1])
  if(scores[0][1]>26&&scores[0][1]>scores[1][1]*1.35)panels.io=scores[0][0]
 }
 if(front.plain)panels.front='plain'
 else if(front.slats)panels.front='ribs'
 else if(front.holes||front.peaks)panels.front='fine'
 else if(highGlass)panels.front='panorama'
 if(front.peaks)panels.fans=front.peaks
 if(wall.holes)panels.side='holes'
 else if(wall.plain&&s.width>155)panels.side='metal'
 else if(wall.sat>37&&wall.delta>35)panels.side='glass'
 if(!Object.keys(panels).length)return null
 return panels
}
export function analyze(a,s){
 let {width:w,height:h,x,y,X,Y,ratio,fill}=s,k=a.type
 let q=rect(x,y,w,h),style=look(a),pal=palette(s)
 let out={...pal,kind:'color',label:'Палитра корпуса детали',ratio,fill,version}
 const face=(kind,label,crop,W,H)=>{
  let bitmap=surface(s,crop,W,H)
  return {...out,kind,label,...bitmap}
 }
 if(k==='case'){
  const ridge=corners(s)
  out.panels=caseSurfaces(s,ridge)
  out.ratio3d=ridge?.ratio3d
  if(ridge&&ratio>.67&&ratio<1.74&&fill>.54)out.photoAspect=ratio
  const shape=style.dims
  if(ridge){
   const u=ridge.split,viewRatio=ratio/Math.hypot(shape[0]/shape[1],shape[2]/shape[1])
   out.widthFactor=cap((1-u)*1.92,.92,1.12)
   out.heightFactor=cap(.92/viewRatio,.92,1.08)
   out.cut=u
  }
  if(style.xr){out.kind='glass';out.label='Цвет рамы и пропорции панелей'
   if(ridge){
    let photo=surface(s,ridge.quad,88,138)
    let edge=repeat(44,i=>avg(repeat(35,j=>{
     let z=4*((j*3+16)*88+87-i)
     return (photo.bytes[z]+photo.bytes[z+1]+photo.bytes[z+2])/3
    })))
    const change=edge.map((v,i)=>i<5||i>35?0:Math.abs(v-edge[i-4]))
    const max=Math.max(...change)
    out.bar=cap(max>11?change.indexOf(max)/88:.16,.1,.32)
    out.glassTone=quant(edge.slice(32),.5)
   }
   return out}
  if(ridge&&ratio>.49&&ratio<1.66){
   let q=ridge.quad,fw=q[1][0]-q[0][0]
   let part=face('front','Форма и рельеф передней панели',q,fw,h*.94)
   part.label='Оттенок рамы и пропорции фасада'
   let a=part.bytes,v=part.width
   const column=repeat(v,i=>avg(repeat(14,j=>{
    let p=4*(Math.floor(part.height*(.12+j*.05))*v+i)
    return .299*a[p]+.587*a[p+1]+.114*a[p+2]
   })))
   let lo=quant([...column],.1),hi=quant([...column],.85)
   let strips=edgeRuns(column,1,v-2,lo+(hi-lo)*.45)
   let spaces=strips.slice(1).map(([x],i)=>x-strips[i][0])
   if(style.wood&&hi-lo>17&&spaces.length>=6&&spaces.length<32&&quant([...spaces],.76)<quant([...spaces],.24)*1.65){
    part.slats=strips.length
    part.ribs=strips.map(([l,r])=>[l/v,(r+1)/v])
    
   }
   const glow=repeat(part.height,i=>avg(repeat(38,j=>{
    const p=4*(i*v+Math.floor(v*(.08+j*.022)))
    return Math.max(a[p],a[p+1],a[p+2])-Math.min(a[p],a[p+1],a[p+2])
   })))
   let bands=edgeRuns(glow,2,glow.length-3,Math.max(22,quant([...glow],.7)*.28)).filter(([l,r])=>r-l>glow.length*.13)
   if(bands.length&&bands.length<=4)part.bands=bands.map(([l,r])=>[(l+r)/(2*glow.length),(r-l)/(2*glow.length)])
   part.aspect=fw/h
   part.closed=hi-lo<10
   if(part.slats)part.label='Оттенок рамы и шаг реек'
   else if(part.bands?.length>1)part.label='Оттенок рамы и расположение вентиляторов'
   delete part.bytes
   return part
  }
  if(ratio>.29&&ratio<.61&&fill>.79)return {...out,kind:'front',label:'Оттенок рамы и пропорции фасада',aspect:ratio}
  out.label='Палитра рамы';return out
 }
 if(k==='gpu'){
  let rows=edgeRuns(s.row,y,Y,w*.68).sort((a,b)=>b[1]-b[0]-a[1]+a[0])
  if(!rows.length)return out
  const [t,b]=rows[0],H=b-t
  let x0=quant(Array.from(s.left.slice(t+1,b)),.64),x1=quant(Array.from(s.right.slice(t+1,b)),.33)
  if(H<h*.50||x1-x0<w*.80)return out
  ratio=(x1-x0)/H
  if(ratio<1.08||ratio>3.87||fill<.52)return out
  let xx=x0+Math.round(w*.026)
  q=rect(xx,t+1,x1-xx,H-1)
  let f=gpuFans(s,q,ratio,a.fans)
  out.wells=f?.wells||[];out.detected=f?.n||a.fans||2;out.aspect=ratio
  return face('shroud','Контур кожуха, рельеф и расположение вентиляторов',inset(q,.005,.015,.006,.018),x1-xx,H)
 }
 if(k==='ram'){
  let runs=edgeRuns(s.row,y,Y,w*.41).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))
  if(!runs.length)return out
  let [t,b]=runs[0]
  if(w/(b-t)<1.85||w/(b-t)>7.5)return out
  out.aspect=w/(b-t)
  return face('module','Контур планки и рельеф радиатора',inset(rect(x+2,t+1,w-4,b-t-2),.01,.002,.009,.086),w,b-t)
 }
 if(k==='paste'){
  if(ratio<.48&&h>96){
   let body=rect(x+w*.22,y+h*.374,w*.56,h*.58)
   return face('syringe','Цвет и маркировка шприца',body,w*.5,h*.49)
  }
  return out
 }
 if(k==='psu'){
  const peak=repeat(w,i=>s.top[i+x])
  let leftX=quant(Array.from(s.left.slice(y+Math.floor(h*.22),y+Math.floor(h*.46))),.28)
  const mx=x+peak.findIndex(t=>t===Math.min(...peak))
  const dx=mx-leftX
  if(dx>w*.2&&dx<w*.67&&ratio>.95&&ratio<2.3&&s.top[Math.round(leftX+5)]>y+h*.075){
   let ly=s.top[Math.round(leftX+5)]
   let rx=x+dx+Math.round(w*.24)
   for(let i=mx+3;i<X-3;i++){
    let t=quant(Array.from(s.top.slice(i,i+4)),.5)
    if(t<y||t>y+h*.48)break
    if(s.top[i+3]-s.top[i]>h*.057){rx=i;break}
   }
   if(s.top[Math.round(rx)]<y+h*.45){
    const ry=s.top[Math.round(rx)],low=ly+ry-y
    if(ry>y+h*.04&&low<Y-h*.16){
     let patch=[[mx,y+2],[rx,ry+2],[rx-dx,low], [leftX+3,ly+3]]
     return face('supply','Фактура верхней панели блока питания',inset(patch,.04,.06,.04,.06),w*.56,h*.58)
    }
   }
  }
  return out
 }
 if(k==='cooler'){
  if(a.aio){
   const n=Math.max(1,Math.min(3,Math.round((a.mm||240)/([140,280,420].includes(a.mm)?140:120))))
   const q=radiatorFace(s,n)
   if(q)return face('aio','Рамка и рельеф вентилятора радиатора',q,w/n,w/n)
  }else if(ratio>.56&&ratio<1.55&&fill>.48){
   let start=x+w*.253,depth=Y
   const rightX=X-Math.round(w*.038),top=s.top[rightX],low=s.bottom[rightX]
   if(top-y>h*.06&&low-top>h*.46&&low<Y-h*.09){
    let insetX=(top-y>h*.13?.48:.326),left=x+w*insetX
    let dz=(top-y>h*.13?.209:.139)*h
    const Q=[[left,top+dz],[rightX,top],[rightX,low],[left,Math.min(Y,low+dz)]]
    return face('air','Наклон рамки и рельеф вентилятора',inset(Q,.02,.015,.018,.018),rightX-left,low-top)
   }
   for(let j=Math.floor(y+h*.51);j<Y;j++)if(s.right[j]<X-.113*w||s.row[j]<w*.56){depth=j;break}
   if(depth>y+h*.6){
    out.aspect=w/h
    return face('air','Контур и лопасти вентилятора кулера',rect(start,y+h*.02,X-start-1,depth-y-h*.038),w*.87,h*.8)
   }
  }
  return out
 }
 if(k==='cpu'&&(/BOX/i.test(a.full)&&(!/OEM/i.test(a.full)))&&pal.saturation>42)return out
 if(k==='ssd'&&ratio<2.12){
  const crop=blister(s)
  if(crop)return face('ssd','Плата накопителя внутри упаковки',inset(crop,0,.012,.076,.08),w*.68,w*.19)
  out.label='Снимок в упаковке или под углом. Использована учебная форма';out.kind='pack';return out
 }
 if(fitsImage(s,k)){
  if(k==='board')out.layout=a.atx?305:244
  if(k==='ssd'){
   const gold=u=>avg(repeat(30,j=>{
    let p=4*((Math.floor(y+h*(.09+j*.027)))*s.w+Math.round(x+u*(w-1)))
    return s.px[p]>100&&s.px[p]-s.px[p+2]>38?1:0
   }))
   if(Math.max(gold(.016),gold(.025))>.47&&gold(.98)<.4){q=[q[2],q[3],q[0],q[1]];out.flip=true}
  }
  if(k==='disk'&&ratio<.92)q=[q[3],q[0],q[1],q[2]]
  out.aspect=k==='disk'&&ratio<.92?1/ratio:ratio
  const labels={fan:'Рамка и профиль лопастей',board:'Поверхность PCB и рельеф элементов',cpu:'Контур и маркировка крышки',ssd:'Поверхность накопителя и маркировка',disk:'Контур крышки и этикетка'}
  return face(k,labels[k],inset(q,.012,.01,.012,.01),k==='disk'&&ratio<.92?h:w,k==='disk'&&ratio<.92?w:h)
 }
 return out
}

function photo(url){
 return new Promise((ok,no)=>{
  const img=new Image()
  const timer=setTimeout(()=>{img.src='';no(Error('timeout'))},12000)
  img.crossOrigin='anonymous';img.referrerPolicy='no-referrer'
  img.onload=()=>{clearTimeout(timer);ok(img)}
  img.onerror=()=>{clearTimeout(timer);no(Error('unavailable'))}
  img.src=url
 })
}
export function prepare(a,force=false){
 if(!enabled||!a?.id||a.type!=='case')return
 const id=a.id,url=pictureUrl(a),failed=retries.get(id)
 if(!validImg(url)||requests.has(id))return
 if(!force&&data.get(id)?.src===url){
  const last=data.get(id);data.delete(id);data.set(id,last);return
 }
 if(!force&&failed?.url===url&&Date.now()-failed.time<60000)return
 const key=[version,id,url].join('|')
 requests.set(id,url);retries.delete(id)
 const work=async()=>{
  try{
   let result=force?null:await cache(key)
   if(!result){
    let img
    try{img=await photo(url)}
    catch(e){
     if(!navigator.onLine)throw e
     const control=new AbortController(),timer=setTimeout(()=>control.abort(),9500)
     try{
      // Refresh an older display-only cache entry, still requiring CORS permission.
      const response=await fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'reload',signal:control.signal})
      if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw e
      img=await createImageBitmap(await response.blob())
     }finally{clearTimeout(timer)}
    }
    try{result=analyze(a,segment(img))}finally{img.close?.()}
    cache(key,result)
   }
   if(pictureUrl(a)===url){
    data.set(id,populate({...result,src:url}))
    while(data.size>36)data.delete(data.keys().next().value)
   }
  }catch{
   retries.set(id,{url,time:Date.now()})
  }finally{
   requests.delete(id)
   if(pictureUrl(a)!==url)prepare(a)
   emit(a)
  }
 }
 return work()
}
