// Distances in mm, relative to the centre of the CPU heat spreader.
export function socketMount(socket=''){
 const amd=/^AM[45]/i.test(socket),legacy=/^AM[23]|FM[12]/i.test(socket)
 const pitch=amd?[54,90]:legacy?[48,96]:/1700|1851/.test(socket)?[78,78]:
  /20(11|66)/.test(socket)?[80,80]:[75,75]
 const [x,y]=pitch.map(n=>n/2)
 return {socket,pitch,amd,studs:[[x,y],[-x,-y],[x,-y],[-x,y]],clamp:[[0,y],[0,-y]]}
}

export function coolerMounts({group,box,circ,torus,screw,wire,label}){
 const steel=0x8c96a3,black=0x181c21,brass=0xb39258,chrome=0xb7c1c9,half=Math.PI/2
 function backing(p,x,y,m){
  const [w,h]=m.pitch
  box(p,0x282c30,x,y,-2.55,w+11,h+10,2.6,4)
  box(p,black,x,y,-4,42,45,1.2,3)
  for(const [u,v] of m.studs){
   circ(p,black,x+u,y+v,-3.2,5,3.4)
   circ(p,brass,x+u,y+v,-1,3.35,6)
   circ(p,black,x+u,y+v,2,1.9,.5)
   torus(p,steel,x+u,y+v,1.65,3.6,.65)
  }
 }
 function clamp(p,m,water,loose){
  const [w,h]=m.pitch
  // Z=0 is the contact surface, the four bushings sit on the PCB.
  for(const [x,y] of m.studs){
   if(!loose){
    circ(p,black,x,y,-9,4.1,2.5)
    circ(p,steel,x,y,-4.5,3.3,10,half,0,6)
   }
   circ(p,chrome,x,y,1.6,4.5,3.2)
   circ(p,black,x,y,3.6,3.4,1)
   if(!water)screw(p,x,y,4.7,2.75)
  }
  for(const j of [-1,1]){
   box(p,steel,0,j*h/2,1.55,w+5,8,2.7,1.3)
   if(water){
    for(const i of [-1,1]){
     const x=i*w/2,y=j*h/2
     const arm=group(p,x/2,y/2,3.1)
     box(arm,steel,0,0,0,Math.hypot(x,y)+3,7,3,1).rotation.z=Math.atan2(y,x)
    }
   }else{
    box(p,chrome,0,j*(h/4+8),6.5,10,h/2-9,4,1.7)
    box(p,steel,0,j*19,6,33,6,5,.8)
   }
  }
  for(const [x,y] of water?m.studs:m.clamp){
   circ(p,black,x,y,5,4.2,3)
   circ(p,brass,x,y,8,2,10)
   const coil=[]
   for(let j=0;j<=28;j++){
    const t=Math.PI*j/4
    coil.push([x+3*Math.cos(t),y+3*Math.sin(t),6+j*.21])
   }
   wire(p,chrome,coil,.68);circ(p,steel,x,y,12,4.3,1)
   screw(p,x,y,13,3.6)
  }
 }
 function radiatorFrame(p,o,v,points){
  const {depth,span,fan,pitch,length}=v,front=!!o.h.front
  const end=depth+(front?11:o.compact?3:5),low=depth-1.3
  const strut=0x414954
  for(const j of [-1,1]){
   const z=j*pitch/2
   box(p,strut,0,(low+end)/2,z,length-5,end-low,10,1)
   box(p,black,0,end-.4,z,span-3,1.25,4,.5)
   box(p,strut,j*(length/2-6),(low+end)/2,0,9,end-low,fan-2,1.2)
  }
  for(const [x,z] of points){
   circ(p,black,x,end,z,4.4,1.4,0)
   circ(p,steel,x,(end+low)/2,z,1.9,end-low+4,0)
   const stud=group(p,x,end+1.2,z);stud.rotation.x=-half
   screw(stud,0,0,0,3.1)
  }
 }
 return {backing,clamp,radiatorFrame}
}
