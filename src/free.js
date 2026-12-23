import * as T from 'three'

// Free layouts live in their own coordinate system. They never complete a
// lesson and are never used as the mounted positions for a power-on test.
export function freeScene({groups,canvas,cam,queue,layout,save,select}){
 const base={},ray=new T.Raycaster(),normal=new T.Vector3(),pt=new T.Vector3()
 let held=null,current=null
 for(const [k,g] of Object.entries(groups)){
  base[k]=g.position.clone()
  const entry=layout[k]
  g.visible=k==='case'||!!entry
  if(entry){
   g.position.fromArray(entry.slice(0,3))
   g.rotation.set(...entry.slice(3,6))
  }
 }
 function info(){
  const g=groups[current]
  select(current,g?.position.toArray().map(Math.round),g?.rotation.toArray().slice(0,3).map(t=>Math.round(t*180/Math.PI)),Object.keys(groups).filter(k=>groups[k].visible))
 }
 function update(){
  if(current){
   const g=groups[current]
   if(g.visible)layout[current]=[...g.position.toArray(),...g.rotation.toArray().slice(0,3)]
   else delete layout[current]
  }
  queue();info()
 }
 function aim(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
 }
 function pick(k){
  const g=groups[k]
  if(!g)return
  current=k
  if(!g.visible){
   g.visible=true
   g.position.set(0,0,160)
   g.rotation.set(0,0,0)
  }
  update();save()
 }
 function start(e,fromList){
  if(held||e.button!==0||e.shiftKey)return false
  aim(e)
  let key=fromList
  if(!key){
   const objects=Object.values(groups).filter(g=>g.visible)
   for(const hit of ray.intersectObjects(objects,true)){
    let node=hit.object
    if(node.material?.transparent&&node.material.opacity<.33)continue
    while(node.parent&&!objects.includes(node)&&node.visible)node=node.parent
    key=Object.keys(groups).find(i=>groups[i]===node)
    if(key)break
   }
  }
  if(!key||key==='case'&&!fromList&&current!=='case')return false
  pick(key)
  const g=groups[key]
  cam.getWorldDirection(normal)
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,g.position)
  const offset=new T.Vector3()
  if(!fromList&&ray.ray.intersectPlane(plane,pt))offset.copy(g.position).sub(pt)
  held={id:e.pointerId,plane,offset,g}
  canvas.setPointerCapture(e.pointerId);canvas.classList.add('working')
  return true
 }
 function move(e){
  if(!held||e.pointerId!==held.id)return false
  aim(e)
  if(ray.ray.intersectPlane(held.plane,pt)){
   held.g.position.copy(pt).add(held.offset).clampScalar(-1200,1200)
   update()
  }
  return true
 }
 function end(e){
  if(!held||e.pointerId!==held.id)return false
  held=null;canvas.classList.remove('working');save()
  return true
 }
 function edit(op,axis,n){
  const g=groups[current]
  if(!g)return
  if(op==='move')g.position[axis]=T.MathUtils.clamp(n,-1200,1200)
  if(op==='rotate')g.rotation[axis]+=Math.PI*n/180
  if(op==='remove'&&current!=='case')g.visible=false
  if(op==='reset'){g.position.copy(base[current]);g.rotation.set(0,0,0)}
  update();save()
  if(!g.visible){current=null;info()}
 }
 info()
 return {start,move,end,pick,edit,
  wheel(e){if(!current||(!e.shiftKey&&!held))return false
   const g=groups[current];g.position.addScaledVector(cam.getWorldDirection(normal),Math.sign(e.deltaY)*6).clampScalar(-1200,1200)
   if(held)held.plane.setFromNormalAndCoplanarPoint(normal,g.position)
   update();save();return true},
  inspect(){
   const shift=groups.case?.position||new T.Vector3()
   return Object.entries(groups).filter(([k,g])=>k!=='case'&&(!g.visible||g.position.distanceTo(base[k].clone().add(shift))>5||
    g.quaternion.angleTo(new T.Quaternion())>.05)).map(([k])=>k)
  }}
}
