const types=[
 ['cpu',/^processor-(?=amd-|intel-)/],
 ['board',/^materinskaa-plata-(?!dla-)/],
 ['gpu',/^videokarta-/],
 ['case',/^korpus-(?=(1stplayer|4fan|a4tech|accord|acd|adata|aerocool|alseye|antec|aoc|apnx|arctic|ardor|asus|azerty|azza|be|bloody|chieftec|cooler|corsair|cougar|darkflash|deepcool|defender|dexp|digma|exegate|formula|foxline|fractal|fsp|gamdias|gamemax|geometric|gigabyte|ginzzu|havn|hyte|id|inwin|iron|jonsbo|kingprice|lamptron|lian|montech|msi|nzxt|ocypus|oklik|pccooler|phanteks|powercase|powerman|raijintek|sama|silverstone|ssupd|thermalright|thermaltake|tryx|xastra|xilence|xpg|zalman|zdk|zircon|zone)-)/],
 ['ram',/^operativnaa-pamat-(?=ddr\d[\w]*-(?:u?dimm|cudimm|rdimm)-)/],
 ['psu',/^blok-pitania-/],
 ['cooler',/^kuler-(?:dla-processora-)?/],
 ['aio',/^sistema-ohlazdenia-(?!kuler-|radiator-|ventilator-)/],
 ['ssd',/^\d+-(?:gb|tb)-m2-(?:nvme-|sata-)?nakopitel-/],
 ['paste',/^termopasta-/],
 ['disk',/^\d+-(?:gb|tb)-(?:25-sata-nakopitel|zestkij-disk)-/],
 ['fan',/^ventilator-(?=(1stplayer|4fan|5bites|accord|aceline|adata|aerocool|alseye|apnx|arctic|ardor|asus|be|bloody|chieftec|cooler|corsair|cougar|crown|cryorig|darkflash|deepcool|digma|enermax|evolution|exegate|formula|gamdias|gamemax|gelid|gembird|geometric|gigabyte|ginzzu|gmng|gskill|hiper|id|inwin|iron|jonsbo|lian|montech|msi|nzxt|obsidian|ocypus|pccooler|pentawave|phanteks|powercase|primera|ragex|raijintek|razer|redragon|sama|scythe|silverstone|sudokoo|thermalright|thermaltake|tryx|valkyrie|xastra|xilence|zalman|zone)-)/]
]
const category=s=>types.find(x=>x[1].test(s))?.[0]
const trim=s=>s.replace(/[<>"&\\]/g,' ').replace(/\s+/g,' ').trim()
const compact=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const stamp=d=>+d.split('.').reverse().join('')
function variants(row){
 let v=row[6]?.match(/^\/catalog\/\d+-([a-z0-9-]+)$/)?.[1]
 if(!v)return []
 let sku=row[2].match(/^\[([^\]]+)\]/)?.[1],keys=[]
 if(sku&&compact(sku)){
  let split=v.match(/(-(?:\d+-(?:gb|tb)|cernyj|belyj|seryj|cernaa|belaa|seraa|krasnyj|serebristyj|rozovyj|goluboj|zelennyj|sinij|zolotistyj))$/)
  if(split)keys.push(compact(v.slice(0,-split[1].length)+sku+split[1]))
  keys.push(compact(v+sku))
  if(/^(videokarta|termopasta|operativnaa-pamat|\d+-gb-|blok-pitania|ventilator)/.test(v))return keys
 }
 keys.push(compact(v))
 return keys
}
function matchTable(target){
 let map=new Map()
 for(let [id,slug] of target){
  let idKey=compact(slug)
  map.set(idKey,map.has(idKey)?false:id)
 }
 return row=>variants(row).map(k=>map.get(k)).find(Boolean)
}
function parseTable(t){
 let clean=s=>trim(s.replace(/&quot;/g,'').replace(/&#039;/g,"'").replace(/&amp;/g,' '))
 const list=[]
 for(let row of t.split('<div class="table-row">')){
 let m=row.match(/<a href="(\/catalog\/(\d+)-[a-z0-9-]+)" data-id="\d+" data-json=[^>]+>\s*([^<]+)<\/a>\s*<div class="small text-muted">([^<]*)<\/div>/i)
 if(!m)continue
 let price=Number(row.match(/>(\d[\d ]*) (?:&#8381;|₽)/)?.[1]?.replace(/\s/g,''))
 let date=row.match(/(\d\d\.\d\d\.202\d)/)?.[0]
 if(Number.isInteger(price)&&price>0&&date)list.push([+m[2],clean(m[3]),clean(m[4]),price,date,/title="Есть"/.test(row),m[1]])
 }
 return list
}
function item(rec,knownKind){
 let [id,slug,row]=rec
 let kind=category(slug)||knownKind;if(!kind)return
 let type=kind==='aio'?'cooler':kind
 let raw=slug.replace(types.find(x=>x[0]===kind)[1],'').replace(/-cernyj|-cernaa/g,'').replace(/-belyj|-belaa/g,'-white').replace(/-/g,' ').toUpperCase()
 const t=trim(row?.[1]||raw),d=trim(row?.[2]||''),sku=d.match(/^\[([^\]]+)\]/)?.[1]||''
 const name=t.replace(/^(?:Корпус|Блок питания|Материнская плата|Оперативная память|Вентилятор|Система охлаждения|Процессор|Видеокарта|Термопаста|Кулер для процессора) /i,'')
 const brand=name.replace(/^DDR\w* .?DIMM |^\d+ (?:ТБ|ГБ) (?:M.2 \w+ накопитель|Жесткий диск|2.5.+?накопитель) /i,'').split(' ')[0].slice(0,20)
 let spec=d.replace(/^\[.+?\]\s*/,'').slice(0,140)
 let a={id:'d'+id,url:'https://www.dns-shop.ru/product/'+id+'/'+slug+'/',type,name,brand,sku,full:t,spec:spec||'Из карты товаров DNS',mapped:true,white:/belyj|belaa|white|[-]wh[-]/i.test(slug),rgb:/rgb/i.test(slug+d),price:row?.[3]||null,tracker:row?.[0],asof:row?.[4],available:row?.[5],refLink:row?.[6]}
 let socket=d.match(/\b(AM[2345]\+?|LGA \d{3,4}(?:-v\d)?|sTRX4|TR4|FM2)\b/i)?.[1]
 const gb=/^\d+-(gb|tb)-/.test(slug)?parseInt(slug)*(slug.includes('-tb-')?1000:1):0
 if(type==='cpu'){a.socket=socket;a.intel=/^processor-intel/.test(slug);a.tdp=+d.match(/TDP\s*(\d+)/i)?.[1]||null}
 if(type==='board'){a.socket=socket;a.mem=d.match(/DDR[23456]/i)?.[0];a.series=name.split(' ').slice(1).join(' ');a.atx=d?/standard-atx|e-atx|(^| )ATX\b/i.test(d):!/\d{3}m-/.test(slug);a.panel=/msi/i.test(brand)?'JFP1':'PANEL';a.unknownSize=!d}
 if(type==='case'){
  a.xr=/xr-|CG5|o11-|aqua|glass|CH690|CH780|KING-95|C305|Crystal|WD1|P30|CM1/i.test(slug)
  a.mini=/micro-atx|mini-itx/i.test(d)&&!/standard-atx|e-atx/i.test(d)
  a.total=null;a.unknownSize=!d
 }
 if(type==='ram'){a.mem=slug.match(/ddr\d/)?.[0].toUpperCase();a.gb=+slug.match(/-(\d+)-gb$/)?.[1]||0;a.count=+d.match(/ГБ [xх×] ([1248]) шт/)?.[1]||1}
 if(type==='gpu'){a.label=/radeon/i.test(slug)?'RADEON':/intel-arc/.test(slug)?'ARC':'GEFORCE';a.fans=/trio|triple|gaming-oc|x3-|tuf-|aorus|ventus-3x/.test(slug)?3:/gt-1030|gt-710|single/.test(slug)?1:2;a.ref=true;a.pins=/gt-1030|gt-710/.test(slug)?'нет':null}
 if(type==='psu'){a.watt=+d.match(/(\d{3,4}) Вт/)?.[1]||+slug.match(/-(\d{3,4})w-/)?.[1]||null;a.cert=d.match(/80\+ (\w+)/)?.[1]||'ATX'}
 if(type==='cooler'){a.sockets=[];a.aio=kind==='aio';a.fanSize=+d.match(/(92|120|140)\s*(?:мм|x)/)?.[1]||120
 if(a.aio)a.mm=+slug.match(/(360|240|280|120|420)(?!\d)/)?.[1]||(/три секции/.test(d)?a.fanSize*3:/две секции/.test(d)?a.fanSize*2:null)}
 if(type==='ssd'||type==='disk'){a.gb=gb;a.model=(row?name.split(brand).pop():raw).trim().slice(0,21)||'SSD';a.hdd=/zestkij-disk/.test(slug);if(!row){a.name=raw+' '+gb+' ГБ';a.full=a.name}}
 if(type==='fan')a.size=+d.match(/(\d{2,3}) x (\d{2,3}) мм/)?.[2]||120
 return a
}
module.exports={item,category,parseTable,compact,stamp,matchTable,variants}
