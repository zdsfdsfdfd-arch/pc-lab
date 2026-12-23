// Cartesian control volumes. Positive F[i,side] leaves cell i (m³/s).
// Every interior face is evaluated once, including the pressure correction.
// The opposite face gets exactly the negative flux. Walls have no entry.
export function pressureGrid(size,delta,mask){
 const [nx,ny,nz]=size,n=nx*ny*nz
 const d=delta.map(x=>x*.001),volume=d[0]*d[1]*d[2],area=d.map(x=>volume/x)
 const buf=()=>new Float64Array(n)
 const faces=()=>new Float64Array(6*n)
 const adj=new Int32Array(n*6),F=faces(),K=faces(),drag=faces(),jump=faces()
 const P=buf(),diag=buf(),r=buf(),z=buf(),p=buf(),Ap=buf(),axes=[1,nx,nx*ny]
 const v=[buf(),buf(),buf()],predict=[buf(),buf(),buf()]
 const cross1=faces(),cross2=faces()
 const ports=[],rho=1.19,dt=.024
 for(let i=0;i<n;i++)adj.fill(i,6*i,6*i+6)
 for(let i=0;i<n;i++){
  const h=6*i
  if(mask[i])continue
  for(let a=0;a<3;a++){
   const j=i+axes[a]
   if(Math.floor(i/axes[a])%size[a]===size[a]-1||mask[j])continue
   adj[h+2*a+1]=j;adj[j*6+a*2]=i
  }
 }
 // Preconditioned conjugate gradients for the pressure Schur complement.
 // A pressure datum is provided by each open port. Closed pockets start
 // from rest, and a null constant pressure mode cannot drive a flux.
 function project(limit,tol){
  let rz=0,r2=0,steps=0
  for(let i=0,h=0;i<n;i++,h+=6){
   let residual=0,sum=0
   for(let u=h;u<h+6;u++){
    const j=adj[u]
    residual-=F[u]+K[u]*(P[i]-(j===i?0:P[j]))
    sum+=K[u]
   }
   diag[i]=sum
   r[i]=residual
   p[i]=z[i]=sum?residual/sum:0
   rz+=residual*z[i];r2+=residual**2
  }
  while(steps<limit&&r2>tol*tol&&rz>1e-28){
   let pAp=0
   for(let i=0,h=0;i<n;i++,h+=6){
    let ap=diag[i]*p[i]
    for(let u=h;u<h+6;u++)if(adj[u]!==i)ap-=K[u]*p[adj[u]]
    Ap[i]=ap
    pAp+=ap*p[i]
   }
   if(pAp<1e-28)break
   const alpha=rz/pAp
   let next=0
   r2=0
   for(let i=0;i<n;i++){
    P[i]+=alpha*p[i]
    r[i]-=alpha*Ap[i]
    z[i]=diag[i]?r[i]/diag[i]:0
    next+=r[i]*z[i];r2+=r[i]**2
   }
   const beta=next/rz
   for(let i=0;i<n;i++)p[i]=z[i]+beta*p[i]
   rz=next;steps++
  }
  return steps
 }
 function solve(steps=14){
  // Angular momentum enters through the same inflow faces as mass.
  // The projection redistributes it around obstacles like axial momentum.
  for(const {u,t1=0,t2=0} of ports){cross1[u]=t1;cross2[u]=t2}
  let iterations=0
  // A limited number of pseudo-time steps for momentum, then a tight
  // continuity solve. This is not a converged turbulence simulation.
  for(let it=0;it<steps;it++){
   for(let i=0,h=0;i<n;i++,h+=6){
    if(mask[i])continue
    // Bounded upwind momentum transport with local implicit outflow.
    const mass=volume/dt
    let x=mass*v[0][i],y=mass*v[1][i],z=mass*v[2][i],den=mass
    for(let u=h;u<h+6;u++){
     const j=adj[u],f=Math.max(0,-F[u])
     if(j!==i){
      const w=f+area[(u-h)>>1]*.019
      den+=w;x+=w*v[0][j];y+=w*v[1][j];z+=w*v[2][j]
     }else if(f){
      const a=(u-h)>>1,s=(u%2?-1:1)*f*f/area[a]
      den+=f
      const b=cross1[u]*f,c=cross2[u]*f
      if(!a){x+=s;y+=b;z+=c}
      else if(a===1){y+=s;z+=b;x+=c}
      else{z+=s;x+=b;y+=c}
     }
    }
    predict[0][i]=x/den;predict[1][i]=y/den;predict[2][i]=z/den
   }
   for(let i=0,h=0;i<n;i++,h+=6)for(let a=0;a<3;a++){
    const u=h+2*a+1,j=adj[u]
    if(j===i)continue
    const t=j*6+2*a,g=dt/(rho*d[a])
    const w=area[a]/(1+g*drag[u])
    K[u]=K[t]=g*w
    F[u]=w*((predict[a][i]+predict[a][j])*.5+g*jump[u])
    F[t]=-F[u]
   }
   // Newton tangent of p_cell + fan head = resistance * u * |u|.
   // With a blocked intake the added loss applies only to entering air.
   for(const port of ports){
    const {u,a,R,head,blocked,fraction=1}=port
    const old=it?F[u]/(area[a]*fraction):Math.sign(head)*Math.sqrt(Math.abs(head)/R)
    const resistance=R+(blocked&&(old<0||(!old&&P[port.i]+head<0))?190:0)
    const slope=resistance*2*Math.max(.12,Math.abs(old))
    K[u]=fraction*area[a]/slope
    F[u]=K[u]*(head+slope*old-resistance*old*Math.abs(old))
   }
   iterations+=it===steps-1?project(230,1e-10):project(18,1e-10)
   for(let i=0,h=0;i<n;i++,h+=6){
    if(mask[i])continue
    for(let a=0;a<3;a++){
     const u=h+2*a+1,j=adj[u]
     if(j!==i){
      F[u]+=K[u]*(P[i]-P[j])
      F[j*6+2*a]=-F[u]
     }
    }
   }
   for(const {u,i} of ports)F[u]+=K[u]*P[i]
   for(let i=0;i<n;i++)for(let a=0;a<3;a++){
    const u=6*i+2*a
    v[a][i]=(F[u+1]-F[u])/(2*area[a])
   }
  }
  let sum=0,worst=0
  for(let i=0;i<n;i++){
   let residual=0
   for(let u=6*i;u<6*i+6;u++)residual+=F[u]
   worst=Math.max(worst,Math.abs(residual));sum+=Math.abs(residual)
  }
  return {iterations,worstCell:worst*3600,absoluteResidual:sum*3600}
 }
 return {F,K,adj,area,ports,drag,jump,v,solve}
}
