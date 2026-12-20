import * as T from 'three'
import {make,coords,floor,lights,dispose,toolModel} from './model'
import {parts,byKey,keys,defaultSet} from './parts'
let renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
document.body.append(renderer.domElement)
const world=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,5000)
lights(world)
function show(objects,w,h,angle,tilt,fill=.9){
 let all=new T.Group();world.add(all)
 objects.forEach(o=>all.add(o))
 let box=new T.Box3().setFromObject(all,true),c=box.getCenter(new T.Vector3())
 cam.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(1700).add(c);cam.lookAt(c);cam.updateMatrixWorld()
 let view=new T.Box3()
 all.traverse(m=>{if(m.isMesh){
  let p=m.geometry.attributes.position,v=new T.Vector3(),mat=new T.Matrix4().multiplyMatrices(cam.matrixWorldInverse,m.matrixWorld)
  for(let i=0;i<p.count;i++)view.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(mat))
 }})
 let size=view.getSize(new T.Vector3()),ctr=view.getCenter(new T.Vector3())
 let height=Math.max(size.x*h/w,size.y)/fill
 Object.assign(cam,{top:ctr.y+height/2,bottom:ctr.y-height/2,left:ctr.x-height*w/h/2,right:ctr.x+height*w/h/2})
 cam.updateProjectionMatrix();renderer.setSize(w,h);renderer.render(world,cam);dispose(all)
}
let p=byKey(defaultSet),o=coords(p.case,p.board,p.gpu)
show([...keys.slice(0,8),'atx','eps','panel','gpupwr','cpufan'].map(k=>make(k,p[k],o)),900,780,.61,.245,.86)
window.thumbs=()=>{
 let out={}
 for(let a of Object.values(parts)){
  let k=a.type,o=coords(k==='case'?a:p.case,k==='board'?a:p.board,k==='gpu'?a:p.gpu)
  let obj=k==='paste'?toolModel(k,p,o):make(k,a,o,0,a.aio?4:false),angles={paste:[.1,.13],case:[.72,.24],board:[.38,.2,-.12],cpu:[-.39,.47,-.28],cooler:[1.08,.32],ram:[1.19,.15,-1.3],gpu:[-.36,-1.05,.26],psu:[-.55,-.48],ssd:[-.31,.38,.34]}[k]
  if(a.aio)angles=[.41,.41];if(k==='ram'){obj.rotation.set(.05,-1.14,-1.22,'ZYX');angles=[0,.08]}
  if(angles[2])obj.rotation.z=angles[2]
  show([obj],196,154,angles[0],angles[1],.92)
  out[a.id]=renderer.domElement.toDataURL('image/webp',.92)
 }
 return out
}
