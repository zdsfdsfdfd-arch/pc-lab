import {refineCase} from './catalogGeometry'
import photoSheet from './casephotos.json'
// Measured or estimated depth, height without the feet, width.  Family rules
// precede generic tokens (e.g. Mini-ITX in a list of *supported* boards).
const profiles=[
 [/a4\s*h2[o0]\b|g99\s*a4h2o/,'a4',[326,239,140],'plain','holes','inset'],
 [/fractal.*terra/,'terra',[343,212,153],'terra','slots','foot'],
 [/fractal.*ridge/,'ridge',[374,380,110],'fabric','holes','bank'],
 [/fractal.*mood/,'pillar',[212,442,212],'fabric','fabric','foot'],
 [/fractal.*era 2/,'era',[366,302,165],'plain','holes','foot'],
 [/fractal.*era itx/,'era',[325,305,166],'plain','holes','column'],
 [/thermaltake.*tr ?100\b/,'tr100',[391,280,179],'plain','holes','rail'],
 [/meshroom s|meshlicious/,'vertical',[247,350,167],'fine','holes','top'],
 [/meshroom d/,'shoebox',[363,237,167],'fine','holes','brow'],
 [/corsair 2000d|nzxt h2 flow/,'vertical',[275,445,200],'fine','holes','foot'],
 [/the tower (?:100|200|250)|ch170|ch270/,'upright',[274,405,234],'fine','holes','side'],
 [/the tower (?:300|500|600|900)/,'tower',[342,550,368],'panorama','holes','brow'],
 [/ch160 plus|ch260/,'cube',[438,305,225],'fine','glass','rail'],
 [/ch160\b/,'cube',[336,265,200],'fine','glass','rail'],
 [/ap201/,'ap201',[460,337,205],'fine','holes','brow'],
 [/ap303|ap304/,'compact',[435,364,215],'fine','holes','brow'],
 [/nr200|i100 pro|k101 mesh|montech ten|performance 1 m|perfomance 1 m/,'shoebox',[365,263,185],'plain','holes','top'],
 [/jonsbo (?:n2|n3|n4|n6)\b/,'nas',[294,245,238],'bay','holes','brow'],
 [/jonsbo (?:t[6789]|c6|v12)\b|jonsplus z20|jonsbo z20/,'portable',[350,283,202],'fine','holes','rail'],
 [/jonsbo d(?:31|32|33|34|41)\b/,'shortbox',null,'fine','glass','bank'],
 [/lian li a3\s*m/,'miniDeck',[443,306,194],'ribs','holes','foot'],
 [/lian li b4[wx]/,'miniDeck',[420,273,191],'fine','holes','top'],
 [/o11.*evo xl/,'dualXL',[522,515,304],'panorama','glass','dual'],
 [/o11.*air/,'airmini',[400,368,288],'fine','glass','top'],
 [/o11.*mini v2/,'dualMini',[423,376,273],'panorama','glass','top'],
 [/o11.*mini/,'dualMini',[420,366,270],'panorama','glass','top'],
 [/o11.*vision/,'vision',[448,432,288],'panorama','glass','rail'],
 [/o11/,'dual',[478,456,290],'panorama','glass','dual'],
 [/lian li sup01/,'sup',[404,522,212],'plain','glass','rail'],
 [/lian li (?:vector )?v100/,'vseries',null,'panorama','glass','side'],
 [/lian li v150/,'towerAir',[466,462,233],'tinted','glass','top'],
 [/hyte y[67]0/,'bevel',[470,456,315],'panorama','glass','rail'],
 [/hyte y40|hyte x50(?! air)|h[69] flow/,'dual',null,'panorama','glass','top'],
 [/fractal.*north/,'north',null,'wood','glass','top'],
 [/fractal.*define|pop silent|air 1000 silent|silent base|silentmax|dark silent|silent hill/,'quietBox',null,'plain','metal','top'],
 [/fractal.*torrent|meshify|pop (?:xl |mini |2 )?air|focus 2|fractal.*epoch/,'intake',null,'fine','glass','top'],
 [/antec flux|timberline|element w|namu|wood edition|wood\b|walnut|bamboo/,'timberFace',null,'wood','glass','top'],
 [/gamemax (?:infinity|vista|abyss)|visio(?!n)|vista gt|f[vx][12]\d\d|king (?:15|45|65|95)|sky two(?! gx)|\bhs0[12]|tg3 curved|curved|curve tg|iota c[57]|gamma c[57]2|view (?:170|270|290|380|500|510)|atlas [mp]|core p[68]|mpg vixta|pano|maestro 900|gt502|\ba31\b|ap202|jonsbo tk|jonsbo d[234]00|\b(?:3500|4500|2500)x\b|(?:case|xpg) invader x|xt view|phanteks nv|elite (?:681|690)|darkflash (?:c27|c28|b27|ds900|l280|th285)|geometric future model 5/,'showcase',null,'panorama','glass','top'],
 [/xastra q|invader q|megaview|uview|1stplayer (?:miku|cv|ov|infinity|au[678])|pride invader|pccooler c3 ?[tbqwm]|powercase (?:vision|byteflow)|ocypus iota|gamemax n90|ginzzu (?:cl|gl)|crystal|vision|aquarium|panoram|cg[35]\d\d|ch(?:780|690)|zalman p[13456]0|light base|air 5400|gamdias neso|montech xr\b/,'showcase',null,'panorama','glass','top'],
 [/foxline fl (?:10|20|21)|exegate mi (?:20|30)|dexp dc 2501|inwin bl0|\bslim\b/,'slim',[365,321,114],'plain','metal','bank'],
 [/exegate (?:xp|cp|un|aa|ba|qa|ma|mevo|evo|fl)|ginzzu [abdv]\d|dexp dc[uvm]? |chieftec (?:uni|elox|libra|pro |atlas)|foxline|deepcool (?:cc310|smarter|wave)|office|business|inwin ear|fsp s1|formula v line cs|zalman t[68]|cooler master elite 30/,'officeBox',null,'bay','metal','brow'],
 [/firebase|trilobite|chamfer|geometric|td500|td300|forge|talos|matrix|matrexx|mistral|warrior|fighter|mb311/,'faceted',null,'chamfer','glass','top'],
 [/airflow|mesh|flow|\bair\b|force|xastra a|valor|gamer|gaming|micro|hyperhub|ch[35]|cc[356]|skr|aeris|sky |fsp|sama|powercase|xpg|lancool|zalman|1stplayer|thermaltake|b[l]?oody/,'intake',null,'fine','glass','top']
]
const norm=s=>String(s||'').toLowerCase().replace(/[\s_.‐‑–—/\\-]+/g,' ').trim()
export const isA4=a=>!!a&&profiles[0][0].test(norm([a.name,a.sku,a.url].join(' ')))
export function chassis(a,pic,r){
 const name=norm([a.name,pic?.name,a.sku,a.url?.split('/')[5]].join(' '))
 const spec=[a.spec,pic?.spec,a.details].filter(Boolean).join(' ').toLowerCase()
 const sheet=photoSheet[a.url?.split('/')[4]]
 const match=profiles.find(v=>v[0].test(name))
 const small=/компактный \(sff\)|mini itx only|малый форм/i.test(spec)
 const large=/super.tower|full.tower|\bevo xl\b|\b(?:xl|7000d|9000d|tower 600|ax700)\b/.test(name+' '+spec)
 const mini=!!(small||a.mini||/mini.tower|mini tower|micro tower/.test(spec)||/\b(?:micro|mini|nano)\b|\bq\w*\d+m\b|\ba\d{3}m\b|ch3[67]0/.test(name)&&!/standard.atx/.test(spec))
 let [_,family,dims,style,side,where]=match||[null,small?'shoebox':'unclassified',null,small?'plain':a.xr?'panorama':'fine',small?'holes':'glass',small?'bank':'top']
 const fixed=!!dims
 const details=sheet&&sheet.style!=='lancool'?sheet:null
 const meshName=/mesh|сетчат|airflow/.test(name)
 const woodName=/wood|walnut|bamboo|дуб|дерев/.test(name)
 const frosted=/\btg\b|tempered glass|закал[её]нн.{0,6}стек/.test(name+' '+spec)
 const fans=[...[pic?.spec,a.spec,a.details].find(x=>/\d\s*[хx×]\s*\d{2,3}\s*мм/i.test(x||''))?.matchAll(/(\d)\s*[хx×]\s*(80|92|120|140|160|170|180|200)\s*мм/ig)||[]].map(v=>[+v[1],+v[2]])
 const supplied=fans.length?fans.reduce((t,[n])=>t+n,0):null
 const amount=/\b0f\b|fanless/.test(name)?0:supplied??(typeof a.total==='number'?a.total:+name.match(/(?:^|\s)([1-9])\s*(?:[af]?rgb|x?f\w+|f\b)/i)?.[1]||null)
 const rgb=!!(a.rgb||/rgb|prism|spectra|halo|xfx|подсветка вентилятор/.test(name+' '+spec))
 const simple=family==='unclassified'&&!rgb&&!meshName&&!(amount>1)
 if(simple)style='plain'
 if(meshName&&family!=='north'&&!['terra','ridge','pillar'].includes(family))style='fine'
 if(woodName&&!['panorama','terra'].includes(style))style='wood'
 if(family==='north'&&meshName||/ch160 mesh|c6 itx|meshroom/.test(name))side='holes'
 if(frosted&&family!=='a4')side='glass'
 if(/\bsolid\b|металлическ.{1,5}боков/.test(name+' '+spec))side='metal'
 if(/glass front|x3 glass|matrexx (?:50|55 v3)|4000x|470t|view 200/.test(name))style='tinted'
 if(/d(?:31|41|32) std/.test(name))style='plain'
 if(/c6 handle|ch160|z20 mesh/.test(name))where='rail'
 if(simple&&/exegate|chieftec|dexp|ginzzu|foxline|inwin|fsp/.test(name)){side='metal';where='bank'}
 if(!details&&family!=='a4'&&r?.panels){
  const detected=r.panels
  if(detected.front&&['intake','unclassified','faceted','officeBox','showcase'].includes(family)&&!woodName&&!meshName)style=detected.front
  if(detected.side&&!frosted&&family!=='vision')side=detected.side
  if(detected.io&&['unclassified','intake','showcase','officeBox','faceted'].includes(family))where=detected.io
 }
 if(details){style=details.style;side=details.side;where=details.where||where}
 if(sheet?.style==='lancool')side='split'
 let panoramic=style==='panorama'
 const low=/a3\s?m|b4[wx]|d3[12]|ap201/.test(name)||['shoebox','portable','shortbox','nas','miniDeck','cube','compact','ap201','terra','a4','tr100','era'].includes(family)
 const dual=panoramic&&(/king |o11|h9 |hyte|aquarium|cg5|invader q|xastra q[rwt]?([567]\d\d)|gt502|light base|view 380|corsair 2500|crystal cq|iota c/.test(name)||family==='dual')
 const vertical=['pillar','vertical','upright','tower'].includes(family)
 if(!dims){
  if(large)dims=dual?[534,531,318]:[529,525,248]
  else if(dual)dims=mini?[405,362,267]:[448,431,286]
  else if(low||small)dims=small&&!/d[34]1/.test(name)?[354,266,179]:[428,337,210]
  else if(family==='officeBox')dims=mini?[355,347,176]:[407,399,184]
  else if(mini)dims=panoramic?[393,372,226]:[381,372,201]
  else dims=panoramic?[436,435,243]:[429,442,211]
  if(/north xl/.test(name))dims=[503,499,240]
  else if(/north/.test(name)&&family==='north')dims=[447,453,215]
  else if(/cc560/.test(name))dims=[432,463,215]
  else if(/air 903/.test(name))dims=[478,480,230]
  else if(/v100/.test(name))dims=mini?[398,360,224]:[446,427,235]
  else if(/king 95/.test(name))dims=[475,425,300]
  else if(/ch360/.test(name))dims=[428,416,215]
  else if(/d41/.test(name))dims=[452,392,205]
  else if(/d31/.test(name))dims=[452,344,205]
  if(r?.ratio3d&&!sheet){
   const adapt=(n,t)=>Math.round(n*Math.min(1.17,Math.max(.86,.55+.45*t/n)))
   dims=[adapt(dims[0],r.ratio3d[0]*dims[1]),dims[1],adapt(dims[2],r.ratio3d[1]*dims[1])]
  }else if(r&&!sheet&&r.photoAspect>0){const k=Math.max(.82,Math.min(1.19,r.photoAspect/Math.hypot(dims[0],dims[2])*dims[1]));dims=[Math.round(dims[0]*Math.sqrt(k)),Math.round(dims[1]/Math.sqrt(k)),dims[2]]}
 }
 const support=/mini.itx/i.test(spec)&&!/(?:micro|standard|e).atx|mini.dtx/i.test(spec)
 const itx=family==='a4'||family==='terra'||family==='ridge'||family==='tr100'||support&&small
 const hasC=/type[\s-]?c|usb[\s-]?c/i.test(spec)||/\buc\b|usb c|type c/.test(name)
 let count=details?.n??(amount==null?null:Math.min(3,Math.max(0,amount-1)))
 if(!details&&r?.panels?.fans&&style==='fine'&&amount!==0)count=r.panels.fans
 if(style==='plain'||style==='fabric'||style==='terra'||family==='a4')count=0
 const rear=amount!==null?amount>(count||0):details?details.n>0:rgb
 const handle=/ch160|\bhandle\b|jonsplus z20|jonsbo t8|montech heritage/.test(name)
 const color= /pink|розов/.test(name)?0xe4a7b6:/зелен|зелён|green|zelenyj|jade/.test(name)?0x829888:/silver|serebrist|серебрист/.test(name)?0xbcbec0:/yellow|желт|жёлт|zeltyj|bumblebee/.test(name)?0xe4b531:/красн|krasnyj|red\b/.test(name)?0xbd4244:/синий|голуб|blue|goluboj/.test(name)?0x77a4cb:/mint|бирюз|biruz/.test(name)?0x8acec9:/sand|бежев|bezevyj/.test(name)?0xd2c2ab:/purple|fiolet|фиолет/.test(name)?0x9085ac:/серый|grey|gray|seryj/.test(name)?0x62666a:null
 return refineCase(a,{name,family,dims,fixed,slots:pic?.slots,style,side,where,mini:mini||itx,large,panoramic,dual,low,vertical,handle,itx,color,rgb,amount,count,diameter:details?.diameter||fans.find(([n])=>n>=2)?.[1],rear,hasC,deck:details?.deck||0,source:family==='a4'||sheet?.style==='lancool'?'custom':details?'reviewed':r?.panels?'scan':match?'family':'estimated'},spec,details)
}

export function envelope(shape){
 const v=shape.style.build
 const [width,height,depth]=v.dims
 const unit=v.family==='a4'?244/170:Math.max(1,356/width,(v.mini?356:411)/height,178/depth)
 return [width,height,depth].map(n=>Math.round(n*unit*10)/10)
}
