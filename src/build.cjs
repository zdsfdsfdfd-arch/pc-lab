const fs=require('fs'),esbuild=require('esbuild')
process.chdir(__dirname)
fs.mkdirSync('../dist',{recursive:true})
const read=f=>fs.readFileSync(f,'utf8')
const write=(f,v)=>fs.writeFileSync(f,v)
const compile=f=>esbuild.buildSync({absWorkingDir:__dirname,entryPoints:[f],write:false,bundle:true,minify:true,target:['chrome102','firefox105','safari16'],legalComments:'inline'}).outputFiles[0].text.replace(/<\/script/ig,'<\\/script')
if(process.argv[2]==='thumb'){
 write('thumb.html','<!doctype html><meta charset=utf-8><body style="margin:0;background:radial-gradient(ellipse at 50% 48%,#283347,#0e1019)"><script>'+compile('thumb.js')+'</script>')
}else{
 const emojis=require('lucide')
 const icons={}
 for(let k of 'Pipette Syringe Filter ArrowDownWideNarrow Box Boxes GraduationCap FolderOpen CircleHelp CircleQuestionMark Check CheckCheck CircleCheck CircleCheckBig ChevronRight ChevronLeft ChevronDown ArrowRight ArrowLeft RotateCcw Rotate3d Scan Maximize Minimize Plus Minus ZoomIn ZoomOut Lightbulb Tags Tag Layers Layers3 Mouse MousePointer2 Move3d Move Hand Pencil PenLine Trash2 Save Bookmark Download Upload X ExternalLink CircleAlert TriangleAlert Info Power Play ArrowUpRight Wrench Cpu MemoryStick HardDrive Fan CircuitBoard Cable PcCase PlugZap Zap Monitor MonitorCheck Sparkles RefreshCw Search ListChecks Copy Undo2 PackageOpen BadgeCheck Focus Ellipsis MoreHorizontal PanelRightOpen PanelRightClose Split SlidersHorizontal SlidersVertical SquareStack BookOpen ShieldCheck Lock CheckCircle2 LightbulbOff Eye EyeOff RotateCw Undo CornerDownLeft HelpCircle FolderPlus ScanLine Expand'.split(' ')){
  if(emojis[k])icons[k]=emojis[k].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([n,value])=>n+'="'+value+'"').join(' ')+'/>').join('')
 }
 let font=['latin','cyrillic'].map(lang=>'@font-face{font-family:Onest;font-weight:100 900;src:url(data:font/woff2;base64,'+fs.readFileSync('../node_modules/@fontsource-variable/onest/files/onest-'+lang+'-wght-normal.woff2').toString('base64')+') format("woff2");unicode-range:'+(lang==='cyrillic'?'U+0400-052F,U+2116,U+20BD':'U+0000-03FF,U+2000-20BC,U+20BE-FFFF')+'}').join('')
 let licenses=['three/LICENSE','lucide/LICENSE','@fontsource-variable/onest/LICENSE'].map(f=>fs.existsSync('../node_modules/'+f)?read('../node_modules/'+f):'').join('\n')
 write('../dist/PC-Lab.html', '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PC Lab • Конструктор ПК</title><style>'+font+read('style.css')+read('picker.css')+read('scan.css')+read('workshop.css')+'</style></head><body>'+read('ui.html')+'<script>window.MODELS='+JSON.stringify(Object.fromEntries(Object.keys(JSON.parse(read('meshes/credits.json'))).map(k=>[k,fs.readFileSync('meshes/'+k+'.glb').toString('base64')])) )+';window.ICONS='+JSON.stringify(icons)+';window.THUMBS='+read('thumb.json')+';'+compile('start.js')+'</script><!--'+licenses.replaceAll('--','—')+'--></body></html>')
}
