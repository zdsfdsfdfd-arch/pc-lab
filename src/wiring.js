import * as T from 'three'

// Replace sharp bends with circular-looking corners. A global spline through
// sparse points tends to overshoot the sheet metal on long runs.
function smoothPath(pts){
 const vertices=pts.map(v=>new T.Vector3(...v)),out=[vertices[0]]
 for(let i=1;i<vertices.length-1;i++){
  const a=vertices[i-1],b=vertices[i],c=vertices[i+1]
  const ab=b.distanceTo(a),bc=b.distanceTo(c)
  if(ab<.01||bc<.01)continue
  const r=Math.min(20,ab*.44,bc*.44)
  const arc=new T.QuadraticBezierCurve3(b.clone().lerp(a,r/ab),b,b.clone().lerp(c,r/bc))
  out.push(...arc.getPoints(4))
 }
 out.push(vertices.at(-1))
 const span=[]
 for(let i=1;i<out.length;i++){
  const a=out[i-1],b=out[i],n=Math.ceil(b.distanceTo(a)/3)
  for(let j=0;j<n;j++)span.push(a.clone().lerp(b,j/n))
 }
 span.push(out.at(-1))
 return span
}

const cell=(i,j,k)=>i*65536+j*256+k
function around(grid,p){
 const x=Math.floor(p.x/12),y=Math.floor(p.y/12),z=Math.floor(p.z/12),near=[]
 for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
  const entries=grid.get(cell(i,j,k))
  if(entries)near.push(...entries)
 }
 return near
}
export function lead(o,id,pts,r){
 const grid=o.wiring??=new Map(),path=smoothPath(pts)
 // Fix both ends. Adjust the interior of a lead only where another bundle
 // occupies its route. A spatial index keeps the cost local to the bend.
 const delta=new T.Vector3(),tangent=new T.Vector3(),mid=new T.Vector3()
 const nearby=path.map(p=>around(grid,p).filter(t=>t.id!==id&&p.distanceToSquared(t.p)<(r+t.r+5)**2))
 for(let pass=0;pass<9;pass++){
  let moved=false
  for(let i=1;i<path.length-1;i++){
   if(!nearby[i].length)continue
   const a=path[i-1],b=path[i],c=path[i+1]
   if(pass)b.lerp(mid.addVectors(a,c).multiplyScalar(.5),.29)
   tangent.subVectors(c,a).normalize()
   for(const t of nearby[i]){
    const min=r+t.r+.75
    if(b.distanceToSquared(t.p)>=min*min)continue
    delta.subVectors(b,t.p)
    delta.addScaledVector(tangent,-delta.dot(tangent))
    const length=delta.length()
    if(length<.06)delta.set(0,0,1)
    b.addScaledVector(delta.normalize(),Math.min(1.5,min-length)*.75)
    moved=true
   }
  }
  if(!moved)break
 }
 // At a transverse crossing, pushing individual samples can leave a kink
 // on opposite sides of the obstacle. Move a whole bend along one common normal.
 const dirs=[new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
 const tmp=new T.Vector3()
 for(let pass=0;pass<8;pass++){
  let at=-1,depth=.02
  for(let i=1;i<path.length-1;i++){
   for(const t of nearby[i]){
    const d=r+t.r+.35-path[i].distanceTo(t.p)
    if(d>depth){depth=d;at=i}
   }
  }
  if(at<0)break
  const len=Math.min(12,5+Math.ceil(depth)),a=Math.max(1,at-len),b=Math.min(path.length-2,at+len)
  const weight=i=>Math.min(1,i/3,(path.length-i-1)/3)*(1+Math.cos(Math.PI*(i-at)/len))*.5
  let cost=Infinity,best,move
  for(const dir of dirs)for(const q of [0,1,-1,2,-2,3,-3]){
   const dist=q*(depth+1.3)
   let score=dist*dist*.025
   for(let i=a;i<=b&&score<cost;i++){
    tmp.copy(path[i]).addScaledVector(dir,dist*weight(i))
    if(Math.abs(tmp.x)>o.R-r||Math.abs(tmp.y)>o.U-r||Math.abs(tmp.z)>o.Z-r){score+=1000;break}
    for(const t of nearby[i]){
     const d=r+t.r+.65-tmp.distanceTo(t.p)
     if(d>0)score+=d*d
    }
   }
   if(score<cost){cost=score;best=dir;move=dist}
  }
  if(!move)break
  for(let i=a;i<=b;i++){
   path[i].addScaledVector(best,move*weight(i))
   nearby[i]=around(grid,path[i]).filter(t=>t.id!==id&&path[i].distanceToSquared(t.p)<(r+t.r+6)**2)
  }
 }
 register(o,{path,r,id})
 return path
}
export function register(o,trace){
 const grid=o.wiring??=new Map(),{id,r,path}=trace
 o.traces?.push(trace)
 for(const p of path){
  const key=cell(Math.floor(p.x/12),Math.floor(p.y/12),Math.floor(p.z/12))
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push({p,r,id})
 }
}

export function psuPort(o,channel,slot=0){
 const [x,y,z]=o.psu,[d,w]=o.psuSize
 // Local X points along PSU depth. The SFX carrier faces upwards.
 const modular=o.modular
 const index=({eps:0,atx:1,gpupwr:[2,3,7,6][slot],satapwr:5})[channel]||0
 const n=w<120?2:4
 const col=modular?((index%n)-(n-1)*.5)*27:w*.28
 const row=modular?(Math.floor(index/n)%2?12:-12):({eps:7,atx:1,gpupwr:-4-4*slot,satapwr:-10}[channel]||0)
 return o.compact?[x+col,y+d/2+2,z-row]:[x+d/2+2,y+row,z-col]
}

export function contact(o,key){
 for(const s of o.strips||[]){
  const jack=s.ports.find(v=>v.key===key)
  if(jack)return jack.point.map((x,i)=>{
   const end=x-s.normal[i]*6,limit=[o.R,o.U,o.Z][i]-4
   return Math.max(-limit,Math.min(limit,end))
  })
 }
 return null
}
