'use strict'
// All hits crit in this raid model. For every grade, one CDMG roll is worth at
// least as much as the excess-rate conversion of one CR roll (including ties).
// Enumerate legal flat magic / magic % / crit damage splits per item, keeping
// the strongest magic total at each attainable crit damage value.
function offenseProfiles(u,pieces){
 const h=gear.heroes[u.id],base=gear.unarmed(h,gear.defaults,u.bond)
 let states=[{flat:0,mul:0,cd:0,rolls:[]}]
 for(const p of pieces){
  const {sub}=pieceStats(p)
  const basic=effects({...p,used:['CDMG','CDMG','CDMG']})
  basic.CDMG-=3*sub.CDMG[1]
  for(let k in basic)base[k]=(base[k]||0)+basic[k]
  const next=new Map()
  for(let i=0;i<=(sub.MATK?3:0);i++)for(let j=0;j<=(sub['MATK%']?3-i:0);j++){
   const roll=[...Array(i).fill('MATK'),...Array(j).fill('MATK%'),...Array(3-i-j).fill('CDMG')]
   for(const v of states){
    // Tenths of a percent for lower grades.
    const flat=v.flat+i*(sub.MATK?.[1]||0),mul=v.mul+Math.round(10*j*(sub['MATK%']?.[1]||0)),cd=v.cd+Math.round(10*(3-i-j)*sub.CDMG[1])
    const key=(flat*2000+mul)*3000+cd
    if(!next.has(key))next.set(key,{flat,mul,cd,rolls:[...v.rolls,roll]})
   }
  }
  states=[...next.values()]
 }
 const best=new Map()
 for(let v of states){
  let power=Math.floor((base.MATK+v.flat)*(1+((base['MATK%']||0)+v.mul/10)/100)+1e-7)
  if(!best.has(v.cd)||best.get(v.cd).power<power)best.set(v.cd,{power,rolls:v.rolls})
 }
 let max=-1,profiles=[]
 for(const [cd,v] of [...best.entries()].sort((a,b)=>b[0]-a[0])){
  if(v.power<=max)continue
  max=v.power
  const profile=panel(u,pieces.map((p,i)=>({...p,used:v.rolls[i]})))
  ensure(profile.stat===v.power,'副词条面板复算不一致')
  profiles.push({rolls:v.rolls,profile})
 }
 return profiles
}
function affixBank(c){
 const cache=new Map()
 return (mode,picks,who)=>{
  const parts=picks.map(pair=>c.items[pair[who-6]])
  const key=who+':'+picks.map(pair=>pair[who-6]).join('/')
  if(cache.has(key))return cache.get(key)
  const u=baseSets[mode][who],profiles=offenseProfiles(u,parts)
  // Only the starting point uses an estimated buff set. Final comparisons
  // replay the timeline, including the actual aura, debuffs and SP thresholds.
  const rank=({profile:p})=>p.stat*(100+p.cd+220+6*Math.max(0,p.cr+80-100))
  profiles.sort((a,b)=>rank(b)-rank(a))
  const sturdy=[]
  for(let n=1;n<=3;n++){
   const rolls=profiles[0].rolls.map(a=>a.slice())
   rolls[1].fill('HP%',0,n)
   sturdy.push({rolls,profile:panel(u,parts.map((p,i)=>({...p,used:rolls[i]})))})
  }
  const result={profiles,sturdy}
  if(cache.size>=100)cache.delete(cache.keys().next().value)
  cache.set(key,result)
  return result
 }
}
// Re-use geometric tables and action indices while re-evaluating an identical
// rotation with different equipment. Keep survival and damage on the same panels.
function evaluateRolls(s,c,a,n,f){
 const roster=s.roster.slice()
 roster[6]=n.profile;roster[7]=f.profile
 const o={...s.o,aux:roster,checkGauge:false,diagnostic:true}
 for(const [idx,prefix] of [[6,'n'],[7,'f']]){
  const p=roster[idx]
  o[prefix+'a']=p.stat;o[prefix+'c']=p.cr;o[prefix+'d']=p.cd;o[prefix+'h']=p.hp;o[prefix+'def']=p.def
 }
 const diag=s.m.createEvaluator(o)
 return verify({...s,roster,diag,life:z=>s.life(z,roster)},c,a)
}
