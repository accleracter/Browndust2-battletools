const {code}=require('./build.cjs'),assert=require('node:assert/strict')
const fs=require('node:fs')
const api=new Function(code()+';return {HP,allKeys,burstInfo,clampSkill,validate,defaults,pairOptions,create,solver,verify,plans,replay,allowed,baseSets}')()
const {HP,allKeys,burstInfo,clampSkill,validate,defaults,pairOptions,create,solver,verify,plans,replay,allowed,baseSets}=api
assert.equal(allKeys.length,22)
assert.equal(Object.keys(burstInfo).length,10)
assert(baseSets.every(team=>team.slice(0,5).every(a=>a.pieces.every(p=>p.score===18&&p.grade==='UR4'))))
const choose=c=>pairOptions(c).map(row=>row[0])
const c=defaults()
assert.equal(c.dianaP3,'off')
Object.assign(c.lv,{1:3,2:4,12:4,13:1})
Object.assign(c.fire,{6:2,16:2,19:2})
validate(c)
const s=create(c,0,choose(c))
const p=s.encode(plans[0][0])
const z=verify(s,c,p)
assert.equal(z.issue,'')
assert.equal(z.z.kill,15)
assert(z.z.total>HP&&z.life.min>0&&z.z.openingGauge>=1000)
assert(z.z.trace.every(t=>t.spend<=t.start))
assert(z.z.trace.at(-1).costs.some(q=>q.k===19&&q.b===2))
assert.equal(verify(s,{...c,fire:{...c.fire,19:1}},p),null)
assert.equal(verify(s,{...c,lv:{...c.lv,13:-1}},p),null)
const pressure=q=>q.trace.find(t=>t.dispel).dispel
const auraRows=q=>pressure(q).rows.map(row=>row.entries.filter(e=>e.source===7).length)
assert.equal(pressure(z.z).rows[2].count,6)
assert.equal(pressure(z.z).auraHeld,true)
assert.equal(auraRows(z.z)[2],2)
assert(auraRows(z.z).every((n,i)=>i===2||n<=1))
const noAura=p.slice()
noAura[68]=0 // T5's aura expires before T14. Skip the T13 renewal.
const out=s.diag(noAura,true)
assert.equal(pressure(out).auraHeld,false)
assert(auraRows(out).every(n=>n===0))
assert.equal(pressure(out).rows[2].count,4)
const capped=defaults()
capped.ex={6:true,7:true}
capped.dianaP3='on'
const enabled=create({...c,dianaP3:'on'},0,choose(c))
const late=enabled.diag(enabled.encode(plans[0][0]),true)
assert.equal(pressure(late).u,14)
assert.equal(pressure(late).rows[2].count,7)
assert.deepEqual(late.trace.slice(0,7).map(v=>v.dianaGuard),[true,true,true,false,false,true,true])
const full=create(capped,0,choose(capped))
const old=full.encode(plans[0][1])
const failed=full.diag(old,true)
assert.equal(pressure(failed).rows[2].count,10)
assert(pressure(failed).rows[2].clear)
assert.equal(failed.trace[6].costs.find(a=>a.a===2).discount,0)
assert.deepEqual([failed.invalid,failed.failT,failed.required,failed.available],['SP',15,23,22])
const corrected=old.slice()
corrected[61]=65
const patched=verify(full,capped,corrected)
assert.equal(patched.issue,'')
assert.equal(patched.z.over,23988931444)
assert.equal(patched.z.trace[7].costs.find(a=>a.a===7).propAura,true)
assert.equal(patched.life.rows[5][2].raw,3176)
assert.equal(patched.z.trace[6].dianaGuard,false)
const reduced={...capped,dianaP3:'off'}
const noGuard=create(reduced,0,choose(reduced))
const original=noGuard.encode(plans[0][1])
const kept=verify(noGuard,reduced,original)
assert.equal(kept.issue,'')
assert.equal(pressure(kept.z).rows[2].count,9)
assert(!pressure(kept.z).rows[2].clear)
assert(kept.z.trace.every(t=>!t.dianaGuard))
assert.equal(kept.life.rows[5][2].left,6758)
assert.equal(kept.z.trace[6].costs.find(q=>q.a===2).sp,4)
assert.deepEqual([kept.z.trace[7].start,kept.z.trace[7].spend],[23,23])
assert.equal(kept.z.over,24993362713)
console.log('P3 off: T12 HP',kept.life.rows[5][2].left,'T13 remaining %',100*(1-kept.z.d13/HP),'T15 over',kept.z.over)
const loseAura=corrected.slice()
loseAura[68]=0
const purged=full.diag(loseAura,true)
assert(!purged.trace[6].costs.find(a=>a.a===7).propAura)
assert(!purged.trace[7].costs.find(a=>a.a===7).propAura)
console.log('Diana: owner only, dispel threshold, SP loss and recast passed')
if(process.argv.includes('--aura')){
 const {total,over}=patched.z
 const margin=Math.min(...patched.gates.map(q=>q[1]))
 const result={mode:0,node3:true,picks:full.picks,plan:full.decode(corrected),win:true,total,over,margin,min:patched.life.min,reason:''}
 replay(capped,result)
 const results={safe:{...result,score:margin*1e6+over/HP},over:{...result,score:over}}
 fs.writeFileSync('examples/示例-双专属光环计数修正版.json',JSON.stringify({config:capped,results},null,2))
}
if(process.argv.includes('--p3')){
 const dir='examples/'
 const {total,over}=kept.z
 const margin=Math.min(...kept.gates.map(q=>q[1]))
 const result={mode:0,node3:false,picks:noGuard.picks,plan:noGuard.decode(original),win:true,total,over,margin,min:kept.life.min,reason:''}
 replay(reduced,result)
 assert.throws(()=>replay(capped,result))
 const results={safe:{...result,score:margin*1e6+over/HP},over:{...result,score:over}}
 fs.writeFileSync(dir+'示例-双专属关闭减伤.json',JSON.stringify({config:reduced,results},null,2))
 const demo=dir+'示例-无专属四件降破三件限火.json'
 const saved=JSON.parse(fs.readFileSync(demo))
 saved.config.dianaP3='off'
 for(const r of Object.values(saved.results)){r.node3=false;replay(saved.config,r)}
 fs.writeFileSync(demo,JSON.stringify(saved,null,2))
}
for(const dianaP3 of ['off','on','auto']){
 const cfg={...capped,dianaP3}
 for(let tid=0;tid<2;tid++){
  const results={}
  solver(cfg,tid,2,v=>Object.assign(results,v.outcomes))(130)
  for(const r of Object.values(results))if(r){
   replay(cfg,r)
   if(dianaP3!=='auto')assert.equal(r.node3,dianaP3==='on')
  }
  if(!tid&&dianaP3!=='on')assert(results.over.over>=24993362713)
 }
}
const shared=defaults()
shared.items[0].who=0
shared.items.splice(5,1)
assert.throws(()=>pairOptions(shared))
const bad=defaults()
bad.fire[1]=1
assert.throws(()=>validate(bad))
let tested=0,plansChecked=0
for(const k of Object.keys(burstInfo).map(Number))for(let limit=0;limit<=3;limit++){
 let a=defaults()
 a.team=k===24?2:k===10?1:0
 a.fire[k]=limit
 let u=create(a,a.team,choose(a)),p=u.encode(plans[a.team][0])
 for(let j=0;j<=3;j++){
   assert.equal(clampSkill(k*4+j,a),k*4+Math.min(j,limit))
   if(j>limit){
     let b=p.slice()
     b[0]=k*4+j
     assert.equal(allowed(a,u,b),false)
   }
 }
 let outcomes
 solver(a,0,1,v=>outcomes=v.outcomes)(35)
 for(let r of Object.values(outcomes)){
  if(!r)continue
  assert(r.plan.every((v,i)=>i%11>7||(v&3)<=(a.fire[v>>2]||0)))
  const y=replay(a,r)
  assert(y.z.trace.every(t=>t.costs.every(q=>q.b<=(a.fire[q.k]||0))))
  plansChecked++
 }
 tested++
}
console.log('burst cases',tested,'replays',plansChecked)
const results={}
solver(c,0,1,v=>Object.assign(results,v.outcomes))(1000)
assert(results.safe?.win&&results.over?.win)
for(const [key,r] of Object.entries(results)){
 if(key.endsWith('near')){
  if(r)assert(replay(c,r).issue)
  delete results[key]
  continue
 }
 const {z,issue,life}=replay(c,r)
 assert(!issue)
 console.log('demo',JSON.stringify({total:z.total,over:z.over,t6:z.openingGauge,t10:100-z.d10/HP*100,t12:100-z.d12/HP*100,pressure:z.pressure,min:life.min,gates:r.margin}))
}
if(process.argv.includes('--sample'))fs.writeFileSync('examples/示例-无专属四件降破三件限火.json',JSON.stringify({config:c,results},null,2))
