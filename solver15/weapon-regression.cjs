const fs=require('node:fs'),assert=require('node:assert/strict')
const {code}=require('./build.cjs')
const api=new Function(code()+';return {weaponMains,resolveWeapon,affixBank,validate,replay,create,verify,spResult,gloveChecks,pairOptions,finishGear,gloveRank}')()
const {weaponMains,resolveWeapon,affixBank,validate,replay,create,verify,spResult,gloveChecks,pairOptions,finishGear,gloveRank}=api
const sample=JSON.parse(fs.readFileSync('examples/示例-双专属关闭减伤.json','utf8'))
const c=validate(sample.config),r=sample.results.over
replay(c,r)
const weapon=c.items[r.picks[0][0]]
assert.equal(weapon.id,'gear-35')
assert.deepEqual(weaponMains(weapon),['MATK','MATK%'].flatMap(a=>['MATK','MATK%','CR','CDMG'].map(b=>[a,b])))
assert.equal(weaponMains({...weapon,mainLock:['MATK%','auto']}).length,4)
assert.equal(weaponMains({...weapon,mainLock:['auto','CR']}).length,2)
assert.throws(()=>weaponMains({...weapon,mainLock:['CDMG','auto']}),/不合法/)
assert.throws(()=>resolveWeapon(weapon,['MATK','ATK']),/不符/)
assert.deepEqual(weaponMains(c.items[r.picks[0][1]]),[undefined])
const [shackle,dragon]=r.picks[4]
assert.equal(c.items[shackle].id,'gear-144')
assert.equal(c.items[dragon].id,'gear-143')
const dragon2=c.items.push(structuredClone(c.items[dragon]))-1
c.items[shackle].score=23
c.objective='over'
const s=create(c,r.mode,r.picks,r.node3,r.rolls),a=s.encode(r.plan)
const old={...spResult(r,s,a,verify(s,c,a)),route:'double'}
assert.equal(old.over,24862783529)
const base=replay(c,old)
assert.equal(base.s.roster[6].stat,3581)
const all=pairOptions(c,true)[4]
const both=all.find(pair=>pair.includes(dragon)&&pair.includes(dragon2))
assert(both&&both[0]!==both[1])
const variants=[...gloveChecks(c,old,base,all)].filter(x=>x.picks[4]===both)
assert.equal(variants.length,8)
assert.equal(variants[0].nStat,3479)
assert.equal(variants[0].over,24349296616)
assert.equal(variants[1].nStat,3607)
assert.equal(variants[1].over,24993362713)
const results={over:old,safe:old,double_over:old,double_safe:old}
finishGear(c,results)
const best=results.over
assert.equal(best.over,24993362713)
assert.equal(best.score,gloveRank(best,'over'))
assert.deepEqual(best.picks[4],both)
assert.deepEqual(best.weaponMain,['MATK','MATK%'])
assert.deepEqual(best.plan,old.plan)
assert.deepEqual(best.rolls,old.rolls)
assert.equal(replay(c,JSON.parse(JSON.stringify(best))).s.roster[6].stat,3607)
assert.throws(()=>replay(c,{...best,weaponMain:['MATK','MATK']}),/复算/)
assert.throws(()=>replay(c,{...best,picks:[...best.picks.slice(0,4),[dragon,dragon]]}),/冲突/)
const locked=structuredClone(c),ex=locked.items[r.picks[0][0]]
ex.mainLock=['MATK%','CDMG']
ex.main=weaponMains(ex)[0]
validate(locked)
assert.throws(()=>replay(locked,best),/不符/)
const bank=affixBank(locked)(r.mode,best.picks,6)
assert(bank.profiles.length>0)
for(const v of bank.profiles.concat(bank.sturdy))assert.deepEqual(v.weaponMain,ex.main)
const shackle2=c.items.push({...structuredClone(c.items[shackle]),score:24})-1
const tie=[...gloveChecks(c,old,base,[[shackle2,dragon]])].find(x=>x.picks[4][0]===shackle2)
assert.equal(tie.over,best.over)
assert.equal(tie.nStat,3607)
assert.deepEqual(tie.weaponMain,['MATK','MATK'])
if(process.argv.includes('--save')){
 const dir='../dist/comparison/'
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'双龙鳞对比.json',JSON.stringify({config:c,results},null,2))
}
console.log('Eight mains, locks, two distinct dragons, 23/24 shackles, fixed timeline and legacy replay passed')
