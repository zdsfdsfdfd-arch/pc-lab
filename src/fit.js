import {liquidDesign} from './liquid'
import {chassis,isA4} from './chassis'
import {storedImage} from './profile'
import {graphics,air,motherboard} from './hardware'

// Only mounting faces supported by the lessons are listed. A bank of fans
// on a photo does not establish support for an equally wide radiator.
const mounts=[
 [/deepcool.*\bch260\b(?! wood)/,[120,140,240,280,360],[]],
 [/deepcool.*\bch170 plus\b/,[],[],342,164],
 [/deepcool.*\b(?:ch170 digital|ch160 mesh)\b/,[],[],null,172],
 [/lian li.*lancool 207\b(?! digital)/,[240,280,360],[]],
 [/lian li.*lancool 215\b/,[240,280],[280,360]],
 [/lian li.*lancool 216\b/,[240,280,360],[240,280,360],392],
 [/lian li.*lancool iii\b/,[360,420],[360,420],435,187],
 [/lian li.*o11 vision compact/,[240,280,360],[]],
 [/jonsbo.*\bd41\b/,[240,280,360],[]],
 [/lian li.*\ba3\s*m?\s*atx\b/,[240,360],[],415,165],
 [/deepcool.*\bch160 plus\b/,[120,240],[],342,164],
 [/jonsbo.*\bd31\b/,[240,280,360],[],null,168],
 [/asus.*\bap201\b/,[120,140,240,280,360],[],338,170],
 [/lian li.*o11 air mini\b/,[240,280],[240,280],362,170],
 [/thermaltake.*\btr100\b/,[240,280],[],360,68,53],
 [/(?:jonsbo|jonsplus).*\bz20\b/,[240],[],363],
 [/fractal.*\bterra\b/,[],[]],
 [/nzxt.*h5 flow.*2024/,[120,240],[120,140,240,280,360]]
]
export function setFitProfile(c){
 const name=c.name.toLowerCase().replace(/[-_]/g,' ').replace(/\s+/g,' ')
 if(/deepcool.*\b(?:ch170 digital|ch160 mesh|ch170 plus)\b/.test(name))c.sideRadiator=true
 const hit=mounts.find(([pattern])=>pattern.test(name))
 if(hit){
  c.mounts={top:hit[1],front:hit[2]}
  if(hit[3])c.limit=hit[3]
  if(hit[4])c.high=hit[4]
  if(hit[5])c.stackLimit=hit[5]
 }
 if(isA4(c))c.stackLimit=55
 if(/fractal.*terra/.test(name))Object.assign(c,{terra:true,itxOnly:true,sfxOnly:true,limit:322,high:77})
 const spec=storedImage(c)?.spec||c.spec||''
 if(/mini.itx/i.test(spec)&&!/(?:micro|standard|e).atx|\batx\b/i.test(spec)){
  c.itxOnly=true;c.mini=true
 }
 if(/(?:micro|standard|e).atx|mini.itx/i.test(spec))c.boardSpec=spec
 if(isA4(c)||/thermaltake.*tr\s?100\b|fractal.*\b(terra|ridge|mood|era 2)\b|corsair.*2000d\b|jonsbo.*\bn2\b/.test(name)){
  Object.assign(c,{itxOnly:true,mini:true,sfxOnly:true,psuLimit:/jonsbo.*\bn2\b/.test(name)?150:130})
 }
 if(/deepcool.*\b(ch160(?: mesh)?|ch170 digital)\b(?! plus)/.test(name))Object.assign(c,{itxOnly:true,mini:true,atxPower:true,psuLimit:140,limit:305})
}
const shapes=new WeakMap()
function size(c){
 if(!shapes.has(c))shapes.set(c,chassis(c,storedImage(c)).dims)
 return shapes.get(c)
}
const description=(side,list)=>side+' '+(list.length?list.join(' / ')+' мм':'нет креплений')
export function fitText(c){
 return c?.mounts?description('Сверху',c.mounts.top)+' · '+description('Спереди',c.mounts.front)+(c.sideRadiator?' · Боковое крепление 240 мм доступно только на реальном корпусе':''):'Крепления под СЖО не подтверждены'
}
// Nominal size (e.g. 360) is fan spacing. Hard limits also include
// end tanks, fan thickness and space shared with a front-mounted GPU.
export function radiatorFit(c,h,g,front=false){
 if(!h?.aio||!c)return null
 const side=front?'спереди':'сверху',v=liquidDesign(h),mm=h.mm
 const fail=(why,uncertain=false,gpu=false)=>({why,uncertain,gpu,front})
 if(!mm)return fail('Размер радиатора не указан. Выбери СЖО с известным размером.',true)
 if(!c.mounts){
  const [length,height,width]=size(c)
  const span=front?height:length
  if(span<v.length||width<v.fan)return fail('Радиатор '+mm+' мм вместе с бачками занимает около '+Math.round(v.length)+' мм. У корпуса '+(front?'высота':'длина')+' около '+Math.round(span)+' мм, ширина '+Math.round(width)+' мм. Место '+side+' не подтверждено.',true)
  return fail('Для этого корпуса нет подтверждённых данных о креплении радиатора '+mm+' мм '+side+'. Число мест под вентиляторы не подтверждает совместимость с СЖО.',true)
 }
 const list=c.mounts[front?'front':'top']
 if(!list.includes(mm))return fail('У корпуса нет крепления '+side+' под радиатор '+mm+' мм. '+fitText(c)+'.')
 if(c.high&&v.knownHeight&&v.size[2]>c.high)return fail('Высота водоблока '+v.size[2]+' мм, до боковой крышки доступно '+c.high+' мм. Выбери СЖО с более низкой помпой.')
 if(isA4(c)&&!v.knownHeight&&v.size[2]>55)return fail('Высота этой помпы не подтверждена для A4-H2O. Требуется водоблок не выше 55 мм.',true)
 const stack=v.depth+25
 if(!front&&c.stackLimit&&stack>c.stackLimit)return fail('Радиатор '+v.depth+' мм и вентиляторы 25 мм занимают '+stack+' мм. Сверху доступно '+c.stackLimit+' мм. Выбери более тонкую СЖО.')
 const gap=front&&c.limit?(c.gpuWithRadiator||c.limit-v.depth):null
 if(g&&gap){
  const gpuLen=g.length||graphics(g).dims[0]
  if(gpuLen>gap)return fail('Передний радиатор уменьшает доступную длину видеокарты '+(c.gpuWithRadiator?'до ':'примерно до ')+gap+' мм. Длина выбранной карты '+(g.length?'':'около ')+gpuLen+' мм.',!g.length,true)
 }
 return null
}
export function positionFor(p,front=false){
 const c=p.case,h=p.cooler
 if(!h?.aio||!c)return {front:false,issue:null}
 const first=radiatorFit(c,h,p.gpu,front)
 if(!first)return {front,issue:null}
 const next=radiatorFit(c,h,p.gpu,!front)
 if(!next)return {front:!front,issue:null}
 const issue=(next.gpu||!front&&c.mounts?.front.includes(h.mm))?next:first
 return {front:issue.front,issue}
}
export function clearanceWarnings(p){
 const out=[]
 // PCIe seat sits 165 mm below the upper edge of a Micro-ATX board.
 // Budget 11 mm for the header row and 4 mm for the plug's upper lip.
 if(p.board&&p.gpu&&motherboard(p.board).form==='Micro-ATX'){
  const depth=graphics(p.gpu).dims[2],limit=244-(165-4)-11-4
  if(depth>limit)out.push({a:'gpu',b:'board',uncertain:true,
   why:'Карта толщиной '+depth+' мм может закрыть нижние разъёмы Micro-ATX. В этой 3D-модели над ними есть '+limit+' мм. Проверь расположение PCIe на плате или выбери более тонкую карту.'})
 }
 if(p.case&&p.gpu&&!p.gpu.length&&p.case.limit&&graphics(p.gpu).dims[0]>p.case.limit)
  out.push({a:'gpu',b:'case',why:'Расчётная длина видеокарты превышает лимит корпуса '+p.case.limit+' мм. Уточни длину этой версии.',uncertain:true})
 if(p.case&&p.cooler&&!p.cooler.aio&&p.case.high&&!p.cooler.height&&air(p.cooler).dims[2]>p.case.high)
  out.push({a:'cooler',b:'case',why:'Расчётная высота кулера больше допустимых '+p.case.high+' мм. Нужна проверка размеров.',uncertain:true})
 return out
}
