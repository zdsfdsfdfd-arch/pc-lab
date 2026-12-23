// Passive inlet dyes share the pressure solver's signed face fluxes.
// Use a different colour per inlet. Colours mix only between connected
// fluid cells, never between intersecting lines in screen space.
const inks=[0x37caff,0x18f5bd,0x8885ff,0x1ce4ef,0xb6ed62,0x57a1ff]
const faces=[['Сзади','Спереди'],['Снизу','Сверху'],['За платой','У боковины']]
export function transportDyes({grid,mask,pos,heat,cardHeat,source,hot,openings,card,transfer,inlet,returnAir}){
 const {F,adj,area,ports}=grid,n=mask.length
 const cpu=[],gpu=[],intakes=[],exits=new Map()
 const dyes=new Float32Array(3*n),den=new Float32Array(n)
 const weights=new Float32Array(6*n)
 const fronts=new Map()
 for(const f of openings){
  f.faceName=faces[f.axis][Number(f.side>0)]
  f.flux=0
 }
 for(const {f,u} of ports)f.flux+=Math.max(0,-F[u])
 for(const f of openings)if(f.flux>1e-7){
  const id=intakes.length
  const colour=inks[id%inks.length]
  const order=(fronts.get(f.faceName)||0)+1
  fronts.set(f.faceName,order)
  const name=f.faceName+' '+order+(f.passive?' · решётка':'')
  Object.assign(f,{id,name,colour,rgb:[colour>>16,(colour>>8)&255,colour&255].map(x=>x/255)})
  intakes.push(f)
 }
 const channels=intakes.length
 const fractions=new Float32Array(n*channels),feed=new Float32Array(n*channels)
 for(const {f,i,u} of ports){
  if(F[u]<0&&f.rgb){
   feed[channels*i+f.id]-=F[u]
  }
  if(F[u]<=0)continue
  const row=exits.get(f.faceName)||{name:f.faceName,cpu:0,gpu:0,flow:0}
  row.flow+=F[u]
  row.cpu+=F[u]*heat[i]
  row.gpu+=F[u]*cardHeat[i]
  exits.set(f.faceName,row)
 }
 const vented=transfer*(card.rearShare||0)
 if(vented>0)exits.set('Планка GPU',{name:'Планка GPU',cpu:0,gpu:vented,flow:vented})
 function shares(key){
  const rows=[...exits.values()].filter(f=>f[key]>1e-10).sort((a,b)=>b[key]-a[key])
  const sum=rows.reduce((s,f)=>s+f[key],0)
  return rows.map(f=>({name:f.name,fraction:f[key]/sum}))
 }
 // Collect heat seeds inside the porous cooling surfaces. For liquid
 // coolers the air acquires heat at the radiator, not at the CPU pump.
 const sinks=[...new Map(inlet.map(({i,u})=>[u,{i,w:F[u]}])).values()]
 const returns=[...new Map(returnAir.map(({i,u})=>[u,{i,w:-F[u]}])).values()]
 for(let i=0;i<n;i++)if(!mask[i]){
  if(source[i])cpu.push(pos(i))
  if(hot[i])gpu.push(pos(i))
  let sum=0
  for(let u=6*i;u<i*6+6;u++){
   const w=Math.max(0,-F[u])
   if(adj[u]!==i)weights[u]=w+.009*area[(u%6)>>1]
   sum+=adj[u]===i?w:weights[u]
  }
  den[i]=sum>0?1/sum:0
 }
 // Sweep both ways to reduce directional bias. If the GPU recirculates
 // its intake, return the same mixture at the fin outlets.
 const blend=new Float32Array(channels)
 for(let it=0;it<30;it++){
  blend.fill(0)
  if(transfer)for(const {i,w} of sinks)for(let c=0;c<channels;c++)blend[c]+=fractions[channels*i+c]*w/transfer
  for(let j=0;j<n;j++){
   const i=it%2?j:n-1-j
   if(!den[i])continue
   for(let c=0;c<channels;c++){
    let d=feed[channels*i+c]
    for(let u=6*i;u<i*6+6;u++)if(weights[u])d+=fractions[adj[u]*channels+c]*weights[u]
    fractions[i*channels+c]=d*den[i]
   }
  }
  for(const {i,w} of returns)for(let c=0;c<channels;c++)fractions[i*channels+c]+=w*blend[c]*den[i]
 }
 // Highlight cells where two inlet labels really coexist. A projection
 // overlap cannot create a mark. A weak, unresolved trace is ignored.
 const mixed=[]
 for(let i=0;i<n;i++){
  let sum=0,first=0,second=0,id=-1,other=-1
  for(let c=0;c<channels;c++){
   const value=fractions[i*channels+c]
   sum+=value
   if(value>first){other=id;second=first;id=c;first=value}
   else if(value>second){other=c;second=value}
   for(let j=0;j<3;j++)dyes[i*3+j]+=intakes[c].rgb[j]*value
  }
  if(sum>.5&&second>=.2*sum)mixed.push({q:pos(i),id,other,share:second/sum})
 }
 return {dyes,cpu,gpu,intakes,mixed,paths:{cpu:shares('cpu'),gpu:shares('gpu'),flow:shares('flow')}}
}
