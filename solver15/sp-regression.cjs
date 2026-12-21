const fs=require('node:fs'),assert=require('node:assert/strict')
const {code}=require('./build.cjs')
const {create,clampSkill,verify,replay,spChoices,spBudget,explainSP,spSweep,reverseSpend,spResult,winScore,finishSP,solver,HP}=new Function(code()+';return {create,clampSkill,verify,replay,spChoices,spBudget,explainSP,spSweep,reverseSpend,spResult,winScore,finishSP,solver,HP}')()
const lib=JSON.parse(fs.readFileSync('examples/联合搜索-路线对比.json','utf8'))
function sample(key,cap){
 const c=structuredClone(lib.config),r=lib.results[key]
 c.fire[15]=c.fire[16]=cap
 const s=create(c,r.mode,r.picks,r.node3,r.rolls,r.route)
 const a=s.encode(r.plan).map((v,i)=>i%11===6?clampSkill(v,c):v)
 const q=verify(s,c,a)
 assert(!q.issue)
 const before=spResult(r,s,a,q),res={}
 for(const kind of ['safe','over']){
  res[kind]=res[r.route+'_'+kind]={...before,score:winScore(kind,q.z,before.margin)}
 }
 return {c,base:{s,a,...q},res}
}
const {c,base,res}=sample('double_safe',1)
const snapshot=JSON.stringify(res)
assert.equal(base.z.over,1323080889)
assert.equal(base.a[48],0)
assert.equal(base.a[70],0)
const moves=spChoices(c,base.s,base.a,base.z)
const disc=moves.filter(x=>x.k===13&&!x.old)
assert.deepEqual(disc.map(x=>x.t),[13,9,1])
assert.equal(disc[0].cost,1)
assert.equal(disc[0].net,2)
assert.equal(disc[1].cost,2)
assert.equal(disc[1].net,3)
const turns=[...reverseSpend(c,base,'safe',1)].map(x=>x.move.t)
assert(turns.length>0&&turns.every((t,i)=>!i||t<=turns[i-1]))
assert.equal(JSON.stringify(res),snapshot)
const stats=finishSP(c,res)
assert(stats.checked>0&&stats.improved>0)
for(const [key,r] of Object.entries(res)){
 const y=replay(c,r)
 assert.equal(y.z.kill,15)
 assert(r.over>base.z.over&&r.margin>=Math.min(...base.gates.map(g=>g[1])))
 assert.equal(y.life.min,833)
 assert.equal(y.a[48],52)
 assert.equal(y.a[70],52)
 for(const w of y.z.trace){
  assert(w.spend<=w.start&&w.overflow>=0)
  for(const x of w.costs)assert(x.b<=(c.fire[x.k]||0))
 }
 assert.equal(y.z.trace.at(-1).start-y.z.trace.at(-1).spend,4)
 assert.equal(y.z.trace[4].overflow,16)
}
assert.equal(res.over.over,3169422710)
const after=JSON.stringify(res)
finishSP(c,res)
assert.equal(JSON.stringify(res),after)
const tight=sample('double_over',3)
const t13=spChoices(tight.c,tight.base.s,tight.base.a,tight.base.z).find(x=>!x.old&&x.k===13&&x.t===13)
assert.equal(t13.slack,3)
assert.equal(spBudget(tight.base.z)[6].spare,0)
assert.equal(explainSP(tight.c,tight.base,t13,'over'),'T15 缺 3 SP')
const tightBefore=tight.res.over.over
finishSP(tight.c,tight.res)
assert(tight.res.over.over>=tightBefore)
assert.equal(tight.res.over.plan[70],0)
const absent=structuredClone(c)
absent.lv[13]=-1
assert(!spChoices(absent,base.s,base.a,base.z).some(x=>x.k===13))
const auto=sample('early_over',2)
finishSP(auto.c,auto.res)
assert.equal(auto.res.over.plan[70],52)
assert(auto.res.over.over>auto.base.z.over)
const synthetic=spBudget({trace:[{start:12,spend:5,overflow:3},{start:30,spend:27,overflow:0},{start:15,spend:15,overflow:0}]})
assert.deepEqual(synthetic.map(w=>w.spare),[3,0,0])
let offers=0
for(const x of spSweep(tight.c,tight.base))if(x.donor)offers++
assert(offers>0)
if(process.argv.includes('--save')){
 const dir='../dist/sp'
 fs.mkdirSync(dir,{recursive:true})
 for(const [name,raw] of [['调整前',JSON.parse(snapshot)],['调整后',res]]){
  const {over,safe}=raw
  fs.writeFileSync(dir+'/内肯双1火-'+name+'.json',JSON.stringify({config:c,results:{over,safe}},null,2))
 }
}
console.log('Double 1 fire',base.z.over,'->',res.over.over,'swaps tried',offers,'backward checks',stats.checked)
let pack,results={}
const tick=solver(c,0,1,x=>{pack=x;Object.assign(results,x.outcomes)})
tick(1400)
assert(pack.reverseChecks>0&&pack.spChecks>=pack.reverseChecks)
finishSP(c,results)
for(const r of Object.values(results))if(r){
 const y=replay(c,r)
 if(r.win)assert(y.z.total>HP&&y.life.min>0)
}
console.log('Automatic worker replay passed',pack.reverseChecks,pack.spChecks,results.over?.over)
