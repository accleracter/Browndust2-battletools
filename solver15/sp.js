'use strict'
// Paid SP is locked before the actions. A basic attack's refund is only
// available to later turns. Never use that refund to afford a same-turn cast.
function skillOptions(c,s,j,t){
 if(j===5&&s.o.noET)return [0]
 if(j===2&&t===11&&s.route==='double')return [88]
 const keys=j===7&&t===15?[19]:t===1&&j===0?[1]:s.m.types[j]
 const values=[]
 for(const k of keys){
  if(k===8||k===22||k===19&&t!==15||c.lv[k]===-1)continue
  for(let b=0;b<=(c.fire[k]||0);b++)values.push(k*4+b)
 }
 return values
}
function spBudget(z){
 let spare=0
 const budgets=[]
 for(let i=z.trace.length-1;i>=0;i--){
  const w=z.trace[i],slack=w.start-w.spend
  // Work backward from SP available BEFORE T15 acts. A point previously
  // lost to the cap can be spent upstream without reducing the next start.
  const carry=i===z.trace.length-1?Infinity:spare+w.overflow
  spare=Math.min(slack,carry)
  budgets[i]={slack,carry,spare}
 }
 return budgets
}
function spChoices(c,s,a,z,only=-1){
 const list=[]
 for(const [turn,w] of z.trace.entries()){
  if(only!==-1&&turn!==only)continue
  const base=turn*11,prior=z.trace[turn-1],slack=w.start-w.spend,t=w.t
  for(const cast of w.costs){
   const j=cast.a,slot=base+j,old=a[slot]
   for(const value of skillOptions(c,s,j,t)){
    if(value===old)continue
    const k=value>>2,b=value&3,free=k===18&&prior?.moon>t
    const cd=!free&&w.oldReady[k]>t?w.oldReady[k]:0
    const cost=s.m.price(k,b,free,prior?.deductUntil[j]>t)
    const delta=cost-cast.sp
    list.push({t,j,slot,old,value,k,b,cd,slack,cost,delta,net:delta+cast.back-s.m.refund[k]})
   }
  }
  const second=w.support.second
  if(second){
   const value=1-second.skill,delta=value-second.skill
   list.push({t,j:8,slot:base+9,value,old:second.skill,k:value?14:0,b:0,cd:0,slack,cost:value,delta,net:2*delta})
  }
 }
 // Examine spare-SP opportunities before substitutions of an already active skill.
 const priority=x=>!x.old?(x.k===13?0:1):x.value>x.old&&x.k===(x.old>>2)?2:3
 return list.sort((x,y)=>y.t-x.t||priority(x)-priority(y)||x.cost-y.cost)
}
function putChoice(s,a,x){
 if(x.j!==8){a[x.slot]=x.value;return}
 const board=s.m.boards[a[x.slot]]
 a[x.slot]=s.board(board.p,{...board.second,skill:x.value})
}
function winScore(key,z,margin){
 return key==='over'?z.over:margin*1e6+z.over/HP
}
function nearScore(q){
 const {z,life}=q
 return z.total/1e8-Math.max(0,1000-z.openingGauge)*.22-(z.death?180:0)
  -(life.min<=0?Math.min(150,55-life.min/100):0)-60
}
function spResult(r,s,a,q){
 const z=q.z
 return {...r,plan:s.decode(a),total:z.total,over:z.over,min:q.life.min,win:!q.issue,margin:Math.min(...q.gates.map(g=>g[1])),reason:q.issue}
}
function betterSP(x,y,key){
 if(!x||x.z.invalid)return false
 if(!!x.issue!==!!y.issue)return !x.issue
 if(x.issue)return nearScore(x)>nearScore(y)
 const score=q=>winScore(key,q.z,Math.min(...q.gates.map(g=>g[1])))
 return score(x)>score(y)
}
// Keep the previous legal suffix as a fallback. Rebuild the budget whenever
// an action changes: charge, pressure, discounts and refunds may all change.
function* reverseSpend(c,base,key,passes=2){
 const {s}=base
 let a=base.a,q=base
 for(let pass=0;pass<passes;pass++){
  let improved=false
  for(let i=q.z.trace.length-1;i>=0;i--){
   let repeat=true
   while(repeat&&q.z.trace[i]){
    repeat=false
    const budget=spBudget(q.z)[i]
    let next=q,plan=a
    const moves=spChoices(c,s,a,q.z,i)
    moves.sort((u,v)=>Number(u.net>budget.carry)-Number(v.net>budget.carry))
    for(const x of moves){
     if(x.cd||!x.value||x.delta>budget.slack)continue
     if(x.old&&((x.old>>2)!==x.k||x.value<=x.old))continue
     const b=a.slice();putChoice(s,b,x)
     const candidate=verify(s,c,b)
     if(betterSP(candidate,next,key)){next=candidate;plan=b}
     yield {a:b,q:candidate,move:x,reverse:true}
    }
    if(next!==q){a=plan;q=next;repeat=true;improved=true}
   }
  }
  if(!improved)break
 }
 return {...q,s,a}
}
// Yield one complete replay at a time so the worker can poll its deadline.
// A failed later SP check is also a useful target for an earlier saving.
function* spSweep(c,base,exchange=true){
 const {s,a,z}=base,choices=spChoices(c,s,a,z).filter(x=>!x.cd)
 const blocked=[],donors=[],chain=[]
 for(const x of choices){
  if(x.net<0||x.delta<0)donors.push(x)
  if(x.delta>x.slack){blocked.push([x,x.t,x.delta-x.slack]);continue}
  const b=a.slice();putChoice(s,b,x)
  const q=verify(s,c,b)
  if(q?.z.invalid)blocked.push([x,q.z.failT,q.z.required-q.z.available])
  if(!x.old&&[11,12,13,15,16,24].includes(x.k)&&q&&!q.z.invalid)chain.push(x)
  yield {a:b,q,move:x}
 }
 if(!exchange)return
 // Try moving new multi-hit attacks ahead of the first damage dealer.
 for(const x of chain){
  const orderSlot=x.slot-x.j+8,seq=s.m.orders[a[orderSlot]][0]
  const carry=seq.findIndex(j=>j===6||j===7)
  if(carry<0||seq.indexOf(x.j)<=carry)continue
  const order=seq.filter(j=>j!==x.j);order.splice(carry,0,x.j)
  const b=a.slice();putChoice(s,b,x);b[orderSlot]=s.ord(order)
  yield {a:b,q:verify(s,c,b),move:x,reorder:true}
 }
 // Reallocate SP across two actions, including a later burst which can
 // otherwise be starved when the basic attack's +1 SP is lost.
 const exchanges=[]
 for(const [x,fail,need] of blocked){
  const options=[]
  for(const d of donors){
   if(d.slot===x.slot||d.t>fail||d.t>x.t&&x.delta>x.slack)continue
   const saving=d.t===fail?-d.delta:-d.net
   if(saving<need)continue
   const same=(d.old>>2)===d.k
   const utility=(same?0:8)+(d.t===fail?0:1)+(saving-need)
   options.push({d,utility})
  }
  options.sort((u,v)=>u.utility-v.utility)
  for(let i=0;i<Math.min(options.length,2+c.depth);i++)exchanges.push({x,d:options[i].d,i})
 }
 exchanges.sort((p,q)=>p.i-q.i)
 for(const {x,d} of exchanges.slice(0,40+40*c.depth)){
  const b=a.slice();putChoice(s,b,d);putChoice(s,b,x)
  yield {a:b,q:verify(s,c,b),move:x,donor:d}
 }
}
// Workers can be stopped between any two proposals. Run the inexpensive
// reverse pass on their merged leaders too, even on a manual stop. Imported
// results stay unchanged until a new solve is requested.
function finishSP(c,results){
 const stats={checked:0,improved:0,kills:0,byRoute:{}}
 const keys=c.objective==='safe'?['safe','over']:['over','safe']
 function update(id,score,r,s,a,q){
  if(results[id]&&score<=results[id].score)return
  results[id]={...spResult(r,s,a,q),score}
  if(!id.includes('_'))stats.improved++
 }
 for(const route of enabledRoutes(c)){
  const visited=new WeakSet()
  const name=k=>branchKey(route,k)
  const todo=results[name('over')]?keys:['near',...keys]
  // A safer axis can also overtake the damage leader (and vice versa).
  // Give an updated leader a fresh pass under its own objective.
  for(let i=0;i<todo.length&&i<7;i++){
   const key=todo[i]
   const r=results[name(key)]
   if(!r||visited.has(r))continue
   visited.add(r)
   const base=replay(c,r),s=base.s
   for(const {a,q} of reverseSpend(c,base,key==='near'?c.objective:key,3)){
    stats.checked++
    stats.byRoute[route]=(stats.byRoute[route]||0)+1
    if(!q||q.z.invalid)continue
    if(q.issue&&results[name('over')])continue
    if(!q.issue)stats.kills++
    for(const kind of q.issue?['near']:keys){
     const score=q.issue?nearScore(q):winScore(kind,q.z,Math.min(...q.gates.map(g=>g[1])))
     update(kind,score,r,s,a,q)
     update(name(kind),score,r,s,a,q)
    }
   }
   for(const kind of keys){
    const lead=results[name(kind)]
    if(lead&&!visited.has(lead)&&!todo.includes(kind,i+1))todo.push(kind)
   }
  }
 }
 return stats
}
// Explain one isolated replacement against the displayed plan, keeping the
// rest of the player's actions and gear fixed. Never edit saved data here.
function explainSP(c,base,x,key){
 if(x.cd)return '冷却至 T'+x.cd
 if(x.delta>x.slack)return '本轮缺 '+(x.delta-x.slack)+' SP'
 const b=base.a.slice()
 putChoice(base.s,b,x)
 const q=verify(base.s,c,b)
 if(!q)return '后续冷却或行动冲突'
 if(q.issue)return q.issue
 const delta=q.z.total-base.z.total
 const amount=Math.abs(delta)>=1e6?(Math.abs(delta)/1e8).toFixed(3)+' 亿':Math.abs(delta).toLocaleString()
 const note=delta===0?'伤害不变':(delta>0?'伤害增加 ':'伤害减少 ')+amount
 if(betterSP(q,base,key))return '有提升，重新求解可比较（'+note+'）'
 if(key==='safe'&&delta>0)return '关键余量降低（'+note+'）'
 return note
}
