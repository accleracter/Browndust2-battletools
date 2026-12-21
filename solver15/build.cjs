const fs=require('node:fs')
const rd=f=>fs.readFileSync(f,'utf8').replace(/^\ufeff/,'')
const code=()=>['const DATABASE='+rd('data.json'),'const BRANCHES='+rd('routes.json'),...['gear.js','model.js','core.js','routes.js','affixes.js','sp.js','search.js'].map(rd)].join('\n;\n')
module.exports={rd,code}
