const fs=require('node:fs'), assert=require('node:assert/strict')
const {code}=require('./build.cjs')
const api=new Function(code()+';return {db,HP,itemsById,gear,validate,automaticArmor,defaults,pairOptions,affixBank,evaluateRolls,verify,create,replay,solver,visibleItem,pieceStats}')()
const {db,HP,validate,automaticArmor,defaults,pairOptions,affixBank,evaluateRolls,verify,create,replay,solver,visibleItem,pieceStats}=api
const icons=require('./art.cjs')()
for(const g of db.gear){
 const [label,uri]=icons[g.id]
 assert(label&&uri.startsWith('data:image/'))
 for(const v of g.variants){
  const subs=v.stats.find(z=>z[0]==='secondary')[2]
  assert(subs.CDMG[1]>=subs.CR[1]*6-1e-8)
 }
}
const dir='examples/'
const oldGear=JSON.parse(fs.readFileSync(dir+'示例-双专属关闭减伤.json','utf8'))
const migration=structuredClone(oldGear.config)
validate(migration)
assert.deepEqual(migration.items,oldGear.config.items.map(p=>visibleItem(p)&&!api.itemsById[p.id].owner?{...p,who:0}:p))
replay(migration,oldGear.results.over)
const shared=automaticArmor(defaults())
const bySlot=pairOptions(shared)
for(const k of [0,3,4]){
 const [[a,b],[x,y]]=bySlot[k]
 assert(a!==b&&x===b&&y===a)
}
assert.equal(pairOptions(shared,true)[3].length,1)
shared.items.find(p=>p.id==='gear-160').score=20
assert.equal(pairOptions(shared,true)[3].length,2)
shared.items=shared.items.filter(p=>p.id!=='gear-138')
assert.throws(()=>pairOptions(shared),/共用武器/)
shared.ex[6]=true
const weapons=pairOptions(shared)[0]
assert.equal(weapons.length,1)
assert.deepEqual(weapons[0].map(j=>shared.items[j].id),['gear-35','gear-137'])
shared.items=shared.items.filter(p=>p.id!=='gear-137')
assert.throws(()=>pairOptions(shared),/共用武器/)
console.log('Shared inventory migration, both assignment directions, quantity and exclusive restrictions passed')
const files=fs.readdirSync(dir).filter(x=>x.startsWith('示例-')&&x.endsWith('.json'))
for(const file of files){
 const saved=JSON.parse(fs.readFileSync(dir+file,'utf8'))
 const config=automaticArmor(structuredClone(saved.config))
 if(config.ex[6]&&config.ex[7])config.objective='over'
 const bank=affixBank(config)
 validate(config)
 assert(config.items.filter(p=>!visibleItem(p)).every(p=>p.score===18))
 const picks=pairOptions(config).map(l=>l[0])
 const results={}
 for(const name of ['over','safe']){
  const prev=saved.results[name]
  replay(saved.config,prev)
  const s=create(config,prev.mode,picks,prev.node3)
  const a=s.encode(prev.plan)
  const [ns,fs]=[6,7].map(j=>bank(prev.mode,picks,j).profiles)
  let best
  for(const n of ns)for(const f of fs){
   const q=evaluateRolls(s,config,a,n,f)
   if(!q||q.issue)continue
   const rolls=[n.rolls,f.rolls]
   const {total,over}=q.z,margin=Math.min(...q.gates.map(g=>g[1]))
   const score=name==='over'?over:margin*1e6+over/HP
   if(!best||score>best.score)best={...prev,picks,rolls,weaponMain:n.weaponMain,total,over,margin,score,min:q.life.min}
  }
  assert(best)
  assert(best.score>=prev.score-1e-5)
  const cleared=structuredClone(config)
  // Deliberately contaminate the old editable values. Replays must use result rolls.
  for(const p of cleared.items)p.used=['HP%','HP%','HP%']
  const checked=replay(cleared,best)
  assert(!checked.issue)
  assert.equal(checked.z.total,best.total)
  results[name]=best
  console.log(file,name,ns.length*fs.length,'profiles, overkill',best.over)
 }
 if(process.argv.includes('--refresh'))fs.writeFileSync(dir+file,JSON.stringify({config,results},null,2))
}
const bad=automaticArmor(defaults())
bad.items=bad.items.filter(p=>p.id!=='gear-143')
bad.items.find(p=>p.id==='gear-144').who=0
assert.throws(()=>pairOptions(bad))
const c=automaticArmor(defaults())
c.ex={6:true,7:true}
for(const v of c.items){
 if(visibleItem(v))v.grade={Weapon:'UR3',Jewelry:'UR2',Gloves:'UR1'}[api.itemsById[v.id].slot]
}
const picks=pairOptions(c).map(l=>l[0])
const bank=affixBank(c)
for(let j of [6,7]){
 const {profiles,sturdy}=bank(0,picks,j)
 for(const p of [...profiles,...sturdy]){
  const pieces=p.profile.pieces
  assert.equal(p.rolls.flat().length,15)
  for(let i=0;i<5;i++)for(const k of p.rolls[i])assert(Object.hasOwn(pieceStats(pieces[i]).sub,k))
 }
 assert(profiles.length>10)
}
const sample=automaticArmor(defaults())
for(const p of sample.items)p.used=['HP%','HP%','HP%']
sample.seconds=1
let outcome={},pack
const go=solver(sample,0,1,v=>{pack=v;Object.assign(outcome,v.outcomes)})
go(1020)
assert(pack.affixChecks>0)
assert(outcome.over.win&&outcome.over.over>0)
for(const r of Object.values(outcome))if(r)replay(sample,r)
console.log('automatic rolls, mixed grades, shared items, legacy independence and time-limited search passed')
