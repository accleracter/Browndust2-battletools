const {code,rd}=require('./build.cjs'),fs=require('fs'),path=require('path')
const dir=path.resolve('../dist')
fs.mkdirSync(dir,{recursive:true})
const art='const art='+JSON.stringify(require('./art.cjs')(process.argv[2]))
const source=rd('page.html').replace('</style>',rd('inventory.css')+'\n</style>')+'\n<script id="engine">\n'+code()+'\n</script>\n<script type="text/plain" id="worker">\n'+rd('worker.js')+'\n</script>\n<script>\n'+art+';\n'+rd('inventory.js')+'\n'+rd('app.js')+'\n</script></html>'
fs.writeFileSync(path.join(dir,'Tide-T15-5.5.0.html'),source)
console.log('HTML',source.length)
