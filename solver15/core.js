'use strict'
const {base,baseSets,plans,items,db}=DATABASE
const {levels,et,skills,cases,enemies}=base,seed=cases[0],HP=seed.options.hp,gear=buildGear(db)
const itemsById=Object.fromEntries(db.gear.map(g=>[g.id,g]))
const slots=['Weapon','Armor','Helmet','Jewelry','Gloves'],slotNames=['武器','铠甲','头部','项链','手套']
const outputSlots=[0,3,4]
const visibleItem=p=>outputSlots.includes(slots.indexOf(itemsById[p.id].slot))
const sharedItem=p=>visibleItem(p)&&!itemsById[p.id].owner
function shareGear(c){
 // Preserve physical item indices so previous solutions still replay exactly.
 for(const p of c.items)if(sharedItem(p))p.who=0
 return c
}
function automaticArmor(c){
 // Archive files are replayed as saved. Only new runs replace the hidden regular armor.
 const regular=p=>!visibleItem(p)&&!itemsById[p.id].owner
 const armor=items.filter(regular).map(p=>({...structuredClone(p),score:18}))
 c.items=[...c.items.filter(p=>!regular(p)),...armor]
 for(let p of c.items)if(p.id==='gear-209'){p.main=['DEF','DEF'];p.score=18}
 return shareGear(c)
}
const attrs={ATK:'攻击', 'ATK%':'攻击%',MATK:'魔力','MATK%':'魔力%',DEF:'物防',MRES:'魔抗',HP:'生命','HP%':'生命%',CR:'暴率',CDMG:'暴伤'}
const fighters=['芮彼泰雅','海伦娜','黛安娜','葛拉纳德','克蕾西亚','ET 一号','内肯','达菲','ET 二号']
const teams=['葛拉纳德＋克蕾西亚','黎维塔＋克蕾西亚','黎维塔＋帕莱特','葛拉纳德＋帕莱特']
const hasLib=m=>m===1||m===2,hasPal=m=>m===2||m===3
// Menu value 3 already meant "rotate" in saved files.
const teamModes=c=>c.team===3?[0,1,2,3]:[c.team===4?3:c.team]
baseSets[3]=baseSets[0].map((u,i)=>i===4?baseSets[2][4]:u)
const costumes=[[1,2,3],[4,5,6],[7,14],[20,21],[12,13],[],[15,16],[17,18,19],[9,10,11],[23,24]]
const allKeys=costumes.flat()
const chars=[...fighters.slice(0,8),'黎维塔','帕莱特']
const names=['普攻','水上精灵','纯白祝福','贪梦之星','顶尖偶像','B级偶像','客栈晴晖','未知探究者','反乌托邦','暗黑圣女','温泉管理员','奇迹玫瑰','天守传人','纠察队','ET001','神枪手','白绫轻缠','暑假','明月','机智恋人','葛洛堤女王','净化巫女','魔法匠心','惊悚之梦','奇迹紫罗兰']
const title=i=>({14:'魔法革新者 · ET',15:'致命之眼',16:'残破木乃伊',19:'诡计恋人',22:'魔法革新者'}[i]||names[i])
function ensure(ok,msg='输入格式无效'){if(!ok)throw Error(msg)}
const burstInfo={
 3:['暴伤 +50%','暴伤 +50%','暴伤 +50%'],
 5:['魔力 +25%','魔力 +25%','魔力 +25%'],
 6:['增强 +40%','增强 +40%','给下一名队员护盾'],
 7:['属性伤害 +25%','属性伤害 +25%','属性伤害 +25%'],
 10:['增强 +15%','增强 +15%','增强 +15%'],
 12:['维持连锁延长 2 回合','维持连锁上限 +5','自身 +1 连锁'],
 15:['连锁增伤 3%','攻击次数 +2','每段倍率 +30%'],
 16:['攻击次数 +2（2 SP）','每段倍率 +10%','冷却减少 2 回合'],
 19:['每层倍率 +50%','每层倍率 +50%','冷却减少 4 回合'],
 24:['魔抗降低、攻击 +1（2 SP）','七减益时倍率 +25%','七减益时倍率 +25%']
}
const fireMax=k=>burstInfo[k]?.length||0
function clampSkill(v,c){let k=v>>2;return k*4+Math.min(v&3,c.fire[k]||0)}
function defaults(){
 return shareGear({version:1,dianaP3:'off',fire:Object.fromEntries(allKeys.map(i=>[i,fireMax(i)])),lv:Object.fromEntries(allKeys.map(i=>[i,5])),items:structuredClone(items),ex:{6:false,7:false},team:0,depth:4,threads:2,seconds:30,objective:'safe'})
}
function pieceStats(p){
 const it=itemsById[p.id],arr=it?.variants.find(v=>v.grade===p.grade)?.stats
 ensure(arr&&Number.isInteger(p.score)&&p.score>=0&&p.score<=24,'请核对装备类型与精炼分（0–24）')
 const main=arr.filter(v=>v[0]==='primary').map(q=>q[2]),sub=arr.find(v=>v[0]==='secondary')[2],ex=arr.find(v=>v[0]==='exclusive')?.[2]||{}
 return {it,main,sub,ex}
}
// Keep the two editable primaries separate from the fixed exclusive bonus.
// Missing locks in old inventories mean automatic selection on the next run.
function weaponMains(p){
 if(p.id!=='gear-35')return [undefined]
 const lock=p.mainLock??['auto','auto']
 ensure(Array.isArray(lock)&&lock.length===2,'请检查内肯专武的两条主属性')
 const [first,second]=pieceStats(p).main.map((options,i)=>{
  ensure(lock[i]==='auto'||typeof lock[i]==='string'&&Object.hasOwn(options,lock[i]),'内肯专武主属性不合法')
  return lock[i]==='auto'?Object.keys(options):[lock[i]]
 })
 return first.flatMap(l=>second.map(r=>[l,r]))
}
function resolveWeapon(p,main){
 const options=weaponMains(p)
 if(p.id!=='gear-35'){
  ensure(main===undefined,'只有内肯专武可以切换主属性')
  return p
 }
 const chosen=main===undefined?p.main:main
 ensure(Array.isArray(chosen)&&chosen.length===2&&options.some(v=>v[0]===chosen[0]&&v[1]===chosen[1]),'方案中的内肯专武主属性与设置不符')
 return {...p,main:chosen}
}
function effects(p){
 let {main,sub,ex}=pieceStats(p)
 ensure(Array.isArray(p.main)&&p.main.length===2&&Array.isArray(p.used)&&p.used.length===3,'装备词条数量不匹配')
 let a={}
 const add=(k,x)=>a[k]=Math.round(((a[k]||0)+x)*100000)/100000
 p.main.forEach((k,j)=>{ensure(Object.hasOwn(main[j],k),'主属性不匹配');add(k,gear.value(k,main[j][k],p.score))})
 for(let k of p.used){ensure(Object.hasOwn(sub,k),'副词条不匹配');add(k,sub[k][1])}
 for(let k in ex)add(k,ex[k][1])
 return a
}
function validate(c){
 ensure(c.version===1&&Array.isArray(c.items)&&c.items.length<=400,'请选择本工具导出的配置文件')
 if(c.dianaP3===undefined)c.dianaP3='off'
 ensure(['auto','on','off'].includes(c.dianaP3),'黛安娜第三潜能设置无效')
 delete c.route
 ensure([0,1,2,3,4].includes(c.team)&&['safe','over'].includes(c.objective))
 for(let i of allKeys)ensure(Number.isInteger(c.fire?.[i])&&c.fire[i]>=0&&c.fire[i]<=fireMax(i),"爆发上限不正确")
 for(let i of allKeys)ensure(Number.isInteger(c.lv[i])&&c.lv[i]>=-1&&c.lv[i]<=5)
 for(let [k,max]of [['depth',10],['threads',64],['seconds',86400]])ensure(Number.isInteger(c[k])&&c[k]>=1&&c[k]<=max,k+' 范围为 1–'+max)
 for(let i of [6,7])ensure(typeof c.ex[i]==='boolean')
 const uniq=new Set()
 for(let p of c.items){
  let it=itemsById[p.id];ensure(it&&[0,6,7].includes(p.who)&&typeof p.id==='string')
  if(it.owner){ensure(it.owner===baseSets[0][p.who]?.id&&!uniq.has(p.id));uniq.add(p.id)}
  if(p.id==='gear-35')weaponMains(p)
  effects(p)
 }
 for(let i of [6,7])if(c.ex[i])ensure(uniq.has(i===6?'gear-35':'gear-209'))
 return shareGear(c)
}
function panel(u,pieces){
 const h=gear.heroes[u.id],x=gear.unarmed(h,gear.defaults,u.bond)
 for(let p of pieces)for(let [k,v] of Object.entries(effects(p)))x[k]=Math.round(((x[k]||0)+v)*1e5)/1e5
 return {id:u.id,bond:u.bond,wind:u.wind,pieces,...gear.final(x,h.kind==='Magic'?'MATK':'ATK',{...gear.defaults,adv:u.wind})}
}
function pairOptions(c,distinct=false){
 const choices=slots.map((sl,k)=>{
  let lists=[6,7].map(i=>c.items.flatMap((v,j)=>{
    let g=itemsById[v.id]
    if(g.slot!==sl)return []
    if(g.owner?(!c.ex[i]||g.owner!==baseSets[0][i].id):(!sharedItem(v)&&v.who&&v.who!==i))return []
    return [j]
  }))
  let pair=lists[0].flatMap(a=>lists[1].filter(b=>b!==a).map(b=>[a,b]))
  ensure(pair.length,k===0?'请添加两件共用武器，或添加一件共用武器并勾选内肯专武。':'请添加至少两件共用'+slotNames[k]+'，同一件装备只能分给一人。')
  // Try stronger pieces first, retaining all legal pairs for further search.
  let score=j=>c.items[j].score+(itemsById[c.items[j].id].owner?7:0)+Number(c.items[j].grade.at(-1))*6
  pair.sort(([a,b],[x,y])=>score(x)+score(y)-score(a)-score(b)||b-y)
  if(distinct){
   // Only collapse equivalent loadouts AFTER enforcing two distinct items.
   // Replay accepts any saved physical pair. New searches recompute substats.
   const keys=c.items.map(p=>[p.id,p.grade,p.score,...p.main].join('/')),seen=new Set()
   pair=pair.filter(([a,b])=>{
    const key=keys[a]+'|'+keys[b]
    if(seen.has(key))return false
    seen.add(key);return true
   })
  }
  return pair
 })
 return choices
}
function lineup(c,mode,picks,rolls,weaponMain){
 return baseSets[mode].map((u,j)=>panel(u,j===6||j===7?picks.map((q,n)=>{
  let v=c.items[q[j-6]]
  if(j===6&&n===0)v=resolveWeapon(v,weaponMain)
  return rolls?{...v,used:rolls[j-6][n]}:v
 }):u.pieces))
}
function create(c,mode,picks,node3=c.dianaP3==='on',rolls,route='double',weaponMain){
 let lv=c.lv,roster=lineup(c,mode,picks,rolls,weaponMain)
 const L=levels.map((t,i)=>t?.[Math.max(0,lv[i]??5)]),v=(i,j=1)=>+L[i]['VALUE'+j],f=(i,a=0,j=1)=>(v(i,j)+a)/100
 const V={water:f(1,10,2),waterT:v(1,3),white:f(2),dream:f(3,25),dreamDef:1-f(3,0,3),topDef:1-f(4,20),bidol:f(5,40),crit:f(5,0,3),inn:f(6,50,2),innT:v(6),aura:f(7,20),acrit:f(7,0,2),tower:f(12,20),cap:v(12,3)+3,disc:f(13,40),et:et[Math.max(0,lv[14])]/100,q1:f(20,10),q2:f(20,5,2),shrine:f(21,5),libCr:f(9,0,2),libAtk:f(9,30),hot:f(10,10,2),roseCr:f(11,30,2),rose:f(11,2),mark:f(15,5),mummy:f(16,10),summer:f(17,15),sumDot:f(17,30,2),sumT:v(17,3),moon:f(18,100),moonDot:f(18,40,2),boom:f(19,40,2),pal:f(23,100),violet:f(24,10),deepViolet:f(24,30,2),esp:L[23].SP,vsp:L[24].SP}
 const sk=structuredClone(skills)
 for(let i of allKeys){
  if(i===14||i>=23)continue
  let x=sk.find(q=>q[0]===names[i])[2]
  x.SP+=L[i].SP-levels[i][5].SP
  if(i===3||i===4)x.回复SP=v(i,2)
 }
 sk.push(['低配','',V])
 const slot=hasLib(mode)?0:3,m=createModel(sk,slot,false,hasPal(mode)?4:-1)
 const o={...seed.options,noET:route==='none',node3:node3&&route!=='none',slot,rose:hasLib(mode)?roster[3]:null,pal:hasPal(mode)?roster[4]:null,moreMark:true,moreChain:true,extraDebuffs:false,fire:c.fire,palCondition:true}
 for(const [i,s] of [[6,'n'],[7,'f']])for(const [key,w] of Object.entries({hp:'h',stat:'a',def:'def',cr:'c',cd:'d',prop:'wind'}))o[s+w]=roster[i][key]
 o.glacia=roster[4].stat;o.heal=Math.floor(roster[1].stat*v(5,2)/100);o.helenaMatk=roster[1].stat;o.aux=roster
 const cache=new Map()
 const board=(p,second)=>{
  let j=m.layout(p);if(!second)return j
  const {skill,pos}=second
  ensure(!p.includes(pos)&&pos>=0&&pos<25&&Number.isInteger(pos)&&[0,1].includes(skill))
  let key='s'+j+'.'+pos+'.'+skill
  if(cache.has(key))return cache.get(key)
  const mask=p.reduce((n,q,i)=>m.diagonal(q,pos)?n|1<<i:n,0)
  cache.set(key,m.boards.push({...m.boards[j],second:{pos,skill,mask}})-1);return cache.get(key)
 }
 const ord=p=>{let key=p.join('');if(!cache.has(key)){ensure([...p].sort().join('')==='01234567');cache.set(key,m.orders.push([p,p])-1)}return cache.get(key)}
 const encode=p=>p.map((v,i)=>i%11===8?ord(v):i%11===9?board(v.p,v.second):v)
 const decode=p=>p.map((v,i)=>i%11===8?m.orders[v][0]:i%11===9?{p:m.boards[v].p,second:m.boards[v].second}:v)
 const e=m.createEvaluator(o),diag=m.createEvaluator({...o,checkGauge:false,diagnostic:true})
 function life(z,team=roster){
 const roster=team
 let top=0,idol=0,dream=0,min=Infinity,rows=[],hp=roster.map(u=>u.hp),clean=0,hot=0,inn=roster.map(()=>0),end=inn.slice()
 for(let w of z.trace.slice(0,7)){
 let {t,executed}=w,p=w.support.pos,has=k=>w.costs.some(x=>x.k===k)
 if(has(4))top=t+4
 if(has(5)){idol=t+4;clean=0}
 if(has(3))dream=t+6
 if(has(10))hot=t+4
 for(let act of w.costs)if(act.k===6&&act.b===3){inn[act.next]=Math.floor(act.innWard);end[act.next]=t+8}
 let row=[]
 for(let j=0;j<(route==='double'&&t>=11?9:8);j++){
 if(o.noET&&j===5){row.push({id:j,absent:true});continue}
 let u=roster[j],pos=j===8?w.support.second?.pos:p[j],inR=j!==8&&m.near(p[0],pos)
 let h=enemies[executed==='C1'?0:t===3?6:1]
  // Share board orientation and targeting with the damage simulation and rendered grid.
  let hit=w.g!==3&&executed!=='C4'&&w.kill!==t&&(pos===undefined||m.hazard(t,pos,executed))
 let shield=has(2)&&inR?Math.floor(u.hp/2):0
 let gain=j<8&&!(clean&(1<<j))?((idol>t+1?o.heal:0)+(hot>t+1?Math.floor(.25*u.hp):0)):0
 let before=Math.min(hp[j]+gain,u.hp)
 const personal=(j===2&&w.dianaGuard)?0.8:1
 let raw=hit?h.damage.reduce((tot,pct,k)=>tot+Math.ceil(7940*pct/100*(1-u.def/100)*(u.wind?.5:u.id==='liberta'?2.5:1)*Math.min(top>t+1&&k===0?V.topDef:1,dream>t+1&&inR?V.dreamDef:1,personal)-1e-6),0):0
 let loss=Math.max(0,raw-shield),spent=end[j]>t+1?Math.min(loss,inn[j]):0;inn[j]-=spent;let left=before-loss+spent
 min=Math.min(min,left);hp[j]=left
 row.push({id:j,hit,before,raw,shield,left})
 }
 if(w.dispel){clean=w.dispel.mask;for(let j=0;j<8;j++)if(clean&(1<<j))inn[j]=0}
 rows.push(row)
 }
 return {min,rows}
 }
 const role=fighters.slice();if(hasLib(mode))role[3]='黎维塔';if(hasPal(mode))role[4]='帕莱特'
 const actors=role.map((_,j)=>j).filter(j=>j!==5||!o.noET).filter(j=>j!==8||route==='double')
 return {m,role,o,e,diag,encode,decode,ord,board,life,roster,mode,picks,route,actors}
}
