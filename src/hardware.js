import observed from './hardware.json'
export const record=a=>observed[a?.url?.split('/')[4]]||{}
const name=a=>(a?.name+' '+(a?.sku||'')).toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ')
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
// Board length, card height and slot thickness, mm. Check specific Ti/SUPER/OC variants first.
const cards=[
 [/palit.*5060\s+dual/,262.1,126.3,40.1,2],
 [/gigabyte.*(?:5050\s+windforce|5060\s+windforce max)/,199,116,40,2],
 [/sapphire.*9060\s*xt.*pulse|sapphire.*pulse.*9060\s*xt/,240,124,46.1,2],
 [/gigabyte.*5070\s+windforce.*oc/,282,110,50,3],
 [/msi.*3060\s+ventus 2x.*12/,235,124,42,2],
 [/msi.*5060\s+(?:8g )?ventus 2x(?!.*white)/,197,120,41,2],
 [/msi.*5060\s*ti.*ventus 2x.*plus/,227,126,41,2],
 [/msi.*5070\s+(?:12g )?ventus 3x/,302,121,49,3],
 [/gigabyte.*5070\s*ti.*gaming oc/,342,142,70,3],
 [/asus.*5060\s+dual oc|asus.*dual.*5060\s+oc(?!.*ti)/,228,123,50,2],
 [/powercolor.*9060\s*xt.*reaper|powercolor.*reaper.*9060\s*xt/,200,100,39,2],
 [/palit.*5070\s+infinity 3/,291.9,116.6,41.3,3]
]
export function gpuPorts(a){
 if(!a||a.pins==='нет')return []
 const plugs=a.plugs||[/16/.test(a.pins||'')||!a.pins&&a.power>=750?16:8]
 return plugs.map((pins,i)=>({id:i?'gpupwr'+(i+1):'gpupwr',pins,dx:(i-(plugs.length-1)/2)*22}))
}
export function graphics(a={}){
 const t=name(a), row=cards.find(([r])=>r.test(t)), {m='',ratio,io}=record(a),finish=a.dim3?(a.white?'w':/suprim/.test(t)?'s':/gaming/.test(t)?'i':'v'):m.toLowerCase()
 const low=/low profile|\blp\b|gt ?(?:710|730)|geforce 210|gt ?1030/.test(t)
 const blower=!/waterforce|waterblock|liquid/.test(t)&&(m==='b'||/turbo|blower|a[2456]000\b/.test(t))
 // Only enable a split duct for a verified cooler, not all dual-fan boards.
 // https://www.tomshardware.com/reviews/nvidia-geforce-rtx-4060-review-asus-dual/3
 const split=/\bdual rtx4060 o8g\b/.test(t)&&!/evo|v2/.test(t)
 const hi=/[345]0[89]0|7900|9070|xtx/.test(t)
 const fans=(a.dim3?a.fans:null)??row?.[4]??(m&&m!=='z'?('0123'.includes(m)?+m:blower?1:m===finish?2:3):/silent|passive/.test(t)?0:blower||low||/single fan|aero itx/.test(t)?1:/trio|infinity 3|3x|x3|triple|suprim|gaming pro|tuf|aorus|prime|astral|gamerock|nitro/.test(t)?3:/dual|2x|x2/.test(t)?2:hi?3:a.fans||2)
 const slim=low||fans===0, h=row?.[2]||(slim?72:fans===1?111:hi?137:121)
 const typical=slim?155:fans===1?177:fans===2?235:hi?332:299
 const l=row?.[1]||a.length||(ratio?Math.round(typical*.44+clamp(ratio/100*h,typical*.81,typical*1.15)*.56):typical)
 const d=row?.[3]||(slim?21:blower?40:hi?64:fans>=3?51:41)
 return {dims:a.dim3||[l,h,d],fans,low:slim,finish,blower,split,io,white:!!a.white||finish==='w'||/white|white edition|белая|snow/.test(t),
  brand:(a.brand||a.name?.split(' ')[0]||'GPU').toUpperCase(),label:/radeon|\brx/.test(t)?'RADEON':/arc/.test(t)?'intel ARC':/rtx/.test(t)?'GEFORCE RTX':'GEFORCE',
  flowThrough:/gigabyte/.test(t)&&/windforce|aero/.test(t)&&/rtx\s*[345]0/.test(t)&&fans>=2&&!blower,
  exact:!!a.dim3||!!row,marked:!!m}
}
// Shared by the shroud cut-outs and the airflow solver. All distances in mm.
// Shared rear I/O geometry in local plate coordinates (mm). The cooling
// slots are below the row of connectors, including on rotated ITX cards.
export function gpuGrille({dims:[,height,depth],blower,split}){
 const span=Math.min(119,height-4),heightOpen=Math.min(23,depth/2-4.8)
 const pitch=blower||split?5.5:5,count=Math.floor((span-15)/pitch)
 const width=pitch*(blower||split?.69:.56)
 const y=-depth/2+2.7+heightOpen*.5
 const slots=[]
 if(heightOpen>3)for(let i=0;i<count;i++){
  const x=(i-(count-1)/2)*pitch
  slots.push({x,y,width,h:heightOpen,lean:split?0:Math.min(4,heightOpen*.24)})
 }
 const area=slots.length*width*heightOpen
 // Parallel outlet approximation. The end core is less restricted than
 // the perforated plate. No fixed fraction is added to open-fin models.
 const rearShare=blower&&area?1:split&&area?area/(area+Math.max(1,height-11)*(depth-26)):0
 return {span,slots,rearShare}
}
export function gpuFanLayout({dims:[length,height],fans,blower,low,flowThrough}){
 const count=blower?1:fans
 const pitch=(length-12)/Math.max(count,1)
 const diameter=Math.min(height-14,pitch-4,blower?78:low?68:108)
 const offsets=Array.from({length:count},(_,i)=>blower?length/2-diameter*.67:(i-(count-1)/2)*pitch)
 const bypass=flowThrough?{x:offsets[count-1]+pitch*.10,r:diameter*.31}:null
 return {count,pitch,diameter,offsets,bypass}
}
export function motherboard(a={}){
 const t=name(a),r=record(a)
 const size=a.itx?'Mini-ITX':r.form||(/\be[ ]?atx\b/.test(t)?'E-ATX':a.atx?'ATX':'Micro-ATX')
 const itx=size==='Mini-ITX',atx=size==='ATX'||size==='E-ATX'
 const slots=itx?2:r.slots||(/2 слота|(?:h610|a520|b450|b650|b760|a620)m(?: k| e| a pro| s2h)|\bd[34]h?2\b/.test(t)?2:4)
 const white=!!a.white||/white|ice\b|snow|steel legend|silver|бел/.test(t)
 const accent=/aorus|tuf/.test(t)?0xe59f37:/rog|strix|gaming x/.test(t)?0xd53346:/asrock/.test(t)?0x77b5cf:0x9eb2cb
 const exact=/msi b650m? gaming plus wifi\b/.test(t)
 return {exact,dims:itx?[170,170]:atx?[size==='E-ATX'?277:244,305]:[slots===2?211:244,244],form:size,itx,atx,slots,white,accent}
}
export function supply(a={}){
 const t=(name(a)+' '+(a.spec||'')+' '+(a.form||record(a).form||'')).toLowerCase().replace(/[-_]/g,' ')
 const long=/sfx\s?l\b|\bsf\d{3,4}l\b/.test(t)
 const sfx=long||/\bp?sfx(?:\b|\d)|corsair.*\bsf\s?\d{3,4}\b/.test(t)
 const flex=/flex.atx/.test(t),tfx=/\btfx\b/.test(t)
 const measured=Number(a.length||a.dim3?.[0]||record(a).length)
 const known=/mag a(?:650bn|750gl)\b/.test(t),exact=known||measured>0
 const d=measured>0?measured:known?140:a.watt>=1300?190:a.watt>=1000?170:a.watt>=750?155:140
 const dims=flex?[150,81.5,40.5]:tfx?[175,85,65]:sfx?[measured>0?measured:long?130:100,125,63.5]:[d,150,86]
 const modular=record(a).modular??(!/a(?:550|650|750)bn|pk\d+d|pf\d+|pl\d+d|non.modular|smart bx/.test(t)&&(/modular|full cable|\d{3,4}m\b|rm\d+|gl\b|focus|gold|platinum|titanium/.test(t)||a.watt>=850))
 const wideSwitch=dims[1]>112&&/\ba(?:650|750)bn\b/.test(t)
 const grille={width:dims[1]-(wideSwitch?82:51),height:dims[2]-9}
 grille.offset=-dims[1]/2+grille.width/2+4
 return {sfx,dims,grille,form:flex?'Flex ATX':tfx?'TFX':sfx?long?'SFX-L':'SFX':'ATX',modular,exact,fan:flex?40:tfx?80:sfx?long?120:92:record(a).fan|| (d>=160?135:120)}
}
export function storage(a={}){
 const t=(record(a).form||'')+' '+name(a)+' '+a.spec
 const l=+t.match(/(?:^|\D)22(30|42|60|80|110)(?!\d)/)?.[1]||80
 return {dims:[l,22],exact:/\bnv3\b/i.test(t)&&[30,80].includes(l)&&!!(record(a).form||/\b22(80|30)\b/.test(t)),sink:/heatsink|с радиатором|fury renegade.*heat|spatium.*hs\b/i.test(t)}
}
export function processorSize(a={}){
 const t=name(a),s=a.socket||record(a).socket||''
 if(/threadripper|epyc/i.test(t))return [58.5,75.4]
 if(/intel|xeon|pentium|celeron|core /i.test(t)||a.intel||s.startsWith('LGA'))
  return [37.5,/1700|1851/.test(s)||/(?:i[3579] [1][234]\d{3}|ultra)/.test(t)?45:37.5]
 return [40,40]
}
const rHeight=a=>a.rgb||/\brgb\b/.test(name(a))?40:33.8
export function memorySize(a={}){
 const t=name(a)
 return [133.35,/lancer blade/.test(t)?rHeight(a):/vengeance rgb pro/.test(t)?51:/trident|dominator/.test(t)?45:a.rgb?43:/beast|viper|lancer/.test(t)?35:31.25,a.rgb||/\brgb\b/.test(t)?7.86:6.2]
}
export function air(a={}){
 const t=name(a),two=/620|720|assassin(?! x)|peerless|phantom spirit|frozn a6|nh d15/.test(t)
 const pipes=record(a).pipes??(two?6:4)
 if(/axp90 x(47|53)/.test(t))return {dims:[94,95,t.includes('x47')?47:53],fan:92,pipes:4,two:false}
 if(/\bak400 wh\b/.test(t))return {exact:true,dims:[127,97,155],fan:120,pipes,two:false}
 if(/\bag400 bk argb\b/.test(t)&&!/(?:v2|g2|digital)/.test(t))return {exact:true,dims:[125,92,150],fan:120,pipes,two:false}
 const h=a.height||record(a).height||(/low profile|nh l9/.test(t)?47:two?158:150)
 const d=record(a).fan||a.fanSize||(h<100?92:120)
 return {dims:[d+5,h<100?d+5:two?137:Math.max(64,d*.77),h].map(Math.round),fan:d,two,pipes}
}
export function measurePart(a){
 if(!a||a.aio)return
 const t=a.type
 if(t==='gpu')return graphics(a)
 if(t==='board')return motherboard(a)
 if(t==='cpu')return {dims:processorSize(a),exact:/\bi5 12400f\b/.test(name(a))}
 if(t==='ssd')return storage(a)
 if(t==='psu')return supply(a)
 if(t==='cooler')return air(a)
 if(t==='ram')return {dims:memorySize(a),exact:/\blancer blade rgb\b/.test(name(a))}
 if(t==='fan'){let f=record(a).fan||a.size||120;return {dims:[f,f,f<=92?20:25]}}
 if(t==='disk')return {dims:a.hdd?[147,101.6,26.1]:[100.5,69.85,7]}
}
export function updateHardware(a){
 const r=record(a)
 if(a.type==='board'){
  if(r.form){a.itx=r.form==='Mini-ITX';a.atx=['ATX','E-ATX'].includes(r.form);a.unknownSize=false}
  if(r.mem)a.mem=r.mem
  if(r.socket)a.socket=r.socket
 }
 if(a.type==='gpu'){
  const v=graphics(a)
  if(v.exact)a.length=v.dims[0]
  a.fans=v.fans
 }
 if(a.type==='cooler'&&!a.aio&&r.height)a.height=r.height
 if(a.type==='fan'&&r.fan)a.size=r.fan
 if(a.type==='cpu'&&r.socket)a.socket=r.socket
}
