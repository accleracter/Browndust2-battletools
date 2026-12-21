const fs=require('node:fs'),assert=require('node:assert/strict')
const {code}=require('./build.cjs')
const {HP,automaticArmor,defaults,solver,replay,enabledRoutes,routeKeys,teamModes,create,pairOptions,routePlans,routeValid}=new Function(code()+';return {HP,automaticArmor,defaults,solver,replay,enabledRoutes,routeKeys,teamModes,create,pairOptions,routePlans,routeValid}')()
const config=automaticArmor(defaults())
Object.assign(config,{ex:{6:true,7:true},team:3,objective:'over',threads:1,seconds:5})
assert.deepEqual(teamModes(config),[0,1,2,3])
assert.deepEqual(teamModes({...config,team:4}),[3])
assert.deepEqual(enabledRoutes(config),routeKeys)
assert.deepEqual(enabledRoutes({...config,route:'double'}),routeKeys)
const picks=pairOptions(config).map(row=>row[0])
for(const mode of teamModes(config))for(const route of routeKeys){
 const s=create(config,mode,picks,false,undefined,route)
 assert.equal(s.role[3],mode===0||mode===3?'葛拉纳德':'黎维塔')
 assert.equal(s.role[4],mode===0||mode===1?'克蕾西亚':'帕莱特')
 assert(routePlans(mode,route).some(p=>routeValid(route,s,s.encode(p))),mode+' '+route)
}
function run(c,time){
 const results={}
 let counts
 const tick=solver(c,0,1,t=>{counts=t.routeCounts;Object.assign(results,t.outcomes)})
 tick(time)
 for(const k of enabledRoutes(c))assert(counts[k]>0,k+' skipped')
 for(const [key,r] of Object.entries(results)){
  if(!r){delete results[key];continue}
  const {s,z,life}=replay(c,r)
  if(key.includes('_'))assert.equal(key.split('_')[0],s.route)
  const none=s.route==='none',dual=s.route==='double'
  assert.equal(z.trace[3].g,3)
  if(!none)assert.equal(z.trace[s.route==='late'?5:4].g,2)
  assert.equal(r.plan[57]===88,dual)
  for(const w of z.trace){
   assert.equal(w.costs.some(q=>q.a===5),!none)
   assert.equal(!!w.support.second,dual&&w.t>=13)
   assert.equal(w.spend,w.costs.reduce((a,q)=>a+q.sp,0)+(w.support.second?.skill||0)+(w.t===1&&!none?3:0))
   if(w.t<15)assert.equal(life.rows[(w.t-1)/2].filter(x=>!x.absent).length,none?7:dual&&w.t>=11?9:8)
   if(none&&w.dispel)assert(w.dispel.rows[5].absent)
  }
  if(r.win)assert(z.kill===15&&z.total>HP&&life.min>0)
 }
 return results
}
const saving=process.argv.includes('--save')
const results=run(config,saving?5000:1550)
for(const k of ['double','late','early'])assert(results[k+'_over']&&results[k+'_safe'],k)
assert(results.none_near||results.none_over)
assert.equal(results.over.over,Math.max(...routeKeys.map(k=>results[k+'_over']?.over||0)))
for(const k of routeKeys){
 const r=results[k+'_over']||results[k+'_near']
 console.log(k,r.win?(r.over/1e8).toFixed(2):r.reason,'min HP',r.min,'mode',r.mode)
}
assert.equal(replay({...config,route:'single'},results.double_over).s.route,'double')
assert.throws(()=>replay(config,{...results.double_over,route:'early'}))
const absent=structuredClone(config)
absent.lv[14]=-1
assert.deepEqual(enabledRoutes(absent),['none'])
assert.throws(()=>replay(absent,results.double_over))
const solo=run(absent,350)
assert(solo.none_near||solo.none_over)
assert(Object.values(solo).every(q=>q.route==='none'))
if(saving)fs.writeFileSync('examples/联合搜索-路线对比.json',JSON.stringify({config,results},null,2))
console.log('Route comparisons, equipment, survival, SP, absent ET and per-route replay passed')
