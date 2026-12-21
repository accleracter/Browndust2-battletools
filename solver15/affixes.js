'use strict'
// All hits crit in this raid model. For every grade, one CDMG roll is worth at
// least as much as the excess-rate conversion of one CR roll (including ties).
// Enumerate legal flat magic / magic % / crit damage splits per item, keeping
// the strongest magic total at each attainable crit damage value.
function offenseProfiles(u,pieces){
 const h=gear.heroes[u.id]
 let states=[{flat:0,mul:0,cd:0,rolls:[]}]
 for(const p of pieces){
  const {sub}=pieceStats(p)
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
 // Build the roll lattice once, then combine it with every legal pair
 // of weapon primaries. Compare CD and CR with their actual combat buffs.
 const profiles=[]
 for(const weaponMain of weaponMains(pieces[0])){
  const loadout=pieces.slice()
  if(weaponMain)loadout[0]={...pieces[0],main:weaponMain}
  const base=gear.unarmed(h,gear.defaults,u.bond)
  for(const p of loadout){
   const basic=effects({...p,used:['CDMG','CDMG','CDMG']})
   basic.CDMG-=3*pieceStats(p).sub.CDMG[1]
   for(let k in basic)base[k]=(base[k]||0)+basic[k]
  }
  const best=new Map()
  for(let v of states){
   let power=Math.floor((base.MATK+v.flat)*(1+((base['MATK%']||0)+v.mul/10)/100)+1e-7)
   if(!best.has(v.cd)||best.get(v.cd).power<power)best.set(v.cd,{power,rolls:v.rolls})
  }
  let max=-1
  for(const [cd,v] of [...best.entries()].sort((a,b)=>b[0]-a[0])){
   if(v.power<=max)continue
   max=v.power
   const profile=panel(u,loadout.map((p,i)=>({...p,used:v.rolls[i]})))
   ensure(profile.stat===v.power,'副词条面板复算不一致')
   profiles.push({rolls:v.rolls,profile,weaponMain})
  }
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
   sturdy.push({rolls,weaponMain:profiles[0].weaponMain,profile:panel(u,profiles[0].profile.pieces.map((p,i)=>({...p,used:rolls[i]})))})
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

// Compare interchangeable gloves against exactly the same timeline. Keep all
// substats unchanged here, independently of the broader substat search.
function* gloveChecks(c,r,base,pairs,reportFailures=false){
 const {s,a}=base
 const rolls=r.rolls||s.roster.slice(6,8).map(u=>u.pieces.map(p=>p.used))
 const weapon=c.items[r.picks[0][0]],mains=weaponMains(weapon)
 const choices=[r.picks[4],...pairs]
 const seen=new Set(),panels=new Map()
 function variant(j,idx,main){
  const key=[j,idx,main].join(':')
  if(!panels.has(key)){
   const parts=s.roster[j].pieces.slice()
   parts[4]={...c.items[idx],used:rolls[j-6][4]}
   if(main)parts[0]={...parts[0],main}
   const allowed=pieceStats(parts[4]).sub
   const legal=parts[4].used.every(k=>Object.hasOwn(allowed,k))
   panels.set(key,legal?{profile:panel(baseSets[r.mode][j],parts)}:null)
  }
  return panels.get(key)
 }
 for(const pair of choices){
  const id=pair.map(i=>{const p=c.items[i];return [p.id,p.grade,p.score,...p.main].join('/')}).join('|')
  if(seen.has(id))continue
  seen.add(id)
  const f=variant(7,pair[1])
  if(!f)continue
  const picks=r.picks.slice();picks[4]=pair
  for(const weaponMain of mains){
   const n=variant(6,pair[0],weaponMain)
   if(!n)continue
   const q=evaluateRolls(s,c,a,n,f)
   if(!q||q.z.invalid){
    if(reportFailures)yield {picks,weaponMain,win:false,reason:q?.issue||'行动条件不满足',total:-Infinity,
     nStat:n.profile.stat,fStat:f.profile.stat}
    continue
   }
   const z=q.z,margin=Math.min(...q.gates.map(g=>g[1]))
   yield {...r,picks,rolls,weaponMain,win:!q.issue,reason:q.issue,total:z.total,over:z.over,margin,min:q.life.min,
    nStat:n.profile.stat,fStat:f.profile.stat}
  }
 }
}
function gloveRank(r,key){
 return r.win?winScore(key,r,r.margin):-Infinity
}
function gloveBetter(c,x,y,key){
 if(!y)return true
 const a=gloveRank(x,key),b=gloveRank(y,key)
 if(a!==b)return a>b
 if(!x.win)return x.total>y.total
 // Break a true tie by combined refinement, never trade a better score for it.
 const points=r=>r.picks[4].reduce((sum,i)=>sum+c.items[i].score,0)
 return points(x)>points(y)
}
function finishGear(c,results){
 const pairs=pairOptions(c,true)[4]
 // Bound synchronous work on very large inventories. The ordinary worker
 // search still has access to every physical combination.
 const limit=48,stats={checked:0,kills:0,limit,available:pairs.length,byRoute:{}}
 const seen=new Set()
 for(const route of enabledRoutes(c)){
  const leaders=['over','safe','near'].map(k=>results[branchKey(route,k)])
  for(const r of leaders[0]?leaders.slice(0,2):leaders.slice(2)){
   if(!r)continue
   const id=JSON.stringify([route,r.mode,r.node3,r.picks,r.rolls,r.plan])
   if(seen.has(id))continue
   seen.add(id)
   const base=replay(c,r)
   for(const choice of gloveChecks(c,r,base,pairs.slice(0,limit))){
    stats.checked++;stats.byRoute[route]=(stats.byRoute[route]||0)+1
    if(!choice.win)continue
    stats.kills++
    for(const key of ['over','safe'])for(const name of [key,branchKey(route,key)]){
     if(!gloveBetter(c,choice,results[name],key))continue
     const {nStat,fStat,...candidate}=choice
     results[name]={...candidate,score:gloveRank(choice,key)}
    }
   }
  }
 }
 return stats
}
