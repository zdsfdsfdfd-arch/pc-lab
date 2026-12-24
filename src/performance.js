import sessions from './game-runs.json'

// PC Lab estimates use relative performance tiers. Units are internal,
// not advertised clocks or measured frame rates. 4060 and 12400 = 100.
// The broad tiers interpolate between raster and CPU benchmark classes.
// See README for the source comparisons, assumptions and exclusions.
const gpuTier={
 GTX750TI:16,GTX1050:20,GTX1050TI:23,GTX1060:38,GTX1070:50,GTX1070TI:55,GTX1080:60,GTX1080TI:76,
 GTX1650:32,GTX1650SUPER:40,GTX1660:50,GTX1660TI:54,GTX1660SUPER:54,
 RTX2060:65,RTX2060SUPER:76,RTX2070:80,RTX2070SUPER:91,RTX2080:95,RTX2080SUPER:102,RTX2080TI:115,
 RTX3050:60,RTX3060:86,RTX3060TI:106,RTX3070:122,RTX3070TI:132,RTX3080:156,RTX3080TI:168,RTX3090:172,RTX3090TI:184,
 RTX4060:100,RTX4060TI:124,RTX4070:156,RTX4070SUPER:177,RTX4070TI:189,RTX4070TISUPER:197,
 RTX4080:220,RTX4080SUPER:223,RTX4090:257,RTX5050:94,RTX5060:124,RTX5060TI:145,RTX5070:186,
 RTX5070TI:218,RTX5080:235,RTX5090:285,
 RX550:14,RX560:19,RX570:35,RX580:40,RX590:45,RX5500:43,RX5500XT:46,RX5600XT:61,RX5700:68,RX5700XT:78,
 RX6400:30,RX6500XT:40,RX6600:73,RX6600XT:88,RX6650XT:90,RX6700:101,RX6700XT:111,RX6750XT:116,
 RX6800:140,RX6800XT:156,RX6900XT:164,RX6950XT:172,RX7600:97,RX7600XT:104,RX7700XT:144,RX7800XT:166,
 RX7900GRE:175,RX7900XT:203,RX7900XTX:226,RX9060XT:135,RX9070:197,RX9070GRE:169,RX9070XT:219,
 ARCA310:18,ARCA380:32,ARCA580:66,ARCA750:79,ARCA770:86,ARCB570:89,ARCB580:100
}
export function cpuTier(name){
 const key=name.toUpperCase().replace(/[^0-9A-Z]/g,'')
 const amd=key.match(/RYZEN([3579])(?:PRO)?([1-9]\d{3})([A-Z0-9]*)$/)
 if(amd){
  const [,tier,model,extra]=amd,n=Number(model),gen=+model[0]
  if(extra.includes('X3D'))return gen===9?181:gen===7?(n===7600?151:164):n===5500?112:n===5700?133:141
  if(gen<5)return [0,54,62,78,74][gen]+(tier==='3'?-11:tier==='5'?0:5)-(/G/.test(extra)?7:0)
  if(gen===5)return n<5500?71:n<5600||extra.includes('G')?83:n===5600?(extra==='X'?101:98):n===5700&&!extra?88:n<5800?104:n<5900?106:108
  if(gen===7)return n<7600?116:n===7600?(extra==='X'?125:120):130
  if(gen===8)return n<8600?92:n<8700?103:111
  if(gen===9)return tier==='5'?135:tier==='7'?142:146
 }
 if(/^ULTRA[579]\d{3}/.test(key))return key.startsWith('ULTRA5')?117:key.startsWith('ULTRA7')?133:141
 const core=key.match(/I([3579])(\d{4,5})([A-Z]*)$/)
 if(!core)return null
 const [,tier,model,suffix]=core,gen=Math.floor(+model/1000)
 if(gen<4||gen>14)return null
 const i3=tier==='3',i5=tier==='5',i7=tier==='7'
 const score=gen<8?i3?30:i5?42:54:gen<10?i3?46:i5?66:i7?75:83:
  gen<12?i3?61:i5?(gen===10?77:84):i7?91:97:
  gen===12?i3?86:i5?(+model>=12600?112:100):i7?124:132:
  i3?94:i5?(+model%1000>=600?136:110):i7?145:151
 return Math.round(score*(suffix==='T'?.87:1))
}
export function gpuScore(name,gb){
 const k=name.toUpperCase().replace(/[^A-Z0-9]/g,'')
 const v=gpuTier[k]
 if(!v)return null
 if(k==='RTX3050'&&gb===6)return 47
 if(k==='RTX3060'&&gb===8)return 72
 if(['RTX5060TI','RTX4060TI','RX9060XT'].includes(k)&&gb===8)return v*.96
 return v
}

// One chosen reference per game avoids mixing scenes, resolutions and
// different settings into a single average. CPU shares are estimates of
// the relative sensitivity of each scenario, not observed utilisation.
const profiles={
 cs:[.25,'i5-14400F'],dota:[.66,'i7-13700F'],rust:[.55,'i5-12400F'],eft:[.67,'i7-13700K'],
 val:[.76,'i5-12400F'],pubg:[.54,'Ryzen 5 5500'],fn:[.26,'i7-11700F'],cp:[.09,'Ryzen 9 5900X']
}
const pixels={1080:1,1440:2560*1440/(1920*1080),2160:4}
const refs=Object.fromEntries(Object.entries(profiles).map(([game,[,cpu]])=>[game,sessions.find(r=>r.game===game&&r.cpu===cpu)]))
const memory=(gb,min)=>gb>=min?1:gb>=min/2?.89:.64
export function predict(game,pc,res=1080){
 const ref=refs[game],cpu=cpuTier(pc.cpu),gpu=gpuScore(pc.gpu,pc.vram)
 if(!ref||!pixels[res]||!cpu||!gpu||!pc.ram||pc.ram<4)return null
 const cpuShare=profiles[game][0]
 const refPixels=ref.screen==='3440×1440'?3440*1440/(1920*1080):1
 const cpuTime=cpuTier(ref.cpu)/cpu
 const gpuTime=gpuScore(ref.gpu)/gpu*(pixels[res]/refPixels)**.72
 const min=['eft','rust'].includes(game)?32:16
 const ram=memory(pc.ram,min)/memory(ref.ram,min)
 const scale=ram/Math.sqrt(cpuShare*cpuTime**2+(1-cpuShare)*gpuTime**2)
 const avg=Math.max(1,Math.round(ref.avg*scale))
 const low=Math.max(1,Math.min(avg,Math.round(ref.low*scale*ram)))
 return {avg,low,ref}
}
