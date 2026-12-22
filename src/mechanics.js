import * as T from 'three'
import {graphics,gpuPorts,supply,record,storage,processorSize,memorySize,measurePart} from './hardware'
const PI=Math.PI,Q=PI/2,tau=2*PI
const dark=0x14171c,black=0x080a0e,al=0xb5bbc3,gun=0x3e444b,gold=0xd3a154
export function machine({group,box,plane,circ,torus,wire,label,mesh,screw,vent,rotor,light,rgbLine}){
 // All face coordinates are local to the metal plate. Cutouts expose separate moving parts.
 function face(p,x,y,z,w,h,d,col,holes=[],cut=5){
  const u=w/2,v=h/2,r=Math.min(cut,v*.74,u*.74)
  const shape=new T.Shape()
  shape.moveTo(-u+r,-v)
  for(const [a,b] of [[u-r,-v],[u,-v+r],[u,v-r],[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r],[-u+r,-v]])shape.lineTo(a,b)
  for(const [px,py,radius] of holes){
   const hole=new T.Path();hole.absarc(px,py,radius,0,tau,true);shape.holes.push(hole)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:32})
  geo.userData.temp=true
  return mesh(p,geo,col,x,y,z)
 }
 function wheel(p,x,y,z,diameter,options){
  const u=rotor(p,x,y,z,diameter*1.08,{...options,wheel:true})
  u.scale.z*=.62
  return u
 }
 function graphicsCard(p,a,mode){
  const {dims:[L,H,D],fans,white:w,brand,label:title,finish:m,io,blower,low}=graphics(a)
  const top=16,base=top-D,mid=top-D/2
  const off=L/2,high=H/2
  const steel=m==='s'||m==='g',accent=m==='r'?0xb53026:m==='o'?0xbd8f50:m==='v'?0x909597:m==='i'?0x846bbd:steel?0x8a939e:w?0xced5dd:0x414853
  const col=w?0xe7e8ec:m==='s'?0x9ea3ac:m==='g'?0x434952:0x22252b
  const trim=w?0xbfc8cf:steel?0x363b45:0x333943
  const cover=group(p,0,base,0);cover.rotation.x=Q
  const qty=blower?1:fans
  const pitch=(L-12)/Math.max(qty,1)
  const dia=Math.min(H-14,pitch-4,blower?78:low?68:108)
  const holes=Array.from({length:qty},(_,i)=>[blower?off-dia*.67:(i-(qty-1)/2)*pitch,0,dia*.5+1])
  const sunk=Math.min(19,D*.44)
  // Bare PCB, power stages and parallel aluminium cooling fins.
  box(p,0x171d20,-2,top-5,0,L-9,1.7,H-8)
  const finH=Math.max(4,D-sunk-7)
  for(let i=0;i<(L-13)/2.7;i++){
   const x=-off+8+i*2.7
   if(Math.abs(x)<6||Math.abs(x-L*.28)<2)continue
   box(p,i%4?0x656d76:0x999fa6,x,top-7-finH/2,0,.91,finH,H-11)
  }
  for(const j of [-1,1]){
   circ(p,0xa9a19a,0,top-10,j*(high-12),2.3,L-22,0,0,10).rotation.z=Q
   wire(p,0x999597,[[-off+14,top-8,j*(high-18)],[-off+6,top-11,j*(high-16)],[-off+7,top-12,j*(high-9)],[-off+16,top-12,j*(high-7)]],2.1)
  }
  face(cover,0,0,-sunk,L-5,H-3,sunk-6,col,holes,m==='a'||m==='r'?14:7)
  for(const [i,[x,y,r]] of holes.entries()){
   const rim=group(cover,x,y,-5.3)
   torus(rim,black,0,0,-2,r-.5,1.55)
   torus(rim,trim,0,0,0,r+.65,1)
   wheel(rim,0,0,-1.6,dia-2,{num:blower?21:/GIGABYTE/.test(brand)?11:9,offset:i*.36,mode:m==='i'&&!a.rtx?mode:-1,w,brand})
   torus(rim,w?0xc5c6c7:0x515861,0,0,3.35,dia*.116,.52)
   if(!a.rtx&&(m==='o'||m==='i'||m==='v'))torus(rim,mode>=0&&m!=='o'?light(0x8fbcfc):accent,0,0,.5,r+1.25,.71)
  }
  if(!qty){
   for(let i=0;i<L-11;i+=4)box(cover,gun,i-off+6,0,-3.2,1.7,H-10,6)
  }
  if(blower)for(let j=0;j<11;j++)box(cover,trim,-off+11+j*6,0,-5.5,2,H*.67,1).rotation.z=-.37
  for(const s of [-1,1]){
   if(qty)for(let i=1;i<qty;i++){
    const x=(i-qty/2)*pitch
    for(let j=0;j<(steel?4:2);j++)box(cover,j?trim:accent,x+j*4-5,s*(high-17),-5.2,2,21,1.8).rotation.z=s*.41
   }
   if(!qty)continue
   for(const end of [-1,1]){
    const x=end*(off-17),y=s*(high-13)
    box(cover,accent,x,y,-5.2,21,3.2,1.4).rotation.z=-s*end*.61
    screw(cover,end*(off-9),s*(high-10),-5.7,1.85)
   }
   if(steel||m==='a')box(cover,trim,0,s*(high-5.3),-5.4,L-55,3,1.5)
  }
  // Rear reinforcement plate and airflow opening.
  const back=group(p,0,top-2.6,0);back.rotation.x=-Q
  face(back,0,0,0,L-5,H-4,2.1,w?0xdbdce1:0x282c31,[],5)
  const cx=-off+Math.min(88,L*.48)
  for(const j of [-1,1]){
   box(back,trim,cx,0,3,Math.min(82,H*.78),7,2.2).rotation.z=j*.73
   for(const s of [-1,1]){
    screw(back,cx+s*Math.min(29,H*.26),j*Math.min(26,H*.26),4,2.25)
    screw(back,s*(off-10),j*(high-10),2.7,2.2)
   }
  }
  if(L>=180)for(let i=0;i<9;i++){
   const x=off-65+i*5.7
   box(back,black,x,-4,2.3,3.6,H*.54,.6).rotation.z=-.31
   box(back,gun,x+1,-4,2.7,.6,H*.54,.4).rotation.z=-.31
  }
  label(back,title,-L*.095,-high+17,2.52,Math.min(86,L*.36),9,w?'#33383b':'#dddddc')
  // Gold fingers, separated by the PCIe key.
  const origin=-off+42,length=Math.min(87,L-49)
  box(p,0x15272a,origin+length/2,top-4,-high-1,length,1.8,12,.6)
  for(let j=0;j<length-1;j++){
   if(j===12||j===13)continue
   for(let s of [-1,1])box(p,gold,origin+j+1,top-4+s,-high-3,.76,.19,j===10?5:7)
  }
  const side=group(p,0,mid,high-1)
  box(side,col,-L*.12,0,0,L*.7,D*.54,2,1.1)
  label(side,brand,-L*.342,0,1.1,L*.166,Math.min(10,D*.26),w?'#1d1f21':'#e3e8e9')
  label(side,title,-L*.03,0,1.2,L*.33,Math.min(12,D*.28),w?'#111719':'#f1f6fb')
  box(side,m==='i'&&mode>=0?light(0x9bbdfc):accent,-L*.23,-D*.21,1.3,L*.41,1.15,.9)
  if(a.rtx&&m==='i')for(let i=-1;i<=1;i++){
   for(const s of [-1,1])box(cover,mode>=0?light(0x9ebcfc):trim,i*5,s*(high-9),-4.6,2.1,9,1.5).rotation.z=-.5
  }
  if(a.pins!=='нет'&&!low){
   for(const {pins,dx} of gpuPorts(a)){
    const count=pins===16?6:pins/2,xx=L*.328+dx
    box(side,black,xx,3,0,count*4.1+3,11,3,1.5)
    for(let i=0;i<count;i++)for(let j=0;j<2;j++)box(side,gun,xx+(i-(count-1)/2)*4,1+4*j,1.8,2.9,2.9,1)
    if(pins===16)box(side,gun,xx,9,0,12,2,3)
   }
  }
  const span=Math.min(119,H-4),rail=group(p,-off,mid,-high+2+span/2);rail.rotation.y=-Q
  box(rail,0x959ba1,0,0,0,span,D+2,2,1)
  const sockets=io||(low?'HV':'DDDH')
  const step=Math.min(24,(span-8)/sockets.length)
  for(const [i,id] of [...sockets].entries()){
   const x=(i-(sockets.length-1)/2)*step,hdmi=id==='H',width=Math.min(step-2,hdmi?15:id==='D'?17:23)
   box(rail,al,x,4,1.8,width+1.4,7.9,2.7,.8)
   face(rail,x,4,3.2,width,6,.3,black,[],hdmi?2:.5)
   box(rail,hdmi?gun:0x59626c,x,4,3.72,width-3,.93,.41)
   for(let a=-4;a<=4;a++)box(rail,gold,x+a,4.39,4,.35,.37,.16)
  }
  if(D>=31)for(let i=0;i<Math.floor((span-12)/5);i++)box(rail,black,-span/2+7+i*5,-8,1.13,2.61,Math.min(D-24,16),.41).rotation.z=-.36
 }
 function powerSupply(p,a,loose){
  const {dims:[D,W,H],modular,fan:f,form}=supply(a)
  const w=!!a.white,col=w?0xe2e3e7:0x24272c,trim=w?0xbdbfc1:0x393d41
  const brand=a.brand||a.name.split(' ')[0],watts=a.watt?a.watt+'W':form
  const side=group(p,0,0,0)
  const bottom=group(p,0,-H/2,0);bottom.rotation.x=Q
  box(p,col,0,6,0,D,H-12,W,2.4)
  for(let i of [-1,1]){
   box(p,col,i*(D/2-1.5),-H/2+7,0,3,14,W)
   box(p,col,0,-H/2+7,i*(W/2-1.5),D-4,14,3)
  }
  const d=Math.min(f,D-9,W-10),r=d/2
  face(bottom,0,0,-3,D-1,W-1,3,col,[[0,0,r]],2.3)
  circ(bottom,black,0,0,-12,r,1,Q,0,64)
  wheel(bottom,0,0,-6,d-4,{w:false,num:f<=92?7:9,mode:-1})
  torus(bottom,trim,0,0,.05,r+.8,1.65)
  if(/rm\d|corsair|rog|tuf/i.test(a.name)){
   for(let x=-r+4;x<r;x+=4.5)box(bottom,trim,x,0,1.6,1.25,2*Math.sqrt(r*r-x*x),1.3)
  }else{
   for(let i=17;i<r;i+=5.3)torus(bottom,w?al:0x53585d,0,0,1.7,i,.88)
   for(let i of [-1,1])box(bottom,trim,0,0,1.15,d*1.1,2.6,2).rotation.z=i*PI/4
  }
  circ(bottom,col,0,0,2.1,Math.min(15,d*.17),2.2)
  torus(bottom,trim,0,0,3.3,Math.min(14,d*.16),.63)
  label(bottom,brand,0,0,3.4,Math.min(21,d*.22),6,w?'#1f2126':'#ebedee')
  for(let i of [-1,1])for(let j of [-1,1])screw(bottom,i*(D/2-8),j*(W/2-8),.63,2.6)
  box(side,dark,0,0,W/2+.32,D-14,H-15,1,1.2)
  const band=/gold/i.test(a.cert)?0xe3ae53:/bronze/i.test(a.cert)?0xb97a4a:0xa7aeb7
  for(let j=0;j<6;j++)box(side,gun,-D/2+20+j*5,0,W/2+1,2,H*.54,.5).rotation.z=-.3
  label(side,brand,D*.1,H*.14,W/2+1.3,D*.43,H*.14)
  label(side,watts,D*.1,-H*.09,W/2+1.3,D*.45,H*.22,'#f5f6f7')
  box(side,band,D*.1,-H*.27,W/2+1.4,D*.48,2,.5)
  const rear=group(p,-D/2,0,0);rear.rotation.y=-Q
  box(rear,black,-20,0,.57,W-46,H-10,1.2)
  plane(rear,vent(Math.round((W-46)/4),Math.round((H-10)/4),w?'#b4b5b6':'#55575a'),-20,0,1.32,W-46,H-10)
  const x=W/2-24
  face(rear,x,H*.17,.55,33,20,2.1,black,[],4)
  for(let j=-1;j<=1;j++)box(rear,al,x+j*8,H*.17+(j?0:4),3.44,1.5,5,2.2)
  if(H>50){
   box(rear,black,x,-H*.19,2,21,16,4,1.2)
   box(rear,gun,x,-H*.19,4,18,13,2,1).rotation.y=.14
   label(rear,'I   O',x,-H*.19,6.1,12,5)
  }
  for(const a of [-1,1])for(const b of [-1,1])screw(rear,a*(W/2-5),b*(H/2-5),1,2.1)
  const sockets=group(p,D/2,0,0);sockets.rotation.y=Q
  if(modular){
   const nx=W<120?2:4
   for(let i=0;i<nx;i++)for(let j=0;j<2;j++){
    const px=(i-(nx-1)/2)*27,py=(j-.5)*24
    box(sockets,black,px,py,1,24,13,3,1)
    for(let k=0;k<5;k++)for(let h=0;h<2;h++){
     box(sockets,gun,px-9+k*4.5,py-2.3+h*4.6,3,3.6,3.6,1)
     box(sockets,black,px-9+k*4.5,py-2.3+h*4.6,3.6,2.35,2.35,.35)
    }
   }
   label(sockets,'CPU    |    PCI-E',0,0,.33,W*.51,4.5)
  }else{
   const r=H>55?12:7
   torus(sockets,black,W*.28,0,1,r,2.1)
   circ(sockets,black,W*.28,0,1,r,1)
   if(loose)for(let j=-2;j<=2;j++)wire(sockets,j%2?gun:dark,[[W*.28+j*3,0,1],[W*.28+j*3,-5,11],[-W*.05+j*4,0,14],[-W*.18+j*4,H*.18,9]],1.8)
   if(loose)box(sockets,dark,W*.06,-1,14,3,10,9,.6)
  }
  const top=group(p,0,H/2+.4,0);top.rotation.x=-Q
  box(top,trim,0,0,0,D*.8,W*.78,.6)
  label(top,brand+'  '+watts,0,W*.24,.45,D*.58,10)
  for(let i=-2;i<=2;i++)box(top,al,0,i*7,.39,D*.67,.54,.12)
  for(let i=-2;i<=2;i++)box(top,al,i*D*.15,0,.39,.6,28,.12)
 }
 function chip(g,a){
  const [W,H]=processorSize(a),amd=a.socket==='AM5'||/ryzen [3579] [789]\d\d\d/i.test(a.name)
  const pins=a.socket==='AM4'||!amd&&/ryzen/i.test(a.name)&&W===40,intel=W===37.5
  const hx=W/2,hy=H/2
  box(g,intel?0x135353:0x0f6452,0,0,1, W,H,1.5,.55)
  const lid=group(g,0,0,1.8)
  const metal=0xc8c8c1
  if(amd){
   box(lid,metal,0,0,1.8,27.9,28,3.55,1.1)
   for(let j=0;j<4;j++){
    const side=group(lid);side.rotation.z=j*Q
    for(const x of [-7,7]){
     box(side,metal,x,16,1.78,6.5,6,3.5,.85)
     box(side,0x9b9e96,x,18.5,.75,6.7,1.5,1.55,.25)
    }
    for(let k of [-13.9,-11.4,-2.6,-.6,1.4,12.2,14.7]){
     box(side,k>0?0x6f6354:gun,k,16.5,.38,1,2.2,.7)
     for(let y of [15.6,17.4])box(side,al,k,y,.56,1,.39,.5)
    }
   }
  }else{
   box(lid,0x8c928d,0,0,1.1,W-4,H-5,2.1,1)
   box(lid,metal,0,0,2.4,W-(intel?8:5),H-(intel?9:6),2.3,1.45)
   if(intel)for(const k of [-1,1]){
    box(lid,al,k*(hx-3),0,1.9,3.5,13,1,.65)
    for(const i of [-1,1])box(lid,0x182329,k*(hx-.4),i*(hy-6),-.18,1.5,2.4,.73)
   }
  }
  label(g,intel?'intel':'AMD',0,7.7,5.42,12,3.8,'#3b4146')
  label(g,intel?'CORE':W>50?'EPYC':'RYZEN',0,1.8,5.43,21.5,5.3,'#262b31')
  const model=a.name.replace(/(?:\s+(?:BOX|OEM))+/gi,'').split(' ').at(-1)
  label(g,model,0,-3.3,5.45,14.5,2.52,'#43454b')
  label(g,a.socket||'CPU',-3,-8.6,5.44,9.4,2.2,'#50555b')
  const marker=new T.Shape();marker.moveTo(0,0);marker.lineTo(3,0);marker.lineTo(0,-3);marker.closePath()
  const triangle=new T.ShapeGeometry(marker).toNonIndexed();triangle.userData.temp=true
  mesh(g,triangle,gold,-hx+.47,hy-.47,1.85)
  for(let i=0;i<7;i++)for(let j=0;j<7;j++)if((i*17+j*27)%11<5)box(g,gun,5+i*.53,-10+j*.53,5.4,.44,.44,.07)
  const bottom=group(g,0,0,.3);bottom.rotation.y=PI
  const step=1.25
  for(let x=-hx+1.8;x<hx-1;x+=step)for(let y=-hy+1.8;y<hy-1;y+=step){
   if(Math.abs(x)<6&&Math.abs(y)<7)continue
   box(bottom,gold,x,y,pins?.83:.18,pins?.35:.87,pins?.38:.95,pins?1.7:.25)
  }
  for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)box(bottom,i%2?al:dark,2*i,1.45*j,.3,1.5,.82,.5)
 }
 function memory(g,r,mode,one=false,flat=false,twoSlots=false){
  const [l,h,d]=memorySize(r),n=one?1:Math.min(4,r.count||2)
  const brand=(r.brand||r.name.split(' ')[0]).toUpperCase(),w=r.white,col=w?0xe0e1e2:0x20252a
  const bare=/value|basic|patriot signature|amd r[357]|crucial ddr|samsung ddr|udimm green/i.test(r.name)
  for(let i=0;i<n;i++){
   const gap=flat?h+8:twoSlots||n>2?9.4:18.8
   const p=group(g,flat?0:(i-(n-1)/2)*gap,flat?(i-(n-1)/2)*gap:0,flat?0:h/2-2)
   if(!flat)p.rotation.set(Q,0,Q,'ZYX')
   const t=group(p,0,2-h/2,0)
   box(t,bare?0x145744:0x161d20,0,13.65,0,l,30.9,1.35,.55)
   const notch=r.mem==='DDR4'?2:-5.4
   for(let j=0;j<142;j++){
    const x=j*.915-64.5
    if(Math.abs(x-notch)<1.35)continue
    for(const side of [-1,1])box(t,gold,x,.05,side*.75,.71,3.65,.21)
   }
   box(t,black,notch,.1,0,2.1,4.1,1.78)
   for(const side of [-1,1]){
    const spread=group(t);if(side===-1)spread.rotation.y=PI
    for(let j=0;j<8;j++){
     const x=-54+j*15.45
     box(spread,0x232828,x,15,1.23,12,17,1.18,.4)
     for(const y of [4.1,25.6])box(spread,al,x,y,1,2,.85,.66)
    }
    if(bare)continue
    face(spread,0,h/2-.6,1.8,l-1,h-8,d/2-1.8,col,[],3.5)
    for(const j of [-1,1])for(let k=0;k<5;k++){
     box(spread,w?0xb1b7bb:0x41484e,j*(38+k*5),h/2,d/2+.16,2.4,h*.55,.67).rotation.z=j*.38
    }
    label(spread,brand,0,h*.54,d/2+.32,40,8,w?'#171e21':'#ebebea')
    label(spread,r.mem||'DIMM',0,h*.31,d/2+.34,18,3.9,w?'#464748':'#c6c4ca')
   }
   if(bare){box(t,0xe6e1d6,-23,14,2,53,13,.21);label(t,brand,-23,14,2.18,31,6,'#242933')}
   else{
    box(t,r.rgb?0xe4edf0:w?0x989fa6:gun,0,h-3.8,0,l-5,3.6,d-.3,1.2)
    if(r.rgb&&mode>=0){
     const strip=group(t,0,h-1.92,0);strip.rotation.x=-Q
     plane(strip,rgbLine(mode),0,0,0,l-7,d-.8,0,0,0)
     for(const s of [-1,1])plane(t,rgbLine(mode),0,h-3.8,s*d/2,l-7,3.2)
    }
   }
  }
 }
 function m2(g,a,loose){
  const {dims:[L,W],sink}=storage(a)
  const brand=a.brand||a.name.split(' ')[0]
  const samsung=/samsung/i.test(a.name),wd=/western digital|wd\b/i.test(a.name)
  const metal=wd?0x414a51:samsung?0xac2522:0x246cb6
  box(g,wd?0x0d3a46:0x152331,-1.65,0,0,L-3.3,W,1.31,.45)
  const u=L/2
  for(let i=0;i<30;i++){
   if(i===23||i===24)continue
   box(g,0x184735,u-1.7,-9.6+i*.65,0,3.52,.653,1.14)
   for(let s of [-1,1])box(g,gold,u-1.7,-9.6+i*.65,s*.608,3.26,.48,.14)
  }
  const chips=Math.max(1,Math.floor((L-8)/16))
  for(let j=0;j<chips;j++){
   const x=u-12-j*16
   box(g,0x282c30,x,0,1.48,14.5,16.7,1.72,.36)
   for(let i of [-1,1])for(let k=-3;k<4;k++)box(g,k%2?al:gold,x+k*1.85,i*9.5,1.11,1.2,.8,.69)
  }
  const w=Math.max(13,L-13)
  if(sink){
   box(g,gun,0,0,4,w+3,21,3,.75)
   for(let j=-5;j<=5;j++)box(g,black,0,j*1.8,7,w+3,1.34,3.8,.25)
   label(g,brand,0,0,8.98,w*.58,7)
  }else{
   const bg=samsung?0x161616:0xe5e7e5,ink=samsung?'#e5e8ee':'#2e3237'
   box(g,bg,.7,0,2.44,w,17,.22)
   box(g,metal,-w*.27+.6,0,2.6,w*.43,16.7,.2)
   label(g,brand,-w*.27+.6,3.14,2.76,w*.38,4.8,'#ffffff')
   label(g,(a.model||a.name.split(' ').slice(1).join(' ')).slice(0,13)||'NVMe',-w*.27+.6,-3.17,2.76,w*.39,4.1,'#ffffff')
   label(g,a.gb?a.gb+' GB':'NVMe',w*.23+1,4.13,2.65,w*.37,4.1,ink)
   for(let i=0;i<31;i++)box(g,samsung?al:dark,w*.014+i*w*.014,-3,2.65,(i%3?1:2)*w*.004,5,.11)
  }
  torus(g,gold,-u+2.75,0,.81,2.4,.62)
  if(!loose)screw(g,-u+2.75,0,2.36,2.3)
  else circ(g,black,-u+2.75,0,.85,1.84,.32)
 }
 return {graphicsCard,powerSupply,chip,memory,m2}
}
