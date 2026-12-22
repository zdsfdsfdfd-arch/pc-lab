import {chassis} from './chassis'
import {record} from './hardware'
import pictures from './pictures.json'
export const storedImage=a=>pictures[a?.url?.split('/')[4]]
export const validImg=s=>typeof s==='string'&&/^https:\/\/c\.dns-shop\.ru\/thumb\/st\d{1,3}\/(?:fit|crop)\/\d+\/\d+\/[a-f\d]{20,80}\/[a-f\d]{20,90}\.(?:png|jpg|jpeg|webp)(?:\.webp)?$/i.test(s)
export function pictureUrl(a){
 const fresh=validImg(a?.photo)?a.photo:''
 let pic=storedImage(a)
 let url='https://c.dns-shop.ru/thumb/'+(pic?.url||record(a).img)
 if(!validImg(url))return fresh
 if(!fresh)return url
 const width=s=>Number(s.match(/\/(?:fit|crop)\/(\d+)\//)?.[1]||0)
 return width(url)>width(fresh)?url:fresh
}
export function look(a,scan=null){
 const pic=storedImage(a),name=a.name+' '+(pic?.name||'')+' '+(a.url||'').replaceAll('-',' ')
 const w=!!(a.white||/white|\bwh\b|бел[аы]|belaa|belyj/i.test(name))
 const tone=w?0xe7eaf0:/розов|pink|rozovyj/i.test(name)?0xf3acbf:/green|zelenyj|зел[её]н/i.test(name)?0x789483:/silver|serebristyj|серебрист/i.test(name)?0x939fab:/blue|голубой|синий/i.test(name)?0x526996:/gold|золотист/i.test(name)?0xb59860:0x2b323f
 let hash=0
 for(let c of (a.url||a.name))hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0
 const wood=/\bwood|wooden|walnut|bamboo|дуб|дерев|fractal design (?:north|terra)|\bb4[wx][ -]wd/i.test(name)
 const short=/\ba3[ -]?m|lian li b4[wx]|ch160|ch170|ap201|nr200|terra|ridge|mini itx/i.test(name)
 const glass=/o11|o 11|панорам|vision|aqua|aquarium|king (95|15)|y[467]0|v100|h[69] flow|cg[35][03]0|cg580|ch(780|690)|nv[579]|sky two(?! gx)|\bxr\b|pano|light base|crystal|\bap202\b|air 5400|\bantec c[58]\b|duoface|\bhs0[12]\b|view (170|270|380)|\bp(10|30|50)\b(?! air)/i.test(name)&&!/o11 air/i.test(name)
 const xr=glass||!!a.xr&&!short&&!wood&&!/o11 air|mesh|airflow|meshify|north/i.test(name)
 const mini=short||a.mini||/mini-tower|mini tower|micro tower|micro[- ]?atx only|\bm[- ]?atx\b|\bmini\b|nano\b|\bch360\b|\bch370\b/i.test(name+' '+(pic?.spec||a.spec))&&!/\blancool\b/.test(name.toLowerCase())
 const big=/full[- ]tower|super tower|evo xl|define 7 xl|7000d/i.test(name+' '+(pic?.spec||a.spec))
 const rgb=!!(a.rgb||/rgb|prism|spectra|halo|argb/i.test(name+' '+(pic?.spec||a.spec)))
 const mesh=/mesh|airflow|air |flow|сетч|lancool|force|cc560|ch5/i.test(name)
 const solid=/silent|define |office|solid|quiet|base 6|studio/i.test(name)&&!mesh
 let style=wood?'wood':xr?'glass':solid?'solid':mesh?'mesh':short?'grid':'vent'
 const fcount=Number(pic?.spec?.match(/(\d)\s*[хx×]\s*(?:120|140|160|200)\s*мм/i)?.[1])||0
 const explicit=name.match(/\b([2-9])\s*(?:a|f)?rgb/i)
 let fans=a.total??(explicit?Number(explicit[1]):fcount||(/o11|a3[ -]m|ap201|y70/i.test(name)?0:rgb?3:0))
 let dims=short?[402,319,196]:mini?[389,389,205]:big?[530,537,248]:xr?[446,422,281]:[426,451,208]
 if(/lian li a3/i.test(name))dims=[443,306,194]
 else if(/lian li b4/i.test(name))dims=[420,273,191]
 else if(/o11 dynamic evo rgb/i.test(name))dims=[478,456,290]
 const accents=[0x63e3ed,0xb2a0ff,0x72b4fc,0x72e5b4,0xf59471,0xebe8ca,0xd8e2f7]
 let accent=/radeon|ryzen|amd |hyperx/i.test(name)?0xf66c50:/gtx|rtx|geforce/i.test(name)?0x91d951:/intel/i.test(name)?0x52adff:accents[hash%accents.length]
 if(a.type==='case'){
  const m=chassis(a,pic,scan),white=w||/snow|chalk|\bwt\b/i.test(a.name)
  return {w:white,hash,tone:white?0xe7e7e5:m.color||0x26282d,accent,short:m.low,style:m.style,wood:m.style==='wood',mini:m.mini,big:m.large,xr:m.panoramic,rgb:m.rgb,mesh:['fine','ribs','chamfer'].includes(m.style),solid:m.style==='plain',fans:m.amount??fans,dims:m.dims,build:m}
 }
 return {w,hash,tone,accent,short,style,wood,mini,big,xr,rgb,mesh,solid,fans,dims}
}
