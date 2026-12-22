import {measured} from './catalogGeometry'
import {storedImage} from './profile'
// Nominal dimensions of the heat exchanger (not the overall fan span).
export function liquidDesign(a){
 const p=measured(a),pic=storedImage(a)
 const name=[a.name,pic?.name,a.sku].join(' ').toLowerCase().replace(/[-_]+/g,' ')
 const arctic=/liquid freezer iii\b/.test(name)
 const fx=/\bfx240 pro\b/.test(name)
 const le=/\ble(?:240|360)\b.*\bv2\b/.test(name),lt=/\blt720\b/.test(name),my=/mystique 360/.test(name)
 const lq=/\blq360\b(?! ultra)/.test(name),atmos=/atmos ii\b/.test(name)
 const lr=/\blr(?:360|480)[ds]\b/.test(name),dual=lr&&/0d\b/.test(name)
 const n=a.mm||240,fan=[140,280,420].includes(n)?140:n%92===0?92:120
 const count=Math.max(1,Math.min(4,Math.round(n/fan)))
 const f=count*fan
 const block=fx?'round':lr?'square':/tryx stage/.test(name)?'wrap':/xc998/.test(name)?'mirror':arctic?'vrm':my||lq?'screen':le?'frost':lt?'mirror':/panorama|tryx.*(?:se|360)/.test(name)?'wrap':
 /lcd|экран|дисплей/i.test((pic?.spec||'')+' '+name)||/kraken(?! core)|lq(240|360)|\blm(240|360)|galahad ii lcd|hydroshift|ryujin|mag coreliquid i/.test(name)?'screen':
 /liquid freezer ii\b/.test(name)?'vrm':({r:'round',b:'square',l:'screen',s:'frost',t:'wrap',f:'vrm',k:'screen',v:'screen',a:'square'})[p?.mark]||
 (/corsair|galahad|coreliquid|thermalright|\bl[es]/.test(name)?'square':'round')
 const round=block==='round'||block==='vrm'||block==='screen'&&/kraken|ryuo|elite capellix|flux|ultra v2/.test(name)
 const depth=arctic||lr?38:27
 const length=fx?276:lr?f+37:arctic?({240:277,280:317,360:398,420:458}[f]||f+38):atmos?(f===240?277:394):le||lt||my||lq?f+42:f+Math.round(22+Math.max(.25,Math.min(.78,p?.fill||.52))*26)
 const size=fx?[72,72,50]:lr?[84,76,43]:lq?[89,76,64]:atmos?[92.5,87,39]:le?[91,78,65]:lt?[94,80,68]:my?[93,77,66]:arctic?[92,92,62]:round?[72,72,53]:block==='wrap'?[97,80,70]:block==='screen'?[83,76,64]:[75,72,52]
 const pitch=fan===140?124.5:fan===92?82.5:105
 const blades=arctic?(/pro\b/.test(name)?7:5):/lian li|galahad|thermalright/.test(name)?9:7
 return {dual,fx,knownHeight:fx||le||my||lt||lq||atmos,specific:fx||lr||arctic||le||lt||my||lq||atmos,length,depth,size,block,round,count,fan,pitch,blades,span:f,ring:/lian li|infinity|lm\d|halo/.test(name),brand:(a.brand||a.name.split(' ')[0]).toUpperCase()}
}
export function seats(v){
 const pts=[],r=v.pitch/2
 // Work from the centre out, crossing to the opposite corner of a fan.
 const centers=Array.from({length:v.count},(_,i)=>v.fan*(i-(v.count-1)/2)).sort((a,b)=>Math.abs(a)-Math.abs(b))
 for(const x of centers)for(const [i,j] of [[1,1],[-1,-1],[1,-1],[-1,1]])pts.push([x+i*r,j*r])
 return pts
}
export function attachmentPoints(o,front,v){
 const [x,y,z]=o.radiator
 return seats(v).map(([u,w])=>front?[o.R+4,y+u,z-w]:[x+u,o.U+2,z+w])
}
export function pipeEnd(v){return v.span/2+(v.length-v.span)/4}
