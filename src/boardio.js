// Pick points are stored in unscaled board-local coordinates before batching.
// Simplified boards expose a training layout, not a product-specific pinout.
const pi=Math.PI
export function internals(o,b){
 const {bw:w,bh:h,top,left}=o,items=[]
 function add(key,title,detail,x,y,z,side){
  items.push({key,title,detail,point:[x-w/2,h/2-y,z],side})
 }
 const pin=(key,title,detail,side,z=10)=>{
  const [x,y]=o[key];add(key,title,detail,x-left,top-y,z,side)
 }
 pin('eps','CPU_PWR · 8 pin','Питание процессора от блока питания. Ищи кабель CPU или EPS 4+4. У кабеля видеокарты PCIe 6+2 другой ключ.',0,13)
 if(/b650m? gaming plus/i.test(b.name))add('eps2','CPU_PWR2','Второй вход питания процессора. Если он нужен для твоей конфигурации, подключи отдельный кабель EPS по инструкции платы. В уроке подключаем основной вход.',51,10,13,0)
 pin('cpufan',o.headers.cpu?.name||'CPU_FAN','Сюда подключают вентилятор процессора или провод оборотов от СЖО. Плата считывает его обороты и управляет скоростью.',1)
 if(o.headers.pump)pin('pump',o.headers.pump.name,'Для помпы жидкостного охлаждения. У некоторых СЖО питание идёт отдельно от БП, а на плату передаётся сигнал оборотов.',0)
 add('socket',b.socket||'Сокет CPU','Гнездо процессора. Сверь сокет, совмести треугольные метки и закрой фиксатор. Процессор должен лечь без усилия.',o.cx-left,top-o.cy,9,0)
 add('dimm','DIMM · '+(b.mem||'память'),o.two?'Слоты модулей памяти. Вырез на планке должен совпасть с ключом в слоте.':'Слоты памяти. Для пары модулей на этой схеме выбери A2 и B2 — второй и четвёртый от процессора.',o.dimm[o.two?0:1],67,12,1)
 pin('atx','ATX · 24 pin','Основное питание материнской платы. Совмести защёлку штекера с выступом на колодке и вставь разъём полностью.',1,13)
 add('m2','M.2','Разъём для SSD. Проверь длину и интерфейс накопителя, вставь плату под небольшим углом и закрепи её на стойке.',o.m2x,o.m2y,11,1)
 for(const [i,h] of o.headers.list.entries()){
  if(h===o.headers.cpu||h===o.headers.pump)continue
  const [x,y]=h.point,info=h.kind==='argb'?'Адресная подсветка 5 В. У штекера три контакта с пропуском.':h.kind==='rgb'?'Подсветка RGB 12 В. Четыре контакта подряд.':h.kind==='pump'?'Дополнительный разъём охлаждения процессора.':'Питание корпусного вентилятора или сигнал PWM для хаба. Подсветка подключается отдельно.'
  add(h===o.headers.fans[0]?'sysfan':'header'+i,h.name,info+' '+o.headers.status+'.',x-left,top-y,10,Number(x>left+w/2))
 }
 add('pcie','PCIe x16','Основной слот видеокарты. Открой защёлку, совмести контакты и прижми карту ровно. Отдельно подключи питание, если оно требуется.',80,top-o.slot,14,0)
 add('sata','SATA','Сюда подключается узкий кабель данных накопителя. Второй, более широкий разъём диска подключи к блоку питания.',w-6,o.sataBank,17,1)
 pin('audio','HD_AUDIO','Звук и микрофон на корпусе. У штекера HD AUDIO один контакт закрыт. Сверь его с отсутствующим штырьком на плате.',0)
 pin('usb2','USB 2.0','Колодка для USB 2.0 на корпусе или внутреннего контроллера. Совмести закрытое отверстие с пропущенным контактом.',0)
 pin('usb','USB 3 · 19 pin','Кабель передних USB‑A. Совмести направляющую и вставляй штекер прямо, чтобы не погнуть контакты.',0)
 pin('typec','USB‑C · Type‑E','Внутренний разъём для переднего USB‑C корпуса. Его форма отличается от внешнего порта USB‑C.',1)
 pin('panel',b.panel||'JFP1 · кнопки','Провода POWER SW и RESET SW идут от кнопок корпуса. Для индикаторов PLED и HDD LED важна полярность. Сверь расположение контактов в инструкции платы.',1)
 return {items,center:[0,0,8],height:h,width:w}
}

export function rearConnectors(io,o,b,offset,height,{box,circ,torus,label}){
 const items=[],silver=0xadb4bf,black=0x080b10,gold=0xdba55c
 const pro=/b550m pro.vdh/i.test(b.name),gaming=/b650m? gaming plus/i.test(b.name)
 const micro=/b650m /i.test(b.name),wifi=/wi[ -]?fi|wireless/i.test(b.name)
 const exact=(pro||gaming)&&wifi,scale=height/116
 const yOf=u=>height/2-u*scale
 const add=(key,title,detail,x,u,side,z=4)=>{
  items.push({key,title,detail,point:[-o.bw/2-offset-z,o.bh/2-18-u*scale,x+14],side})
 }
 const video='Для монитора. Этот выход работает только при поддержке встроенной графики процессором. С дискретной картой монитор обычно подключают к самой карте.'
 function port(x,u,w,h,shade=black,round=.4){
  const y=yOf(u)
  box(io,silver,x,y,1.7,w+1.3,h*scale+1.4,1.3,round)
  box(io,shade,x,y,2.34,w,h*scale,.6,round)
 }
 function jack(x,u,color){
  const y=yOf(u)
  circ(io,color,x,y,2,3.47,1.56)
  torus(io,silver,x,y,2.45,3.45,.35)
  circ(io,black,x,y,2.86,2.16,.34)
 }
 function usb(x,u,color){
  port(x,u,4.9,11)
  box(io,color,x+1.05,yOf(u),2.82,1.58,9.9*scale,.61,.21)
  for(let i=0;i<4;i++)box(io,gold,x+.19,yOf(u+(i-1.5)*2.04),3,.45,.65,.14)
 }
 function display(x,u,dp){
  port(x,u,4.4,13,black,.88)
  box(io,0x53575a,x,yOf(u),2.78,1.3,11*scale,.35)
  for(let i=-7;i<=7;i++)box(io,gold,x-.53,yOf(u+i*.64),3,.35,.33,.16)
  for(const i of dp?[1]:[-1,1])box(io,silver,x-1.65,yOf(u+i*6.05),2.83,2,1.45,.42).rotation.z=i*pi/4
  add(dp?'dp':'hdmi',dp?'DisplayPort':'HDMI',video,x,u,dp?1:0)
 }
 function lan(x,u){
  port(x,u,10.1,11.7)
  const y=yOf(u)
  box(io,black,x+5.45,y,2.72,2.1,5,.65)
  for(let k=-3.5;k<4;k++)box(io,gold,x-2.4,y+k*1.06*scale,2.9,4,.45,.51)
  for(const i of [-1,1])box(io,i<0?0xf6b03b:0x67ac55,x+5.32,y+i*4.88*scale,2.91,1.31,2.15,.65)
  add('lan',gaming?'LAN · 2,5 Гбит/с':'LAN · RJ‑45','Проводное соединение с роутером или сетевым коммутатором. Вставь кабель Ethernet до щелчка защёлки.',x,u,1)
 }
 const blue=0x198ada,red=0xb82733
 if(exact){
  const y=yOf(5)
  box(io,black,-8,y,1.69,6,6,1.4,.7)
  torus(io,silver,-8,y,2.37,2.43,.5)
  circ(io,0x43464e,-8,y,2.9,1.98,1.83)
  label(io,'BIOS',1,y,1.28,7,2.7)
  add('flash','Flash BIOS','Кнопка обновления прошивки через выделенный USB. Это не кнопка включения ПК. Сначала проверь руководство именно своей платы.',-8,5,0)
 }
 if(pro){
  port(6,24,7.65,13,0x14213b,1.55)
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)circ(io,black,6+j*2.1,yOf(24+i*2.3+j*.54),2.91,.64,.49)
  for(let i of [-1,1])sides(6,24+i*8.6)
  function sides(x,u){circ(io,silver,x,yOf(u),2.2,1.94,2);circ(io,black,x,yOf(u),3.3,.87,.42)}
  add('vga','VGA','Аналоговый выход для монитора. Нужен процессор со встроенной графикой и подходящий кабель.',6,24,1)
  display(-8,24,true);display(-8,46,false)
  for(const x of [0,7])usb(x,46,blue)
  jack(6,62,0x575474)
  for(let i=0;i<6;i++)circ(io,0x939399,6+1.21*Math.sin(i*pi/3),yOf(62)+1.34*Math.cos(i*pi/3),3.1,.29,.42)
  add('ps2','PS/2','Круглый порт для совместимой клавиатуры или мыши. Проверь расположение штырьков.',6,62,1)
  for(const x of [-9,-2])usb(x,62,0x4b5054)
  add('legacy','USB 2.0','Два порта для клавиатуры, мыши и другой периферии с небольшой скоростью передачи данных.',-6,62,0)
  lan(6,79)
  for(const x of [-9,-2])usb(x,79,blue)
  add('usb5','USB‑A · 5 Гбит/с','Синие порты для флешек и внешних устройств. Скорость зависит также от устройства и кабеля.',-6,79,0)
 }else{
  display(1,17,true);display(-8,17,false)
  lan(6,37)
  for(const x of [-9,-2])usb(x,37,red)
  usb(-2,54,red)
  add('usb10',gaming?'USB‑A · 10 Гбит/с':'USB‑A','Прямоугольные порты для внешних устройств. Для быстрой передачи данных проверь обозначение скорости в спецификации платы.',-2,54,1)
  if(gaming||/type.?c/i.test(b.spec||'')){
   port(-9,54,4.15,8.45,black,1.61)
   box(io,0x717c84,-9,yOf(54),2.83,1.11,6.35,.51,.25)
   add('usbc',gaming?'USB‑C · '+(micro?10:20)+' Гбит/с':'USB‑C','Симметричный разъём для периферии и внешних дисков. Форма USB‑C сама по себе не гарантирует вывод видео.',-9,54,0)
  }else usb(-9,54,red)
  for(const x of [-10.2,-3.5,3.2,9.9])usb(x,73,blue)
  add('usb5',gaming?'USB‑A · 5 Гбит/с':'USB‑A · группа','Порты для клавиатуры, мыши, накопителей и других USB-устройств. Сверь скорость по маркировке платы.',4,73,1)
 }
 if(wifi){
  const u=pro?94:87
  for(const x of [-6.1,6.1]){
   circ(io,gold,x,yOf(u),2.84,3.98,3.45,pi/2,0,6)
   for(let i=0;i<4;i++)torus(io,gold,x,yOf(u),4.31+i*.62,2.7,.57)
   circ(io,0xece7d9,x,yOf(u),6.1,2.51,.6);circ(io,gold,x,yOf(u),6.5,.69,.6)
  }
  add('wifi','Антенны Wi‑Fi','Прикрути обе антенны к резьбовым гнёздам модуля беспроводной связи. Они помогают приёму Wi‑Fi и Bluetooth.',-6.1,u,0,7)
 }
 const six=gaming&&!micro,u=six?100:108
 for(let i=-1;i<=1;i++)jack(i*8.3,u,[0xed86ae,micro?red:0x8bd892,0x6aaadd][i+1])
 add('lineout','Выход звука','Центральное гнездо этой группы — выход на наушники или колонки. При подключении сверяйся с подписью Line Out.',0,u,1)
 add('mic','Микрофон','Микрофонный вход Mic In. Для гарнитуры с одним комбинированным штекером может понадобиться разветвитель.',-8.3,u,0)
 add('linein','Линейный вход','Line In принимает аналоговый сигнал от внешнего источника звука.',8.3,u,1)
 if(six){
  for(let i=-1;i<=1;i++)jack(i*8.3,110,[0xaaa9ab,0xf59e4b,0x3c3d42][i+1])
  add('surround','Многоканальный звук','Дополнительные выходы на тыловые и боковые колонки, центральный канал и сабвуфер.',0,110,0)
 }
 const group=(key,...locations)=>{
  const item=items.find(i=>i.key===key)
  if(item)item.extra=locations.map(([x,u])=>[item.point[0],o.bh/2-18-u*scale,x+14])
 }
 group('wifi',[6.1,pro?94:87])
 if(pro)group('usb5',[0,46],[7,46],[-2,79],[-9,79])
 else{
  group('usb5',[-10.2,73],[-3.5,73],[9.9,73])
  group('usb10',[-9,37],[-2,37],...(!items.some(i=>i.key==='usbc')?[[-9,54]]:[]))
 }
 return {items,height,width:30,center:[-o.bw/2-offset-2,o.bh/2-18-height/2,14],rear:true,exact}
}
