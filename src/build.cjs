const fs=require('fs'),esbuild=require('esbuild')
process.chdir(__dirname)
fs.mkdirSync('../dist',{recursive:true})
const read=f=>fs.readFileSync(f,'utf8')
const write=(f,v)=>fs.writeFileSync(f,v)
const compile=f=>esbuild.buildSync({absWorkingDir:__dirname,entryPoints:[f],write:false,bundle:true,charset:'utf8',minify:true,target:['chrome102','firefox105','safari16'],legalComments:'inline'}).outputFiles[0].text.replace(/<\/script/ig,'<\\/script')
if(process.argv[2]==='thumb'){
 write('thumb.html','<!doctype html><meta charset=utf-8><body style="margin:0;background:radial-gradient(ellipse at 50% 48%,#283347,#0e1019)"><script>'+compile('thumb.js')+'</script>')
}else{
 const emojis=require('lucide')
 const icons={}
 for(let k of 'ChartNoAxesColumn Crosshair Swords Radiation ShieldHalf ScanLine SquareMousePointer Castle Flame Target Cpu MonitorPlay Wind Thermometer AirVent Clock3 Gamepad2 Gauge Moon Pause RotateCcw Gpu ChartSpline Waves Pipette Syringe Filter ArrowDownWideNarrow Box Boxes GraduationCap FolderOpen CircleHelp CircleQuestionMark Check CheckCheck CircleCheck CircleCheckBig ChevronRight ChevronLeft ChevronDown ArrowRight ArrowLeft RotateCcw Rotate3d Scan Maximize Minimize Plus Minus ZoomIn ZoomOut Lightbulb Tags Tag Layers Layers3 Mouse MousePointer2 Move3d Move Hand Pencil PenLine Trash2 Save Bookmark Download Upload X ExternalLink CircleAlert TriangleAlert Info Power Play ArrowUpRight Wrench Cpu MemoryStick HardDrive Fan CircuitBoard Cable PcCase PlugZap Zap Monitor MonitorCheck Sparkles RefreshCw Search ListChecks Copy Undo2 PackageOpen BadgeCheck Focus Ellipsis MoreHorizontal PanelRightOpen PanelRightClose Split SlidersHorizontal SlidersVertical SquareStack BookOpen ShieldCheck Lock CheckCircle2 LightbulbOff Eye EyeOff RotateCw Undo CornerDownLeft HelpCircle FolderPlus ScanLine Expand'.split(' ')){
  if(emojis[k])icons[k]=emojis[k].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([n,value])=>n+'="'+value+'"').join(' ')+'/>').join('')
 }
 let font=['latin','cyrillic'].map(lang=>'@font-face{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,'+fs.readFileSync('../node_modules/@fontsource-variable/onest/files/onest-'+lang+'-wght-normal.woff2').toString('base64')+') format("woff2");unicode-range:'+(lang==='cyrillic'?'U+0400-052F,U+2116,U+20BD':'U+0000-03FF,U+2000-20BC,U+20BE-FFFF')+'}').join('')
 let licenses=['three/LICENSE','lucide/LICENSE','@fontsource-variable/onest/LICENSE'].map(f=>fs.existsSync('../node_modules/'+f)?read('../node_modules/'+f):'').join('\n')
 const assets=Object.keys(JSON.parse(read('meshes/credits.json')))
 const title='PC Lab · Мастерская сборки ПК'
 const head='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1a1b1d"><title>'+title+'</title><style>'+font+read('style.css')+read('picker.css')+read('scan.css')+read('workshop.css')+read('money.css')+read('guide.css')+read('cooling.css')+read('games.css')+read('fps.css')+'</style></head><body>'+read('ui.html')
 const foot='<!--'+licenses.replaceAll('--','—')+'--></body></html>'
 const bundle='window.ICONS='+JSON.stringify(icons)+';'+compile('start.js')
 const files=Object.fromEntries(assets.map(k=>[k,fs.readFileSync('meshes/'+k+'.glb').toString('base64')]))
 write('../dist/PC-Lab.html',head+'<script>window.MODELS='+JSON.stringify(files)+';'+bundle+'</script>'+foot)
 const web='../dist/site/'
 fs.mkdirSync(web+'meshes',{recursive:true})
 for(const k of assets)fs.copyFileSync('meshes/'+k+'.glb',web+'meshes/'+k+'.glb')
 const rev=require('node:crypto').createHash('sha256').update(bundle).digest('hex').slice(0,12)
 write(web+'lab.js',bundle)
 write(web+'.nojekyll','')
 const startup='<div id="siteStart" style="position:fixed;inset:0;background:#191b1c;display:grid;place-content:center;text-align:center;z-index:5000"><strong style="font-size:30px;color:white">PC <span style="color:#ffa75e">Lab</span></strong><p id="siteHint" style="color:#c3c9cb;max-width:360px;padding:14px">Открываем мастерскую…</p><noscript>Для работы нужен JavaScript.</noscript></div>'
 const mark=read('ui.html').match(/<svg\b[^>]*>[\s\S]*?<\/svg>/)[0]
  .replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor','#ff9d49')
 const favicon='<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+Buffer.from(mark).toString('base64')+'">'
 const webHead=head.replace('</head>',favicon+'</head>')
 write(web+'index.html',(webHead+startup+'<script defer src="./lab.js?v='+rev+'" onerror="document.getElementById(\'siteHint\').textContent=\'Не удалось загрузить мастерскую. Проверь соединение и обнови страницу.\'"></script>'+foot).replace(/\r\n/g,'\n'))
}
