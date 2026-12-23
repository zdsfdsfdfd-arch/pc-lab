import * as T from 'three'

// Sample in the current XY plane. Integrate only the in-plane projection,
// but keep the full velocity norm for the colour scale (in m/s).
export const speedRamp=`
 vec3 velocityColour(float speed){
  float k=clamp(speed/2.,0.,1.)*4.;
  vec3 a=mix(vec3(.14,.33,.98),vec3(.05,.89,1.),min(1.,k));
  vec3 b=mix(vec3(.12,.94,.48),vec3(1.,.92,.19),clamp(k-2.,0.,1.));
  return mix(mix(a,b,clamp(k-1.,0.,1.)),vec3(1.,.24,.12),max(0.,k-3.));
 }`

export function vectorPlot(field,low,high,z,close){
 const width=high[0]-low[0],height=high[1]-low[1]
 const pitch=Math.max(width,height)/(close?66:74),ds=pitch*.34
 const cols=Math.ceil(width/pitch),rows=Math.ceil(height/pitch)
 const bins=Array.from({length:rows*cols},()=>[])
 const pos=[],signal=[],index=[]
 function vector(x,y){
  if(x<=low[0]||x>=high[0]||y<=low[1]||y>=high[1]||field.solid(x,y,z))return
  const [u,v,w]=field.sample([x,y,z]),len=Math.hypot(u,v)
  if(len<.012)return
  return {x,y,tx:u/len,ty:v/len,s:Math.hypot(len,w),len}
 }
 function crowded(q,spacing){
  const i=Math.floor((q.x-low[0])/pitch),j=Math.floor((q.y-low[1])/pitch)
  q.bin=bins[i+j*cols]
  for(let r=Math.max(0,j-1);r<=Math.min(j+1,rows-1);r++)
   for(let c=Math.max(0,i-1);c<=Math.min(i+1,cols-1);c++)
    for(const p of bins[c+r*cols])if((q.x-p.x)**2+(q.y-p.y)**2<(pitch*spacing)**2)return true
  return false
 }
 function walk(p,sign){
  const line=[]
  for(let i=0;i<90;i++){
   const h=ds*sign
   const m=vector(p.x+p.tx*h*.5,p.y+p.ty*h*.5)
   if(!m)break
   const q=vector(p.x+m.tx*h,p.y+m.ty*h)
   if(!q||q.tx*p.tx+q.ty*p.ty<.32||crowded(q,.77))break
   if(line.some((v,j)=>j<i-5&&(v.x-q.x)**2+(v.y-q.y)**2<ds**2))break
   line.push(q);p=q
  }
  return line
 }
 // Low discrepancy seeds keep the picture reproducible while scrubbing.
 for(let n=1;n<rows*cols*3;n++){
  const p=vector(low[0]+width*(n*.618033989%1),low[1]+height*(n*.75487766%1))
  if(!p||crowded(p,1))continue
  const line=[...walk(p,-1).reverse(),p,...walk(p,1)]
  if(line.length<5)continue
  const mean=line.reduce((v,q)=>v+q.len,0)/line.length
  const phase=n*.328119%1
  for(let j=0;j<line.length;j++){
   const q=line[j],i=pos.length/3
   q.bin.push(q)
   for(const k of [-1,1]){
    pos.push(q.x-k*q.ty*pitch*.43,q.y+k*q.tx*pitch*.43,z)
    signal.push(k,j*ds/(pitch*4.1)+phase,q.s,mean)
   }
   if(j)index.push(i-2,i-1,i,i,i-1,i+1)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('arrow',new T.Float32BufferAttribute(signal,4))
 geometry.setIndex(index)
 return geometry
}
export function vectorLayer(uniforms){
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 arrow;
   varying vec4 path;
   void main(){
    path=arrow;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:speedRamp+`
   varying vec4 path;
   uniform float phase;
   void main(){
    float u=fract(phase*.011*min(path.w,2.)-path.y);
    float edge=abs(path.x);
    float wing=4.5*u*(1.-step(.22,u));
    float line=.24+.09*(1.-u);
    float aa=clamp(.65*fwidth(path.x),.045,.5);
    float opacity=1.-smoothstep(max(0.,max(wing,line)-aa),max(wing,line)+aa,edge);
    float trail=1.-smoothstep(.38,.96,u);
    vec3 color=velocityColour(path.z);
    gl_FragColor=vec4(color,opacity*(.42+.56*trail));
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(new T.BufferGeometry(),mat)
 mesh.renderOrder=191
 return mesh
}
