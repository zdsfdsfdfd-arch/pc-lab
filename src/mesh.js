import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {LoadingManager,Box3,Vector3} from 'three'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Group} from 'three'
export {default as credits} from './meshes/credits.json'
export function reference(a){
 if(!a)return null
 if(a.type==='board'&&/rog.strix.b550.f.gaming$/i.test(a.name))return 'motherboard'
 if(a.type==='ssd'&&a.gb===1000&&/samsung.990.pro/i.test(a.name)&&!/v9p1t0cw/i.test(a.url))return 'storage'
 if(a.type==='ram'&&/corsair.*vengeance.rgb.pro/i.test(a.name)&&!/pro.sl/i.test(a.name))return 'ram'
 return null
}
export const examples={case:'case',gpu:'gpu',cpu:'cpu',board:'motherboard',ssd:'storage',psu:'psu',cooler:'cooler',ram:'ram',fan:'fan'}
const attached=new Set()
export const hasFile=a=>attached.has(a.id)
export async function readAttachments(){
 if(typeof indexedDB==='undefined')return
 try{for(let id of await access(null,'keys'))attached.add(id)}catch{}
}
let db
async function access(id,action='get',buf){
 if(!db)db=await new Promise((ok,no)=>{
  let r=indexedDB.open('pc-lab-mesh',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('models')
  r.onsuccess=()=>ok(r.result);r.onblocked=r.onerror=no
 })
 return new Promise((ok,no)=>{
  let tx=db.transaction('models',action==='get'||action==='keys'?'readonly':'readwrite')
  let s=tx.objectStore('models')
  let req=action==='keys'?s.getAllKeys():action==='put'?s.put(buf,id):s[action](id)
  tx.oncomplete=()=>ok(req.result);tx.onabort=tx.onerror=no
 })
}
export async function modelFor(a,file,example){
 if(file&&file.size>64000000)throw Error('Для осмотра подойдёт GLB до 64 МБ.')
 let buf=file?await file.arrayBuffer():example?null:await access(a.id).catch(()=>null)
 const source=example||(!buf&&reference(a))
 if(source){
  if(window.MODELS?.[source])buf=Uint8Array.from(atob(window.MODELS[source]),c=>c.charCodeAt(0)).buffer
  else{
   if(!/^[a-z-]+$/.test(source))throw Error('Неизвестная модель')
   const response=await fetch('./meshes/'+source+'.glb')
   if(!response.ok)throw Error('Не удалось загрузить GLB. Проверь подключение к сети.')
   buf=await response.arrayBuffer()
  }
 }
 if(!buf)return
 let view=new DataView(buf)
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2)throw Error('Нужен файл GLB версии 2.')
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,view.getUint32(12,true))))
 if([...(meta.images||[]),...(meta.buffers||[])].some(x=>x.uri&&!x.uri.startsWith('data:')))throw Error('Сохрани модель вместе с текстурами в одном GLB.')
 let manager=new LoadingManager()
 manager.setURLModifier(url=>{if(/^(blob:|data:)/.test(url))return url;throw Error('Внешние загрузки отключены')})
 let g=(await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(buf,'')).scene
 let b=new Box3().setFromObject(g,true),d=b.getSize(new Vector3()).length()
 if(!d||!isFinite(d))throw Error('В файле нет видимого объекта.')
 g.traverse(m=>{if(m.isMesh)m.isFileMesh=true})
 if(source){
  if(source==='case'){
   const done=new Set()
   g.traverse(node=>{
    const m=node.material
    if(!m?.color||done.has(m)||m.transparent)return
    done.add(m)
    if(m.color.r<.012){
     let light=m.color.r*2+.018
     m.color.setRGB(light,light*1.12,light*1.37)
     m.metalness=Math.min(.39,m.metalness??.28)
    }
   })
  }
  let base=new Group();base.add(g)
  let q=Math.PI/2
  g.rotation.set(...({cpu:[q,0,0],motherboard:[q,0,0],gpu:[0,0,q],cooler:[0,q,0],ram:[q,0,q],storage:[q,0,0],psu:[0,q,0],fan:[0,0,0],case:[0,0,0],'fan-white':[0,0,0]}[source]))
  base.userData.source=source;return base
 }
 if(file){await access(a.id,'put',buf);attached.add(a.id)}
 return g
}
export const resetModel=async a=>{await access(a.id,'delete');attached.delete(a.id)}
