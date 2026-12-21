'use strict'
// Compact numeric decisions: eight skill choices, permutation, board, helper per allied turn.
function allowed(c,s,a){
 if(!routeValid(s.route,s,a)||(!s.o.noET&&c.lv[14]<0))return false
 for(let i=0;i<88;i+=11){
  const seq=s.m.orders[a[i+8]][0]
  if(i===77&&seq[7]!==7)return false
  for(let j=0;j<8;j++){
   let k=a[i+j]>>2
   if(c.lv[k]<0||k===8||(a[i+j]&3)>(c.fire[k]||0))return false
  }
 }
 return true
}
function gate(z){
 const gates=[['T6 充能',(z.openingGauge-1000)/1000]]
 if(z.pressure===12)gates.push(['T8 保半血',.5-z.d8/HP],['T10 过半',z.d10/HP-.5],['T13 海啸',z.d13/HP-.7])
 else if(z.pressure===14)gates.push(['T10 保半血',.5-z.d10/HP],['T12 过半',z.d12/HP-.5])
 else gates.push(['T12 保半血',.5-z.d12/HP])
 gates.push(['T15 击杀',z.total/HP-1])
 return gates
}
function verify(s,c,a){
 if(!allowed(c,s,a))return null
 let z=s.diag(a,true)
 if(!z)return null
 if(z.invalid)return {issue:'T'+z.failT+' 缺 '+(z.required-z.available)+' SP',z}
 let life=s.life(z),issue=''
 if(z.openingGauge<1000)issue='T6 充能差 '+(1000-z.openingGauge).toFixed(2)
 else if(z.d8>=HP*.5)issue='T8 提前过半'
 else if(z.pressure===12&&z.broken!==14)issue='T13 未到 30% 血线，水雷生效'
 else if(z.death||life.min<=0){
  const t=life.rows.findIndex(row=>row.some(v=>v.left<=0))
  issue=t<0?'T'+z.death+' 双核倒下':'T'+(2*t+2)+' '+s.role[life.rows[t].find(v=>v.left<=0).id]+'倒下'
 }else if(z.kill!==15||!z.trace.at(-1)?.costs?.some(u=>u.k===19))issue='T15 未击杀'
 return {z,life,issue,gates:gate(z)}
}
function replay(c,r){
 ensure(teamModes(c).includes(r.mode),'阵容与设置不符')
 const route=r.route??'double'
 ensure(enabledRoutes(c).includes(route),'方案与所选路线不符')
 let pairs=pairOptions(c)
 ensure(r.picks.length===5&&r.picks.every(([j,k],n)=>pairs[n].some(x=>x[0]===j&&x[1]===k)),'装备分配有冲突')
 // Previous result files always assumed P3 on. New files pin it per candidate.
 const node3=r.node3===undefined?true:r.node3
 ensure(typeof node3==='boolean'&&(c.dianaP3==='auto'||node3===(c.dianaP3==='on')),'黛安娜第三潜能与结果不一致')
 if(r.rolls!==undefined)ensure(Array.isArray(r.rolls)&&r.rolls.length===2&&r.rolls.every(v=>Array.isArray(v)&&v.length===5&&v.every(t=>Array.isArray(t)&&t.length===3&&t.every(k=>typeof k==='string'))),'副词条信息不完整')
 let s=create(c,r.mode,r.picks,node3,r.rolls,route,r.weaponMain),a=s.encode(r.plan),y=verify(s,c,a)
 if(y?.z.invalid)throw Error('按当前规则复算，'+y.issue+'。请导入配置重新求解。')
 ensure(y&&!y.z.invalid&&y.z.total===r.total&&r.win===!y.issue,'结果未通过二次复算')
 return {...y,s,a}
}
function solver(c,tid,count,receive){
 validate(c)
 let rnd=(((tid+1)*4297711+Date.now())>>>0)||19
 const rand=()=>{rnd^=rnd<<13;rnd^=rnd>>>17;rnd^=rnd<<5;return (rnd>>>0)/4294967296}
 const int=n=>Math.floor(rand()*n),pick=l=>l[int(l.length)]
 const choices=pairOptions(c,true),size=choices.reduce((a,v)=>a*v.length,1)
 const bank=affixBank(c)
 let affixChecks=0,spChecks=0,reverseChecks=0
 const modes=teamModes(c),routes=enabledRoutes(c)
 ensure([1,18,19].every(i=>c.lv[i]!==-1),'当前开局需要水上精灵、明月和诡计恋人')
 const variants=modes.flatMap(mode=>routes.flatMap(route=>(c.dianaP3==='auto'&&route!=='none'?[false,true]:[c.dianaP3==='on']).map(node3=>({mode,node3,route}))))
 const routeCounts=Object.fromEntries(routes.map(k=>[k,0]))
 const templates=new Map()
 const outcomes={over:null,safe:null,near:null}
 let tried=0,legal=0,kills=0,round=0,changes=0,examined=0,sp='',spT=0,batch=null
 const packs=new Set(),width=6+c.depth*3
 function consider(k,score,make){
  if(outcomes[k]&&outcomes[k].score>=score)return
  outcomes[k]={...make(),score};changes++
 }
 function keepWin(z,margin,make,route){
  kills++
  for(const prefix of ['',route+'_']){
   for(const k of ['over','safe'])consider(prefix+k,winScore(k,z,margin),make)
  }
 }
 // Each worker revisits the actual leading plans, including near misses
 // and leaders obtained by changing gear, independently of its seed pool.
 const visited=new WeakSet()
 function* spendLeaders(){
  const order=c.objective==='over'?['over','safe']:['safe','over']
  for(const key of [...order,'near'])for(const route of routes){
   if(key==='near'&&outcomes[branchKey(route,'over')])continue
   const r=outcomes[branchKey(route,key)]
   if(!r||visited.has(r))continue
   visited.add(r)
   const base=replay(c,r),s=base.s
   // A leader can appear very late in the equipment sweep. Try the same
   // plan with alternate gloves and primaries before changing its actions.
   for(const alt of gloveChecks(c,r,base,choices[4])){
    tried++;legal++;affixChecks++;routeCounts[route]++
    if(alt.win)keepWin(alt,alt.margin,()=>{
     const {nStat,fStat,...candidate}=alt
     return candidate
    },route)
    yield
   }
   function* checks(){
    const best=yield* reverseSpend(c,base,key==='near'?c.objective:key)
    yield* spSweep(c,best)
   }
   for(const {a,q,reverse} of checks()){
    tried++;spChecks++;routeCounts[route]++
    if(reverse)reverseChecks++
    if(q&&!q.z.invalid){
     legal++
     const make=()=>spResult(r,s,a,q)
     if(q.issue){
      const merit=nearScore(q)
      consider('near',merit,make)
      consider(branchKey(route,'near'),merit,make)
     }else keepWin(q.z,Math.min(...q.gates.map(g=>g[1])),make,route)
    }
    yield
   }
  }
 }
 // Spend part of the remaining time on the two winning rotations. This pass
 // keeps the actions and gear fixed and also checks mixed-grade splits that
 // were skipped during exploration. Yield between replays to honor the timer.
 function* tuneLeaders(){
  const checked=new Set()
  const order=c.objective==='over'?['over','safe']:['safe','over']
  for(const name of [...order,...routes.flatMap(route=>order.map(k=>branchKey(route,k)))]){
   const r=outcomes[name]
   if(!r)continue
   const id=JSON.stringify([r.route,r.mode,r.node3,r.picks,r.plan])
   if(checked.has(id))continue
   checked.add(id)
   const s=create(c,r.mode,r.picks,r.node3,r.rolls,r.route,r.weaponMain),a=s.encode(r.plan)
   const [ns,fs]=[6,7].map(j=>{
    const list=bank(r.mode,r.picks,j)
    return list.profiles.concat(list.sturdy)
   })
   for(const n of ns)for(const f of fs){
    const q=evaluateRolls(s,c,a,n,f)
    tried++;affixChecks++;routeCounts[r.route]++
    if(q&&!q.z.invalid){
     legal++
     if(!q.issue){
      const z=q.z,margin=Math.min(...q.gates.map(g=>g[1]))
      keepWin(z,margin,()=>({...r,total:z.total,over:z.over,min:q.life.min,margin,weaponMain:n.weaponMain,rolls:[n.rolls,f.rolls]}),r.route)
     }
    }
    yield
   }
  }
 }
 function start(){
  // Reserve regular exploration steps for the later slots in large inventories.
  // Keep the sequential sweep intact, so thread count never skips a pair.
  const warming=variants.length>1&&round*count+tid<variants.length
  const explore=!warming&&size>25&&round%3===2
  let index=warming?round*count+tid:examined*count+tid,id=Math.floor(index/variants.length)
  let {mode,node3,route}=variants[index%variants.length]
  if(!explore&&!warming)examined++
  const picks=choices.map(list=>{let q=id%list.length;id=Math.floor(id/list.length);return list[q]})
  if((explore||index>=size*variants.length)&&round>0&&size>1){
   let g=outcomes[branchKey(route,c.objective)]||outcomes[branchKey(route,'near')]
   if(g&&rand()<.78){mode=g.mode;let w=int(5);for(let j=0;j<5;j++)picks[j]=j===w||rand()<.17?pick(choices[j]):g.picks[j]}
   else for(let j=0;j<5;j++)picks[j]=pick(choices[j])
  }
  const key=route+':'+mode+':'+Number(node3)+':'+picks.flat().join(',')
  if(packs.size<100000)packs.add(key)
  const banks=[6,7].map(w=>bank(mode,picks,w))
  const first=banks.map(b=>!warming&&round>0&&rand()<.23?pick(b.profiles.slice(0,6)):b.profiles[0])
  const rolls=first.map(p=>p.rolls)
  const s=create(c,mode,picks,node3,rolls,route,first[0].weaponMain)
  let pending=null,grid=null,nearValue=-Infinity,lastRefine=-100
  function record(a,q,used,merit,weaponMain=first[0].weaponMain){
   const z=q.z,win=!q.issue,margin=Math.min(...q.gates.map(x=>x[1]))
   const make=()=>({total:z.total,over:z.over,mode,route,node3,picks,weaponMain,rolls:used,plan:s.decode(a),win,margin,min:q.life.min,reason:q.issue,thread:tid+1})
   if(win)keepWin(z,margin,make,route)
   else if(merit!==undefined){
    consider('near',merit,make)
    consider(branchKey(route,'near'),merit,make)
   }
   return margin
  }
  function refine(){
   if(!grid&&pending&&(step>=limit||step-lastRefine>=100)){
    const {a,q}=pending
    pending=null;lastRefine=step
    const lists=banks.map((b,i)=>{
     const needHP=q.life.rows.some(row=>row[i+6]?.left<=0)
     const p=b.profiles
     // Sample the full range for unusually large mixed-grade frontiers.
     const n=12+c.depth*2
     const candidates=p.length<=n?p:p.filter((v,j)=>j<6||j%(Math.ceil((p.length-6)/(n-6)))===0)
     return needHP?[...b.sturdy,...candidates]:candidates
    })
    grid={a,lists,index:0}
   }
   if(!grid)return false
   const {a,lists:[ns,fs],index}=grid
   const n=ns[Math.floor(index/fs.length)],f=fs[index%fs.length]
   if(++grid.index>=ns.length*fs.length)grid=null
   if(n===first[0]&&f===first[1])return true
   tried++;affixChecks++;routeCounts[route]++
   const q=evaluateRolls(s,c,a,n,f)
   if(q&&!q.z.invalid){legal++;record(a,q,[n.rolls,f.rolls],undefined,n.weaponMain)}
   return true
  }
  const templateId=mode+':'+route
  if(!templates.has(templateId))templates.set(templateId,routePlans(mode,route))
  const seeds=templates.get(templateId).map(raw=>{
   let a=s.encode(raw)
   for(let i=0;i<88;i+=11)for(let j=0;j<8;j++)a[i+j]=c.lv[a[i+j]>>2]===-1?0:clampSkill(a[i+j],c)
   if(route==='none')for(let i=5;i<88;i+=11)a[i]=0
   return a
  })
  if(!warming){
   for(const key of ['over','safe','near']){
    const leader=outcomes[branchKey(route,key)]
    if(leader?.mode===mode)seeds.unshift(s.encode(leader.plan))
   }
  }
  // T12 can strip Diana's discount. Also evaluate a one-SP saving before the dispel.
  for(const base of seeds.slice()){
   if(base[61]===66){
    const reserve=base.slice()
    reserve[61]=65 // T11 Nekyndalia, second costume, burst 2 -> 1
    seeds.push(reserve)
   }
  }
  const boards=seeds[0].map((_,i)=>i%11===9?[...new Set(seeds.map(x=>x[i]))]:null)
  const seen=new Set(),pool=[],others=[]
  let step=0,limit=seeds.length+Math.max(120,Math.floor((size===1?540:125)*c.depth**1.3))
  const allMoves=Array.from({length:8},(_,turn)=>s.m.types.map((_,j)=>skillOptions(c,s,j,turn*2+1)))
  const setMove=(a,i,j,val)=>{if(c.lv[val>>2]!==-1)a[i+j]=clampSkill(val,c)}
  function perturb(a){
    let turn=int(8),i=turn*11,j=int(8),u=rand()
    if(u<.24){
      let idx=i+j
      if(j===2&&turn===5&&route==='double')return
      let v=a[idx],k=v>>2
      let arr=allMoves[turn][j]
      if(rand()<.67&&v&&k!==14){let same=arr.filter(q=>q>>2===k);if(same.length>1)arr=same}
      if((!turn&&j===0)||(turn===1&&(j===7||j===1)))return
      setMove(a,i,j,pick(arr))
    }else if(u<.43){
      let ord=s.m.orders[a[i+8]][0].slice(),x=int(8),y=int(8)
      if(turn===1&&(x===7||x===0||y===0||y===7)||turn===7&&(x===7||y===7))return
      ord.splice(y,0,ord.splice(x,1)[0])
      a[i+8]=s.ord(ord)
    }else if(u<.64||(route!=='double'&&u<.75)){
      if(rand()<.23){a[i+9]=pick(boards[i+9]);return}
      let b=s.m.boards[a[i+9]],p=b.p.slice(),x=int(25)
      if(b.second?.pos===x)return
      let other=p.indexOf(x)
      if(other>=0)p[other]=p[j]
      p[j]=x
      if(turn===1&&p[4]!==b.p[4])return
      if(turn===0&&!p.every((pt,k)=>route==='none'&&k===5||s.m.near(pt,p[0])))return
      a[i+9]=s.board(p,b.second)
    }else if(u<.75){
      const b=turn%2?77:66,board=s.m.boards[a[b+9]],p=board.p,pos=rand()<.5?board.second.pos:int(25)
      if(!p.includes(pos))a[b+9]=s.board(p,{pos,skill:rand()<.8?1:0})
    }else if(u<.88){
      let x=pick([2,3,4,5]),y=pick([3,4,5,6]),piece=pick([0,1,3,4,6,7])
      ;[a[11*x+piece],a[11*y+piece]]=[a[11*y+piece],a[11*x+piece]]
    }else if(u<.94){a[a[54]===2?65:54]=pick([1,4])}
    else {let source=rand()<.5&&pool.length?pick(pool).a:pick(seeds);for(let j=0;j<11;j++)a[i+j]=source[i+j]}
  }
  function rank(list,a,value){
   if(list.length>=width&&value<list.at(-1).value)return
   list.push({a,value});list.sort((x,y)=>y.value-x.value);if(list.length>width)list.length=width
  }
  function repair(a){
   for(let iter=0;iter<=c.depth;iter++){
    let z=s.diag(a,true)
    if(!z||!z.invalid)return z
    if(z.failT>=spT){spT=z.failT;sp='T'+z.failT+' 缺 '+(z.required-z.available)+' SP'}
    let i=((z.failT-1)/2)*11
    const options=[]
    for(let j=0;j<8;j++){
     if(!i&&!j||i===11&&(j===7||j===1)||i===55&&j===2&&route==='double'||i===77&&j===7&&!((a[i+j])&3))continue
     if(a[i+j]&3)options.push([i+j,a[i+j]-1])
     else if(a[i+j]&&j!==7)options.push([i+j,0])
    }
    if(!options.length)return null
    let [idx,v]=pick(options);a[idx]=v
   }
   return null
  }
  function test(){
   let a=step<seeds.length?seeds[step].slice():((pool.length&&rand()<.84)?pick(rand()<.5||!others.length?pool:others).a:pick(seeds)).slice()
   if(step++>=seeds.length){let n=1+Math.floor(rand()**2*c.depth);for(let k=0;k<n;k++)perturb(a)}
   if(!allowed(c,s,a))return
   let hash=a.join('.')
   if(seen.has(hash))return
   seen.add(hash);tried++;routeCounts[route]++
   let z=s.e(a)
   if(!z){
    if(step>seeds.length&&rand()>.22)return
    z=repair(a);if(!z||z.invalid||!allowed(c,s,a))return
   }
   legal++
   let merit=z.total/1e8-Math.max(0,1000-z.openingGauge)*.22-(z.death?180:0)
   if(pool.length>=width&&merit<pool.at(-1).value-100&&(!z.kill||z.death))return
   let q=verify(s,c,a)
   if(!q||q.z.invalid)return
   z=q.z
   if(q.life.min<=0)merit-=Math.min(150,55-q.life.min/100)
   let win=!q.issue
   if(!win)merit-=60
   const before=changes
   const margin=record(a,q,rolls,merit)
   if(win&&changes>before||!win&&!outcomes[branchKey(route,'over')]&&merit>nearValue){
    pending={a,q}
    nearValue=Math.max(nearValue,merit)
   }
   rank(pool,a,merit)
   rank(others,a,win?1000+margin*500+z.over/HP:merit+rand()*80)
  }
  round++
  return ()=>{if(warming){test();return step>=seeds.length}if(refine())return false;test();return step>=limit&&!pending}
 }
 let sent=-1,finalPass=null,tuned=-1,spPass=null,spVersion=-1,tick=0
 const tuneAt=performance.now()+c.seconds*1000-Math.min(c.seconds*260,750)
 return (time,force=false)=>{
  const end=performance.now()+time
  do{
   if((++tick%3)!==0&&(spPass||spVersion!==changes)&&round*count+tid>=variants.length){
    if(!spPass){spVersion=changes;spPass=spendLeaders()}
    if(!spPass.next().done)continue
    spPass=null
   }
   if(outcomes.over&&tuned!==changes&&performance.now()>=tuneAt){
    if(!finalPass)finalPass=tuneLeaders()
    if(!finalPass.next().done)continue
    finalPass=null;tuned=changes
   }
   if(!batch)batch=start()
   if(batch())batch=null
  }while(performance.now()<end&&!force)
  const packet={tid,tried,legal,kills,round,sets:packs.size,affixChecks,spChecks,reverseChecks,sp,routeCounts:{...routeCounts}}
  if(sent!==changes){packet.outcomes={...outcomes};sent=changes}
  receive(packet)
 }
}
