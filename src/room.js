import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const PI=Math.PI,Q=PI/2,vec=(...a)=>new T.Vector3(...a)
const canvas=(w,h,fn)=>{
 const a=document.createElement('canvas');a.width=w;a.height=h
 const c=a.getContext('2d',{willReadFrequently:true});fn(c,w,h)
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function places(c,w,h,alpha,rng){
 const pixels=c.getImageData(0,0,w,h),p=pixels.data
 for(let i=0;i<p.length;i+=4){
  const x=(rng()-.5)*alpha
  for(let j=0;j<3;j++)p[i+j]+=x
 }
 c.putImageData(pixels,0,0)
}
function fade(c,x,y,r,colors){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2)
}
function wood(c,w,h,rand){
 const grad=c.createLinearGradient(0,0,180,h)
 grad.addColorStop(0,'#81513a');grad.addColorStop(.26,'#ae7653');grad.addColorStop(.8,'#c38c64');grad.addColorStop(1,'#aa7150')
 c.fillStyle=grad;c.fillRect(0,0,w,h)
 for(let i=0;i<16;i++){
  c.fillStyle='rgba(69,32,13,'+(rand()*.095)+')';c.fillRect(0,i*h/16,w,h/16)
  c.fillStyle='#582f1a21';c.fillRect(0,i*h/16,w,1)
 }
 for(let i=0;i<1850;i++){
  const y=rand()*h,x=rand()*w-w*.43,n=w*(.05+rand()*.94),bend=Math.sin(y*.024)*7
  c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+n*.25,y+bend,x+n*.74,y-bend,x+n,y+2)
  c.strokeStyle=rand()>.46?'#6c3c22':'#ebc79c';c.lineWidth=.5+rand()*1.65;c.globalAlpha=.025+rand()*.11;c.stroke()
 }
 c.globalAlpha=1
 fade(c,200,482,939,['#ffeed069','#fff2d52f','#ffeecc00'])
 places(c,w,h,10,rand)
}
function mat(c,w,h,rand){
 c.beginPath();c.roundRect(0,0,w,h,42);c.clip()
 c.fillStyle='#263b43';c.fillRect(0,0,w,h)
 fade(c,w*.16,h*.36,w,['#70838880','#32494c20','#050e1c60'])
 places(c,w,h,12,rand)
 c.lineWidth=4;c.strokeStyle='#17262b';c.beginPath();c.roundRect(3,3,w-6,h-6,41);c.stroke()
 c.lineWidth=2;c.setLineDash([5,4]);c.strokeStyle='#8d989685';c.beginPath();c.roundRect(12,12,w-24,h-24,33);c.stroke()
 c.setLineDash([])
 for(let i=0;i<w;i+=50){
  c.fillStyle='#f4fbff0d';c.fillRect(i,23,1,h-46);c.fillRect(23,i,w-46,1)
 }
 for(let i=0;i<150;i++){
  const x=59+i*10
  c.fillStyle='#bdced077';c.fillRect(x,h-34,1.6,i%10?i%5?6:12:18)
  if(!(i%10)){c.font='15px Arial';c.fillText(i/10,x+5,h-36)}
 }
 c.font='bold 22px Arial';c.fillStyle='#bcc9ba98';c.fillText('PC  LAB',44,56)
 c.fillStyle='#ffa763';c.fillRect(144,40,26,4)
}
function windowView(c,w,h,rand){
 const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#86bedc');grad.addColorStop(.67,'#fff4db');grad.addColorStop(1,'#90adaa')
 c.fillStyle=grad;c.fillRect(0,0,w,h)
 c.filter='none'
 for(let j=0;j<22;j++){
  const x=rand()*w,y=h*(.51+rand()*.36),b=60+rand()*92
  c.fillStyle=rand()>.5?'#a0b8bb':'#a5b6c4';c.fillRect(x,y,b,h-y)
  c.fillStyle='#ffffff63'
  for(let i=0;i<10;i++)c.fillRect(x+10,y+12+i*38,b-24,16)
 }
 for(let i=0;i<545;i++){
  const x=rand()*w,y=rand()*h
  if(x>w*.27&&y<h*.78&&x<w*.88)continue
  c.fillStyle=['#567f65','#b1c689','#86b7a1','#648d80'][i%4];c.globalAlpha=.47
  c.beginPath();c.arc(x,y,5+rand()*70,0,2*PI);c.fill()
 }
 c.globalAlpha=1;c.filter='blur(10px)';c.drawImage(c.canvas,0,0);c.filter='none'
 fade(c,w*.69,h*.19,.85*w,['#fffefbea','#fffbe855','#fffde800'])
}
const shadowTexture=()=>canvas(192,192,(c,w,h)=>{
 for(let i=0;i<20;i++){
  c.fillStyle='rgba(12,8,8,'+(.002+i*i*.00029)+')'
  c.beginPath();c.roundRect(6+i*2,6+i*2,180-i*4,180-i*4,39-i*1.35);c.fill()
 }
})
export function roomKit(scene,renderer){
 let seed=309
 function rand(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const room=new T.Group(),fixed=new T.Group(),contact=new T.Group()
 room.add(fixed,contact)
 let paints=new Map(),shades=shadowTexture()
 const surface=(a)=>new T.MeshBasicMaterial({map:a})
 function solid(color){
  if(typeof color!=='number')return color
  if(!paints.has(color))paints.set(color,new T.MeshPhongMaterial({color,shininess:12,specular:0x16120f}))
  return paints.get(color)
 }
 function mesh(geo,col,x,y,z,par=fixed){
  const m=new T.Mesh(geo,solid(col));m.position.set(x,y,z);par.add(m);return m
 }
 function box(x,y,z,w,h,d,col,r=0){return mesh(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),col,x,y,z)}
 function plane(x,y,z,w,h,map,flat=false,alpha=false){
  const paint=surface(map);if(alpha){paint.transparent=true;paint.depthWrite=false}
  const m=mesh(new T.PlaneGeometry(w,h),paint,x,y,z);if(flat)m.rotation.x=-Q;return m
 }
 function rod(a,b,r,color,rt=r,n=14){
  const A=vec(...a),B=vec(...b),P=A.clone().lerp(B,.5),delta=B.sub(A)
  const m=mesh(new T.CylinderGeometry(rt,r,delta.length(),n),color,...P.toArray())
  m.quaternion.setFromUnitVectors(vec(0,1,0),delta.normalize());return m
 }
 function contactPatch(p,x,y,z,w,d,theta=0,alpha=.62){
  const m=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shades,transparent:true,depthWrite:false,opacity:alpha}),x,y,z,p)
  m.rotation.set(-Q,theta,0,'YXZ');m.renderOrder=2;return m
 }
 const oak=canvas(2048,1080,(c,w,h)=>wood(c,w,h,rand))
 const dark=0x242726,iron=0x444448,walnut=0x8e5435,cream=0xe6d7bf,brass=0xbc8449,rust=0xd65f2e
 const wall=canvas(1792,704,(c,w,h)=>{
  c.fillStyle='#466368';c.fillRect(0,0,w,h)
  fade(c,514,310,812,['#95b8ac8c','#6e8c7b54','#26364200'])
  const g=c.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#11282d55');g.addColorStop(.51,'#0a262800');g.addColorStop(.9,'#0a262842');g.addColorStop(1,'#0d282cc1')
  c.fillStyle=g;c.fillRect(0,0,w,h);places(c,w,h,9,rand)
 })
 plane(0,487,-579,3100,1550,wall)
 box(0,-463,-53,6100,22,4400,0x303336)
 for(let side of [-1,1]){
  box(side*1510,125,0,12,2770,3200,0x425553)
  box(side*842,-230,0,379,385,927,0x59453a,9)
  for(let k=0;k<3;k++){
   box(side*843,-104-k*128,470,372,122,25,0x775439,6)
   box(side*843,-84-k*128,490,99,7,18,dark,3)
  }
 }
 box(0,-23,5,2240,44,1140,walnut,12)
 plane(0,.05,5,2239,1139,oak,true)
 plane(0,-21,575.1,2226,37,oak)
 box(0,-51,3,2218,19,1111,dark,6)
 plane(191,2,46,914,874,canvas(1650,1696,(c,w,h)=>mat(c,w,h,rand)),true,true)
 // Soft bands of window light travel across both surfaces.
 const sun=canvas(1152,615,(c,w,h)=>{
  c.translate(527,258);c.rotate(-.37);c.translate(-527,-258)
  for(let j=0;j<7;j++){
   const x=51+j*96
   const line=c.createLinearGradient(x,0,x+94,0)
   line.addColorStop(0,'#ffedbc00');line.addColorStop(.24,'#ffedbc21');line.addColorStop(.86,'#ffedbc19');line.addColorStop(1,'#ffe3b100')
   c.fillStyle=line;c.fillRect(x,-86,94,776)
  }
  c.resetTransform();c.globalCompositeOperation='destination-in'
  fade(c,338,172,814,['#ffffffff','#ffffffec','#ffffff00'])
 })
 plane(0,2.29,0,2232,1131,sun,true,true).renderOrder=1
 // Window, sash and slatted blind
 plane(-657,512,-554,777,849,canvas(850,920,(c,w,h)=>windowView(c,w,h,rand)))
 for(let i of [-1040,-666,-278])box(i,518,-540,24,870,36,cream,3)
 for(let y of [101,742,935])box(-658,y,-537,792,22,38,cream,3)
 box(-660,84,-495,816,35,150,0xba9878,4)
 for(let j=0;j<9;j++)box(-657,604+j*33,-499,792,6,70,cream,2).rotation.x=.4
 for(let x of [-966,-344])box(x,763,-483,4,354,4,0xbda487)
 box(-266,450,-563,16,902,11,0x304344)
 // Perforated board, rails, brackets, drivers and combination spanners
 const peg=canvas(1000,566,(c,w,h)=>{
  c.fillStyle='#263b40';c.fillRect(0,0,w,h)
  fade(c,420,120,628,['#a1b8b746','#1022300a','#10223022'])
  for(let y=24;y<h;y+=26)for(let x=18;x<w;x+=26){
   for(let i=1;i>=0;i--){c.fillStyle=i?'#8b9992':'#142529';c.beginPath();c.arc(x,y+i*2,4.1,0,PI*2);c.fill()}
  }
  places(c,w,h,9,rand)
 })
 box(149,313,-551,718,410,28,0x213238,9)
 plane(149,313,-536,707,399,peg)
 for(let x of [-187,485])for(let y of [131,495])rod([x,y,-536],[x,y,-530],4.6,0x938677)
 box(146,530,-490,788,22,168,walnut,4)
 box(146,519,-447,734,5,8,new T.MeshBasicMaterial({color:0xffdfa2}))
 plane(146,391,-523,695,251,canvas(400,220,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffd38559');g.addColorStop(1,'#efb25500')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }),false,true)
 box(163,252,-497,244,21,59,0x252a29,3)
 for(let i=0;i<6;i++){
  const x=67+i*37,y=258+rand()*13
  rod([x,177,-491],[x,y,-491],3,0xa7b2a9)
  rod([x,y,-491],[x,y+60,-491],12,i<3?rust:dark,15)
  rod([x,y+8,-491],[x,y+36,-491],14,0x343431)
  rod([x,y+60,-491],[x,y+65,-491],14,i<3?dark:brass)
 }
 for(let j=0;j<4;j++){
  const x=-155+j*46,y=327-j*14
  box(x,y-52,-505,11,102,9,0xadb3ad,3)
  for(const n of [-1,1])mesh(new T.TorusGeometry(13,4,7,19,n>0?5.1:2*PI),0xa7aaa4,x,y+n*60-52,-505).rotation.z=n>0?2.2:0
  rod([x,y+52,-538],[x,y+52,-491],4.6,dark)
 }
 for(let j=0;j<3;j++){
  let x=344+j*52
  rod([x,387,-537],[x,387,-489],5,0xababa6)
  for(let i=0;i<4;i++){
   const loop=mesh(new T.TorusGeometry(39+i*2.6,3,6,42),j===1?0xc19d62:dark,x,310,-510+i*5)
   loop.scale.set(.57,1.53,1)
  }
  box(x+8,234,-477,13,21,12,dark,2)
 }
 // Framed print
 box(704,311,-557,273,365,23,walnut,7)
 plane(704,311,-544,259,348,canvas(350,470,(c,w,h)=>{
  c.fillStyle='#e6d6ad';c.fillRect(0,0,w,h);c.fillStyle='#cc6034';c.beginPath();c.arc(195,173,105,0,PI*2);c.fill()
  for(let i=0;i<5;i++){c.fillStyle=['#bb8c61','#946341','#68503b','#38524c','#233833'][i];c.beginPath();c.moveTo(9,440)
   for(let x=0;x<332;x++)c.lineTo(9+x,225+i*41+Math.sin(x*.018+i*5)*36+Math.sin(x*.042)*5+rand()*6)
   c.lineTo(341,445);c.closePath();c.fill()}
  places(c,w,h,18,rand)
 }))
 // Plant in a grooved terra cotta pot
 function plant(x,y,z,size){
  const at=(a,b,c)=>[x+a*size,y+b*size,z+c*size]
  rod(at(0,0,0),at(0,99,0),53*size,0xc17346,67*size,36)
  rod(at(0,93,0),at(0,110,0),69*size,0xb65d38,69*size,36)
  rod(at(0,110,0),at(0,111,0),62*size,0x35281c,62*size,36)
  for(let i=0;i<28;i++){
   let ang=i*2.39,r=(40+rand()*105),dy=270-r+rand()*90
   const pts=[],az=Math.sin(ang),ax=Math.cos(ang),len=(23+rand()*23)
   for(let n=0;n<=9;n++){
    const t=n/9,rad=r*t**1.35,Y=110+dy*Math.sin(t*1.9)-r*t*t*.57
    for(let s of [-1,0,1]){
     let w=Math.sin(PI*t)**.78*len*s
     pts.push(...at(rad*ax+w*az,Y-Math.abs(w)*.35,rad*az-w*ax))
    }
   }
   const geo=new T.BufferGeometry(),idx=[]
   for(let j=0;j<9;j++)for(let l=0;l<2;l++){let a=j*3+l;idx.push(a,a+3,a+1,a+3,a+4,a+1)}
   geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals()
   const leaf=mesh(geo,[0x3b704b,0x40643c,0x64823e,0x2f684b,0x5a9050][i%5],0,0,0);leaf.material.side=T.DoubleSide
  }
  contactPatch(fixed,x,y+1,z,215*size,218*size)
 }
 plant(-307,2,-452,1.02);plant(956,1,-441,.9)
 // Two speakers and small hardware storage
 for(let x of [-102,421]){
  box(x,72,-452,90,141,86,0x49352c,6)
  box(x,72,-407,85,136,8,0x222522,3)
  for(let [y,r] of [[48,32],[108,16]]){
   rod([x,y,-403],[x,y,-398],r,0x414345,r*.97,30)
   rod([x,y,-397],[x,y,-394],r*.81,0x161917,r*.45,30)
   mesh(new T.TorusGeometry(r*.88,2,7,32),0x111619,x,y,-397)
  }
  contactPatch(fixed,x,1,-450,186,170)
 }
 box(152,47,-460,274,92,94,0x343734,4)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const x=52+67*i,y=26+43*j
  box(x,y,-411,64,40,7,0x6a756c,2)
  box(x,y+2,-405,32,12,7,0x2b342c)
  box(x,y+4,-401,24,6,2,0xe5dbbd)
 }
 contactPatch(fixed,156,1,-447,445,163)
 // Counterbalanced desk lamp
 const base=[821,21,-306],elbow=[829,238,-319],head=[631,390,-209]
 rod([821,2,-306],[821,19,-306],76,dark,72,40);contactPatch(fixed,822,1.2,-306,260,251)
 for(let s of [-12,12]){
  const shift=a=>[a[0],a[1]+s,a[2]]
  rod(shift(base),shift(elbow),6,0x191c1b)
  rod(shift(elbow),shift(head),6,0x242827)
 }
 for(let p of [base,elbow,head]){
  rod([p[0],p[1],p[2]-15],[p[0],p[1],p[2]+14],20,dark)
  rod([p[0],p[1],p[2]+14],[p[0],p[1],p[2]+18],7,brass)
 }
 rod(head,[642,420,-223],19,dark,18)
 rod(head,[611,353,-195],30,dark,42,28)
 rod([611,353,-195],[569,310,-164],42,0x23312f,89,45)
 rod([569,310,-164],[568,308,-163],87,cream,85,45)
 rod([568,308,-163],[567,306,-162],77,new T.MeshBasicMaterial({color:0xffedc4}),76,45)
 const pool=canvas(256,256,(c,w,h)=>fade(c,128,128,128,['#ffda843d','#ffc47221','#ffc47200']))
 plane(502,2.35,-119,740,688,pool,true,true)
 // Loose hardware, tool tray
 box(-382,7,386,288,12,89,0x242724,5)
 box(-382,14,386,278,3,80,0x151918,3)
 rod([-487,27,395],[-419,27,395],12,rust,13)
 rod([-475,27,395],[-433,27,395],14,0x303432)
 rod([-419,27,395],[-297,27,395],3.5,0x9ea8a1)
 for(let j=0;j<8;j++){let x=-486+j*29;rod([x,16,365],[x,31,365],5,0x626765,4.5,6)}
 contactPatch(fixed,-382,1,388,443,148)
 for(let j=0;j<2;j++){
  const x=677+j*37
  rod([x,11,189],[x,11,321],9,j?0x3a423e:rust)
  rod([x,11,82],[x,11,189],3,0xb2b6ba)
  contactPatch(fixed,x,1,205,44,345)
 }
 // Batch solid props by material, leaving mapped surfaces independent.
 const bins=new Map()
 for(const obj of [...fixed.children]){
  if(obj.material.map)continue
  obj.updateMatrix();const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
  geo.applyMatrix4(obj.matrix);geo.deleteAttribute('uv')
  const b=bins.get(obj.material)||[];b.push(geo);bins.set(obj.material,b)
  fixed.remove(obj);if(geo!==obj.geometry)obj.geometry.dispose()
 }
 for(const [material,geos] of bins){
  const combined=mergeGeometries(geos);mesh(combined,material,0,0,0)
  geos.forEach(g=>g.dispose())
 }
 const shadows=new Map()
 // Millimetres on the same mat. Rotations are independent of the camera.
 const plan={
  case:[-451,-20,-.49,0],board:[-19,65,-.028,-Q],
  cooler:[41,-230,.035,0],psu:[454,-214,-.21,PI],
  gpu:[11,359,.052,PI],ram:[315,326,-.045,-Q],
  cpu:[220,29,-.16,-Q],ssd:[227,152,.048,-Q],
  fan:[503,19,.14,-Q],disk:[525,284,-.07,-Q],
  paste:[325,33,-.18,-Q]
 }
 function place(g,k,a,o){
  if(!plan[k])return
  let [x,z,angle,rx]=plan[k]
  g.scale.setScalar(1);g.position.set(0,0,0)
  g.rotation.set(rx,0,k==='paste'?.82:0,'YXZ')
  if(k==='cooler'){
   if(a.aio){angle=-.019;x=23;z=-239}
   else{g.rotation.set(-Q,-.8,0,'YXZ');angle=-.24;z=-224}
  }
  // Restore the real envelope for compact cases whose interior is enlarged for lessons.
  if(k==='case'&&o.plan?.build?.dims){
   const [length,height,width]=o.plan.build.dims
   g.scale.set(length/o.W,height/o.H,width/o.D)
  }
  g.updateMatrixWorld(true)
  const bounds=new T.Box3().setFromObject(g,true),dim=bounds.getSize(vec()),mid=bounds.getCenter(vec())
  const {x:W,y:H,z:D}=dim
  if(k==='case'){
   const extent=(Math.cos(angle)*W+Math.abs(Math.sin(angle))*D)/2
   x=Math.min(-438,-175-extent)
   if(D>300)angle=-.34
  }
  if(k==='cooler'&&a.aio){x=Math.max(x,W/2-175);z=-230}
  if(k==='ram'&&D>150)z=293
  if(k==='gpu'&&W>361)x=24
  g.rotateOnWorldAxis(vec(0,1,0),angle)
  const baseH=k==='case'?1:3.05
  mid.y=bounds.min.y;mid.applyAxisAngle(vec(0,1,0),angle)
  g.position.set(x,baseH,z).sub(mid)
  if(!shadows.has(k))shadows.set(k,[contactPatch(contact,x,baseH-.19,z,1,1,angle,.99),contactPatch(contact,x,baseH-.32,z,1,1,angle,.76)])
  const [shadow,pen]=shadows.get(k)
  for(let sh of [shadow,pen])sh.rotation.set(-Q,angle,0,'YXZ')
  shadow.position.set(x,baseH-.19,z)
  shadow.scale.set(W*1.49+13,D*1.48+17,1)
  pen.scale.set(W*1.68+H*.68,D*1.59+H*.72,1)
  pen.position.set(x+H*.19,baseH-.32,z+H*.138)
  g.userData.deskPoint=[x,H*.7,z]
 }
 // The other cameras use a defocused view of this same room behind the part.
 const backdrop=document.createElement('canvas');backdrop.width=820;backdrop.height=620
 const bg=backdrop.getContext('2d')
 const shot=new T.OrthographicCamera(-795,795,560,-560,1,5000)
 shot.position.set(82,1025,2000);shot.lookAt(0,89,0)
 scene.add(room)
 const rt=new T.WebGLRenderTarget(820,620)
 rt.texture.colorSpace=T.SRGBColorSpace
 const prev=renderer.getRenderTarget()
 renderer.setRenderTarget(rt);renderer.render(scene,shot)
 const bytes=new Uint8Array(820*620*4);renderer.readRenderTargetPixels(rt,0,0,820,620,bytes)
 renderer.setRenderTarget(prev);rt.dispose()
 bg.putImageData(new ImageData(new Uint8ClampedArray(bytes.buffer),820,620),0,0)
 backdrop.id='roomBlur';document.querySelector('#stage').prepend(backdrop)
 return {place,switchTo(active,items){
  room.visible=active
  for(const [k,twins] of shadows)for(let sh of twins)sh.visible=items.includes(k)
  document.querySelector('#stage').classList.toggle('atDesk',active)
 }}
}
