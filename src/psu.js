import * as T from 'three'
import {supply} from './hardware'
// A punched sheet built from cells with through holes and a dark inner wall.
// Non-indexed attributes match the batches used by the rest of the scene.
function lattice(p,mesh,x,y,z,w,h,pitch,color,oct=0){
 const points=[],r=pitch/Math.sqrt(3),a=r*.77,step=1.5*r
 const quad=(a,b,c,d)=>points.push(...a,...b,...c,...a,...c,...d)
 for(let row=-Math.floor(h/(2*step));row<=h/(2*step);row++){
  const v=row*step
  for(let col=-Math.floor(w/(2*pitch));col<=w/(2*pitch);col++){
   const u=(col+(Math.abs(row)%2)*.5)*pitch
   if(Math.abs(u)+pitch*.5>w/2||Math.abs(v)+r>h/2||oct&&Math.abs(u)+Math.abs(v)>oct)continue
   const at=(j,d,depth)=>[u+Math.cos((j+.5)*Math.PI/3)*d,v+Math.sin((j+.5)*Math.PI/3)*d,depth]
   for(let j=0;j<6;j++){
    quad(at(j,r+.012,0),at(j+1,r+.012,0),at(j+1,a,0),at(j,a,0))
    quad(at(j,a,0),at(j+1,a,0),at(j+1,a,-.9),at(j,a,-.9))
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(points.length/3*2),2))
 geo.computeVertexNormals();geo.userData.temp=true
 mesh(p,geo,color,x,y,z)
}

export function psuBuilder({box,group,circ,torus,face,screw,mesh,wire,wheel,label}){
 const Q=Math.PI*.5,PI=Math.PI,black=0x090b0e,steel=0x727b85,gun=0x3c434a
 function octagon(p,d,D,W,col,trim,gl){
  const r=d/2,bevel=.44*r
  const shape=new T.Shape()
  const pts=[[-D/2,-W/2],[D/2,-W/2],[D/2,W/2],[-D/2,W/2]]
  pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y))
  shape.closePath()
  const corners=[[-r+bevel,-r],[r-bevel,-r],[r,-r+bevel],[r,r-bevel],[r-bevel,r],[-r+bevel,r],[-r,r-bevel],[-r,-r+bevel]]
  const hole=new T.Path()
  corners.forEach(([x,y],i)=>i?hole.lineTo(x,y):hole.moveTo(x,y))
  hole.closePath();shape.holes.push(hole)
  const geo=new T.ExtrudeGeometry(shape,{depth:1.6,bevelEnabled:false})
  geo.userData.temp=true;mesh(p,geo,col,0,0,-1.65)
  for(const [i,[x,y]] of corners.entries()){
   const [a,b]=corners[(i+1)%8]
   box(p,trim,(x+a)*.5,(y+b)*.5,.04,Math.hypot(a-x,b-y)+.48,1.44,.98,.35).rotation.z=Math.atan2(b-y,a-x)
  }
  if(gl)lattice(p,mesh,0,0,-.3,d+4,d+4,6,trim,r*2-bevel)
  else for(let j=-r+3;j<r;j+=6.4){
   const span=Math.min(r,2*r-bevel-Math.abs(j))
   box(p,trim,j,0,-.56,2.2,span*2+.34,2.2,.71)
  }
 }
 function socket(p,x,y,n,tag,modern=false){
  const pitch=modern?3.4:4.1,w=pitch*n+1.9
  box(p,0x111317,x,y,1,w,11.5,2,.75)
  box(p,gun,x,y,2.15,w-.64,10.85,.7,.48)
  box(p,black,x,y+Math.sign(y)*6.2,1.3,5.1,2.5,2.4,.43)
  for(let j=0;j<n;j++)for(const k of [-1,1]){
   const px=x+(j-(n-1)*.5)*pitch,py=y+k*2.22
   box(p,black,px,py,2.52,pitch-.46,3.91,.36,j%2&&k===1?.71:.18)
   box(p,0x897861,px,py,2.76,.85,1.31,.22,.11)
  }
  if(modern){
   box(p,black,x,y+5.1,2.46,12,1.99,1.1)
   for(let i=0;i<4;i++)box(p,0xc29d5b,x+(i-1.5)*2.44,y+5.17,3.06,.84,.82,.21)
  }
  if(tag)label(p,tag,x,y+Math.sign(y)*10.69,.8,Math.min(w+2,tag.length*2.48),3.35,'#e2e7ed')
 }
 function sidePanel(p,a,D,H,W,brand,mark,trim,gl,bn){
  const panel=group(p,0,0,W/2+.04)
  const tight=H<55,band=/gold/i.test(a.cert)?0xd6ad65:/bronze/i.test(a.cert)?0xbd8866:0x8694a0
  const w=D-11,h=H-12
  box(panel,0x17191e,0,0,.12,w,h,.54,1.1)
  if(bn){
   for(let i=-9;i<=9;i++){
    const x=i*(w-15)/19
    for(const k of [-1,1]){
     box(panel,0x080a0c,x,k*h*.312,.51,3.25,h*.285,.31,.14)
     box(panel,0x45474c,x+1.41,k*h*.312,.59,.48,h*.28,.33)
    }
   }
   for(const k of [-1,1])for(const v of [-1,1]){
    box(panel,steel,k*w*.41,v*h*.173,.73,2.7,h*.425,.5).rotation.z=-k*v*.67
    box(panel,gun,k*w*.446,v*h*.15,.72,4,h*.399,.48).rotation.z=-k*v*.65
   }
   label(panel,'MAG',0,0,.8,31,10,'#dce0e4')
   for(const k of [-1,1])for(let j=0;j<3;j++)
    box(panel,steel,k*(22+j*6),0,.84,3.6,9,.5).rotation.z=-.58
   box(panel,0x191c21,0,-h*.325,.74,55,15,.92,.41)
   label(panel,mark,0,-h*.325,1.3,42,8.4,'#dfe3ea')
  }else{
   for(const j of [-1,1]){
    box(panel,gl?gun:band,0,j*h*.425,.52,w*.89,1.2,.33)
    for(let i=0;i<6;i++)box(panel,trim,j*(w*.4-4*i),j*h*.367,.76,1.5,h*.11,.38).rotation.z=.7
   }
   label(panel,brand,-w*.255,0,.79,w*.29,Math.min(14,h*.28),'#ebedf3')
   box(panel,trim,-w*.067,0,.77,.8,h*.49,.27)
   label(panel,mark,w*.19,gl?h*.05:h*.058,.86,w*.41,Math.min(14,h*.31),'#f5f6f9')
   label(panel,gl?'PCIE5':a.cert?'80 PLUS  '+String(a.cert).toUpperCase():'POWER SUPPLY',w*.174,-h*.18,.83,w*.33,h*.118,'#cbd4db')
   if(gl&&!tight)label(panel,'MAG',w*.092,h*.246,.86,w*.17,h*.105)
  }
  for(const j of [-1,1])for(const k of [-1,1])screw(panel,j*(D/2-3.6),k*(H/2-4.4),.11,1.52)
 }
 function backPlate(p,W,H,trim,bn,grille){
  const x=W/2-24,y=H*.17,wide=W>112,sw=wide&&bn
  const {width:ventW,offset:l}=grille
  face(p,l,0,.05,ventW+2,H-8,.66,black,[],1)
  lattice(p,mesh,l,0,1.75,ventW,H-9,4.7,trim)
  if(sw){
   for(const q of [-1,1]){
    const a=H/2-(q===1?32:21)
    box(p,black,x-15,q*(H/2-4-a*.5),.48,68,a,.8)
    lattice(p,mesh,x-15,q*(H/2-4-a*.5),1.75,68,a,4.7,trim)
   }
  }
  // Socket origin matches the AC lead target in rearLayout.
  face(p,x,y,.23,39,23,2.24,0x111419,[],5.1)
  const shell=group(p,x,y,2.63)
  face(shell,0,0,0,28,19,.56,0x494d51,[],3.7)
  face(shell,0,0,.56,26,17,.54,0x050608,[],3.34)
  for(let j=-1;j<=1;j++)box(shell,0xb4baba,j*7.5,j?-2.35:3.25,1.85,1.72,4.75,1.58,.3)
  for(const i of [-1,1])screw(shell,16*i,0,-.15,1.83)
  const ax=sw?x-31:x,ay=sw?0:-H*.215
  box(p,black,ax,ay,1.25,sw?16:21,sw?23:15,2.65,1.55)
  const key=group(p,ax,ay,3.51)
  if(sw)key.rotation.z=-Q
  key.rotation.y=.16
  box(key,0x35383f,0,0,0,18.4,11.6,2.58,1.2)
  torus(key,0xd8ddde,-4,0,1.33,2.12,.31)
  box(key,0xe1e4e6,4,0,1.34,.65,4.38,.22)
  if(H>=62&&!sw)label(p,'AC INPUT',x,0,.9,19,3.22)
  for(const a of [-1,1])for(const b of [-1,1])screw(p,a*(W/2-5),b*(H/2-5),1,2.1)
 }
 function rating(p,D,W,H,a,brand,mark,form){
  const t=group(p,0,H/2+.3,0);t.rotation.x=-Q
  const tone=0x99a0a7,shade='#d4d8da'
  box(t,0x15191b,0,0,.12,D*.83,W*.69,.4,.2)
  label(t,brand+'   '+mark,0,W*.253,.48,D*.58,W*.087,shade)
  for(let j=-2;j<=2;j++)box(t,tone,0,W*.062*j,.39,D*.76,.46,.14)
  for(let j=-2;j<=2;j++)box(t,tone,j*D*.15,0,.39,.36,W*.245,.12)
  for(const [i,word] of ['DC','+3.3V','+5V','+12V','+5VSB'].entries())
   label(t,word,(i-2)*D*.15,W*.092,.52,D*.118,W*.039,shade)
  for(let j=0;j<3;j++)
   label(t,[form+' POWER SUPPLY',a.watt?'TOTAL POWER    '+a.watt+' W':'DC OUTPUT','AC INPUT    ~    DC OUTPUT'][j],0,(.031-j*.061)*W,.5,D*.42,W*.041,shade)
  for(let i=0;i<34;i++)box(t,0xccccd1,-D*.36+i*D*.0087,-W*.232,.45,.32+(i*7%5)*.112,W*.089,.21)
  label(t,'MODEL   /   '+mark,D*.185,-W*.232,.53,D*.275,W*.051)
 }
 return function powerSupply(p,a,loose){
  const {dims:[D,W,H],modular,fan:f,form,grille}=supply(a)
  const w=!!a.white,col=w?0xe2e3e7:0x272b31,trim=w?0xb9c1ca:0x454b52
  const brand=String(a.brand||a.name.split(' ')[0]).toUpperCase()
  const series=/\bA\d{3,4}(BN|GL)\b/i.exec(a.name),gl=series?.[1].toUpperCase()==='GL',bn=series?.[1].toUpperCase()==='BN'
  const mark=series?series[0].toUpperCase():a.watt?a.watt+' W':form
  const bottom=group(p,0,-H/2,0);bottom.rotation.x=Q
  box(p,col,0,6,0,D,H-12,W,1.65)
  for(const i of [-1,1]){
   box(p,col,i*(D/2-1.3),-H/2+7,0,2.6,14,W)
   box(p,col,0,-H/2+7,i*(W/2-1.5),D-4,14,3)
   box(p,trim,0,-H/2+8,i*(W/2+.1),D-4,.67,.43)
   for(const k of [-1,1])box(p,trim,k*(D/2-4),1,i*W/2,.59,H-15,.54)
  }
  const d=Math.min(f,D-9,W-10),r=d/2
  if(gl||bn)octagon(bottom,d,D-1,W-1,col,trim,gl)
  else face(bottom,0,0,-2,D-1,W-1,2,col,[[0,0,r]],2.3)
  circ(bottom,black,0,0,-11.4,r,1,Q,0,64)
  wheel(bottom,0,0,-6.7,d-4,{w:false,num:f<=92?7:9,mode:-1})
  if(!gl&&!bn){
   torus(bottom,trim,0,0,.05,r+.8,1.3)
   if(/rm\d|corsair|rog|tuf/i.test(a.name)){
    for(let x=-r+4;x<r;x+=4.5)box(bottom,trim,x,0,.51,1.25,2*Math.sqrt(r*r-x*x),1.3)
   }else{
    for(let i=14;i<r;i+=5.3)torus(bottom,w?steel:0x60666b,0,0,.94,i,.86)
    for(const i of [-1,1])box(bottom,trim,0,0,.6,d*1.05,2.6,2).rotation.z=i*PI/4
   }
  }
  const hub=Math.min(15,d*.17)
  circ(bottom,col,0,0,1.36,hub,2.2)
  torus(bottom,trim,0,0,2.51,hub-.68,.5)
  label(bottom,brand,0,0,2.58,Math.min(22,d*.22),Math.min(7,d*.075),w?'#1f2126':'#ebedee')
  for(const i of [-1,1])for(const j of [-1,1]){
   screw(bottom,i*(D/2-6),j*(W/2-6),.27,2.31)
   if(d>85)screw(bottom,i*r*.885,j*r*.885,.46,2.16)
  }
  sidePanel(p,a,D,H,W,brand,mark,trim,gl,bn)
  const reverse=group(p);reverse.rotation.y=PI
  sidePanel(reverse,a,D,H,W,brand,mark,trim,gl,bn)
  const rear=group(p,-D/2,0,0);rear.rotation.y=-Q
  backPlate(rear,W,H,trim,bn,grille)
  const sockets=group(p,D/2,0,0);sockets.rotation.y=Q
  if(modular){
   const nx=W<120?2:4
   for(const [index,[count,title]] of [[4,'CPU'],[5,'ATX'],[gl?6:4,gl?'12V-2x6':'PCI-E'],[4,'PCI-E'],[9,'MB'],[3,'SATA'],[4,'CPU / PCI-E'],[4,'PCI-E']].entries()){
    if(index>=nx*2)break
    const y=index<nx?-12:12,x=(index%nx-(nx-1)/2)*27
    socket(sockets,x,y,count,H<52?'':title,index===2&&gl)
   }
   if(W>=146)for(const j of [-1,1])socket(sockets,62,j*12,3,'SATA')
   if(H>75)label(sockets,brand,-W*.31,H*.381,.75,23,7.2)
   for(const i of [-1,1])for(const j of [-1,1])screw(sockets,i*(W*.5-6),j*(H*.5-6),.51,2.13)
  }else{
   const r=H>55?12:8,x=W*.28
   torus(sockets,black,x,0,1,r,2.12)
   torus(sockets,gun,x,0,2,r-2,.8)
   circ(sockets,black,x,0,1,r,1)
   if(loose){
    // A tied, folded loom with a keyed plug. Leave the moving side clear.
    const end=-W*.31
    for(let j=0;j<10;j++){
     const v=(j-4.5)*1.86
     wire(sockets,[0x24292e,0x14191f,0x383b41][j%3],
      [[x+v*.43,v,1],[x+v*.55,v,11],[x-9,v,20+v*.36],[x-29,v,22+v*.36],[end+15,v,17.8],[end,v,15]],.86)
    }
    box(sockets,black,x-23,0,22,5,18.8,9,1.2)
    box(sockets,gun,x-23,-6,26,4,4,2,.5)
    const plug=group(sockets,end,0,15);plug.rotation.y=-Q
    box(plug,black,0,0,2,11,19,10,1)
    box(plug,gun,6,0,3,3,7,12,.52)
    for(const i of [-1,1])for(let j=0;j<4;j++){
     box(plug,0x37393c,i*2.23,(j-1.5)*4.23,9,3.98,3.97,7,.38)
     box(plug,black,i*2.23,(j-1.5)*4.23,12.6,3.28,3.17,.41)
    }
    if(H>=60&&W>=115){
     for(const k of [-1,1]){
      const n=k>0?12:4,cy=k*H*.325,base=-W*.112
      for(let i=0;i<n;i++){
       const pitch=(i-(n-1)/2)*4
       const row=(i-(n-1)/2)*1.48
       wire(sockets,i%2?0x20252c:0x363b43,
        [[x+6*k,row,1.1],[x+k*6,row,13],[x+4*k+row*.36,cy*.64,18],
         [x-6+row,cy*.93,17],[base+pitch+4,cy,6.7],[base+pitch,cy,9.4]],.72)
      }
      const end=group(sockets,base,cy,14)
      box(end,0x14171c,0,0,-1,n*4+2,11,9,1)
      box(end,gun,0,6.4,0,7.2,2.6,12,.61)
      for(let i=0;i<n;i++)for(const h of [-2,2]){
       const px=(i-(n-1)/2)*4
       box(end,0x33383c,px,h,6,3.89,3.89,6.4,.38)
       box(end,black,px,h,9.2,2.97,2.97,.36,.4)
      }
     }
    }
   }
  }
  rating(p,D,W,H,a,brand,mark,form)
 }
}
