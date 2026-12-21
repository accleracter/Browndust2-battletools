'use strict'
const $=q=>document.getElementById(q),fmt=n=>(n/1e8).toFixed(2),pct=n=>Math.max(0,100-100*n/HP).toFixed(2)+'%'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const opt=(arr,curr,f=x=>x)=>arr.map(v=>'<option value="'+esc(v)+'" '+(String(v)===String(curr)?'selected':'')+'>'+esc(f(v))+'</option>').join('')
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const en=()=>Math.max(1,Math.min(64,navigator.hardwareConcurrency||4))
const native=window.chrome?.webview
const fresh=()=>({...defaults(),team:3,threads:Math.max(1,Math.min(4,en()-1))})
let scope='all',spFinal=null,gearFinal=null
const key='tide-solver-15.v1'
let c=fresh(),running=false,result={},choice='safe',workers=[],logs=[],timer,startTime,runID=0,dirty=false,warm=false,runConfig,selectedTab=0
function msg(str=''){$('msg').textContent=str}
function save(){try{localStorage.setItem(key,JSON.stringify(c));$('saved').textContent='配置已自动保存'}catch{$('saved').textContent='请手动导出配置'}}
function saveFile(name,obj){
 let text=JSON.stringify(obj,null,2)
 if(native)native.postMessage('json|'+name+'|'+text)
 else{let a=document.createElement('a');let u=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.href=u;a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
}
function tab(n){
 selectedTab=n
 for(let k of [0,1,2]){$('p'+k).hidden=k!==n;document.querySelector('[data-tab="'+k+'"]').classList.toggle('active',k===n)}
 if(n===2)draw()
}
function table(head,rows,cl=''){return '<div class="scroll"><table class="'+cl+'"><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
const shortNames=['芮','海','黛','葛','克','ET1','内','达','ET2']
const label=x=>Number(x)===-1?'未持有':'+'+x,fire=x=>Number(x)===0?'未开放':x+' 火'
const slotLabel=q=>slotNames[slots.indexOf(itemsById[q.id].slot)]
const statText=q=>q.main.map(k=>q.id==='gear-35'?weaponStat(k):attrs[k]).join('＋'),subs=q=>[...new Set(q.used)].map(k=>attrs[k]+'×'+q.used.filter(v=>k===v).length).join(' ')
const pip=(u)=>'<div class="pips">'+[['魔力',u.stat],['生命',u.hp],['物防',u.def+'%'],['暴率',u.cr+'%'],['暴伤',u.cd+'%'],['风伤',u.prop+'%']].map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>'
function shownRoles(){
 const mode=teamModes(c)[0]
 return c.team===3||$('showAll').checked?[0,1,2,3,4,6,7,8,9]:[0,1,2,hasLib(mode)?8:3,hasPal(mode)?9:4,6,7]
}
function costumesUI(){
 $('autoRoutes').textContent=c.lv[14]<0?'未持有魔法革新者，自动搜索无 ET 路线。':'自动比较双 ET、单 ET（T9 / T11 湖畔）和无 ET。'
 const active=shownRoles(),shown=active.flatMap(i=>costumes[i])
 $('fireSummary').textContent='统一设置仅改下方 '+shown.length+' 件服装，其中 '+shown.filter(fireMax).length+' 件可调爆发'
 $('costumes').innerHTML=active.map(j=>'<div class="cost"><div class="spread"><h3>'+chars[j]+'</h3><small>服装强化　　爆发上限</small></div>'+costumes[j].map(k=>'<div class="skill"><span>'+title(k)+'</span><select aria-label="'+title(k)+'破度" data-lv="'+k+'">'+opt(range(-1,5),c.lv[k],label)+'</select>'+(burstInfo[k]?'<select class="fire" aria-label="'+title(k)+'爆发" data-fire="'+k+'" '+(c.lv[k]<0?'disabled':'')+'>'+opt([0,1,2,3],c.fire[k],fire)+'</select><small>'+burstInfo[k].map((v,i)=>(i+1)+' 火 '+v).join('　')+'</small>':'<span class="dim">无爆发</span>')+'</div>').join('')+'</div>').join('')
}
function refresh(){
 $('team').innerHTML=opt([3,0,1,2,4],c.team,v=>v===3?'四种组合轮换':teams[v===4?3:v])
 for(let k of ['threads','depth','seconds','objective','dianaP3'])$(k).value=c[k]
 $('cpu').textContent=en()+' 逻辑核'
 $('bulkLv').innerHTML=opt(range(0,5),5,label)
 $('bulkFire').innerHTML=opt(range(0,3),3,fire)
 $('aux').innerHTML=table(['角色','生命','物防','魔力 / 攻击','铠甲','头部','饰品'],[...baseSets[0].slice(0,5),...baseSets[2].slice(3,5)].map(u=>{let p=panel(u,u.pieces);return [gear.heroes[u.id].cn,p.hp,p.def+'%',p.stat,...p.pieces.slice(1,4).map(q=>statText(q)+'<br><small>'+subs(q)+'</small>')]}))
 inventory();costumesUI()
}
function saveChange(){
 if(runConfig)dirty=JSON.stringify(c)!==JSON.stringify(runConfig)
 try{validate(c);save()}catch(e){msg(e.message)}
}
function change(e){
 const t=e.target,d=t.dataset
 if(running)return
 try{
 if(t.id==='showAll'){costumesUI();return}
 if(t.classList.contains('setting')){
  c[t.id]=['objective','dianaP3'].includes(t.id)?t.value:+t.value
  if(t.id==='team')costumesUI()
  if(t.id==='objective')choice=c.objective
  msg()
 }else if(d.ex){c.ex[d.ex]=t.checked;inventory()}
else if(d.lv){c.lv[d.lv]=+t.value;costumesUI()}
 else if(d.fire)c.fire[d.fire]=+t.value
 else return
 saveChange()
 }catch(err){msg(err.message)}
}
function lock(state){
 for(let e of document.querySelectorAll('#p0 button,#p0 input,#p0 select,#p1 button,#p1 select,#showAll,.setting,[data-act="example"],[data-act="file"],#start'))e.disabled=state
 $('stop').disabled=!state
 if(!state)costumesUI()
}
function update(){
 const seconds=(performance.now()-startTime)/1000
 $('duration').textContent=Math.min(seconds,c.seconds).toFixed(1)+' / '+c.seconds+' 秒'
 $('progress').style.width=Math.min(100,100*seconds/c.seconds)+'%'
 const sum=k=>logs.reduce((a,v)=>a+(v?.[k]||0),0)
 $('tried').textContent=(sum('tried')+(spFinal?.checked||0)+(gearFinal?.checked||0)).toLocaleString()
 $('kills').textContent=(sum('kills')+(spFinal?.kills||0)+(gearFinal?.kills||0)).toLocaleString()
 $('kits').textContent=sum('sets').toLocaleString()
 $('best').textContent=result.over?fmt(result.over.over)+' 亿':'—'
 const checks=sum('spChecks')+(spFinal?.checked||0)
 $('live').textContent=(running?logs.filter(Boolean).length+' / '+c.threads+' 线程在计算。':'')+'已评估 '+sum('round')+' 轮，副词条复算 '+sum('affixChecks').toLocaleString()+' 次，SP 调整复算 '+checks.toLocaleString()+' 次。'
 if(gearFinal)$('live').textContent+='手套与专武复核 '+gearFinal.checked.toLocaleString()+' 次。'
 if(running&&seconds>=c.seconds)stop('到时完成')
}
function stop(title='已停止'){
 if(!running)return
 running=false;runID++;clearInterval(timer);workers.forEach(w=>w.terminate());workers=[];lock(false)
 if(result.over||result.near){
  try{spFinal=finishSP(runConfig,result)}
  catch(e){msg('SP 倒推未完成，已保留通过复算的候选。'+e.message)}
  try{gearFinal=finishGear(runConfig,result)}
  catch(e){msg('手套与专武复核未完成。'+e.message)}
 }
 $('status').textContent=title;update()
 if(!result.over&&!result.near)$('live').textContent=logs.find(y=>y?.sp)?.sp||'没有可执行的完整分支，请核对服装、爆发与 SP。'
 draw()
}
function run(){
 if(running)return
 try{
 validate(c);automaticArmor(c);pairOptions(c);inventory();save()
 if([1,18,19].some(i=>c.lv[i]===-1))throw Error('当前开局需要水上精灵、明月和诡计恋人。')
 if(c.threads>en())throw Error('线程数不能高于检测到的 '+en()+' 个逻辑核。')
 runConfig=structuredClone(c);dirty=false;running=true;result={};logs=[];spFinal=null;gearFinal=null;choice=c.objective;scope='all';lock(true);msg()
 startTime=performance.now();let token=++runID
 $('status').textContent='求解中';tab(2)
 const url=URL.createObjectURL(new Blob([document.querySelector('#engine').textContent,document.querySelector('#worker').textContent],{type:'text/javascript'}))
 let lastDraw=0
 for(let i=0;i<c.threads;i++){
   const w=new Worker(url);workers.push(w)
   w.onerror=e=>{if(runID===token){stop('线程异常');msg(e.message||'无法启动计算线程')}}
   w.onmessage=e=>{
    if(runID!==token)return
    const p=e.data
    if(p.error){stop('计算失败');msg(p.error);return}
    logs[p.tid]=p
    let changed=false
    for(let [k,v] of Object.entries(p.outcomes||{}))if(v&&(!result[k]||result[k].score<v.score)){result[k]=v;changed=true}
    if(changed&&performance.now()-lastDraw>600&&selectedTab===2){draw();lastDraw=performance.now()}
   }
   w.postMessage({c,tid:i,count:c.threads})
 }
 setTimeout(()=>URL.revokeObjectURL(url),1500)
 timer=setInterval(update,140);update()
 }catch(e){if(running)stop('启动失败');msg(e.message)}
}
function click(e){
 let b=e.target.closest('button')
 if(!b)return
 let {act,idx,tab:t}=b.dataset
 if(t!==undefined)return tab(+t)
 try{
 if(act==='go')return run()
 if(act==='stop')return stop()
 if(act==='file')return $('file').click()
 if(act==='save')return saveFile('潮汐-玩家配置',validate(c))
 if(act==='dump')return saveFile('潮汐-T15求解结果',{config:runConfig,results:result})
 if(act==='print')return window.print()
 if(act==='select'){choice=idx;return draw()}
 if(act==='pickRoute'){scope=idx;if(choice==='near')choice=runConfig.objective;return draw()}
 if(running)return
 if(act==='example'){if(!confirm('恢复示例会替换当前配置。继续吗？'))return;c=fresh();refresh();tab(0)}
 if(act==='batch'||act?.endsWith('Gear'))return gearAction(b)
 if(act==='fires'){for(let i of shownRoles().flatMap(j=>costumes[j]))c.fire[i]=Math.min(fireMax(i),+$('bulkFire').value);costumesUI()}
 if(act==='lvs'){for(let i of shownRoles().flatMap(j=>costumes[j]))if(c.lv[i]>=0)c.lv[i]=+$('bulkLv').value;costumesUI()}
 saveChange()
 }catch(e){msg(e.message)}
}
function roundCard(w,s){
 const acts=[]
 for(let q of w.costs){
  acts.push({i:q.a,p:q.pos,skill:q.k,fire:q.b,sp:q.sp})
  if(q.a===5&&w.support.second){
   let b=w.support.second
   acts.push({i:8,p:b.pos,skill:b.skill?14:0,fire:0,sp:b.skill})
  }
 }
 const roster=s.role,short=shortNames.slice()
 if(hasLib(s.mode))short[3]='黎'
 if(hasPal(s.mode))short[4]='帕'
 const list=acts.map(({i,p,skill,fire,sp},j)=>'<div class="act a'+i+'"><i>'+(j+1)+'</i><b>'+roster[i].replace('芮彼泰雅','芮彼')+'</b><span>'+(skill===14?'增幅':title(skill))+(fire?' <span class="fire">'+fire+'火</span>':'')+'</span><small>'+sp+' SP</small></div>').join('')
 let grid=['',5,4,3,2,1].map(q=>'<div>'+q+'</div>').join('')
 for(let y=0;y<5;y++){
 grid+='<div>'+'ABCDE'[y]+'</div>'
 for(let x=4;x>=0;x--){
  let p=y*5+x,j=acts.findIndex(v=>v.p===p)
  let hit=w.t<15&&w.g!==3&&w.executed!=='C4'&&s.m.hazard(w.t,p,w.executed)
  grid+='<div class="cell '+(j>=0?'here ':'')+(hit?'hit':'')+'">'+(j>=0?short[acts[j].i]+'<small>'+(j+1)+'</small>':'')+'</div>'
 }}
 let label=w.kill?'击杀':w.g===3?'山脉斩取消':w.executed==='C4'?'海啸的彼岸':w.executed==='C1'?'收缩水压':w.executed==='C2'?'水压水雷':w.t===3?'与深海的契约':w.t===15?'我方结算':'大地支配者'
 return '<div class="turn"><div class="spread"><h2>T'+w.t+'</h2><span class="amber">'+(w.g?'兰斯洛特 · '+s.m.hero[w.g]:w.t===1&&!s.o.noET?'魔法革新者先制 3 SP':'我方行动')+'</span></div><div class="battle"><div>'+list+'</div><div><div class="board">'+grid+'</div><p class="space">'+label+'</p></div></div><div class="spread foot"><span>可用 <b>'+w.start+'</b>　消耗 <b>'+w.spend+'</b>　行动后 <b>'+w.end+'</b></span><span>累计 <b>'+fmt(w.sum)+' 亿</b></span></div></div>'
}
function routeBoard(){
 if(!runConfig)return ''
 const routes=enabledRoutes(runConfig)
 if(routes.length<2||!running&&!routes.some(k=>result[branchKey(k,'over')]||result[branchKey(k,'near')]))return ''
 const rows=routes.map(k=>{
  const win=result[branchKey(k,'over')],near=result[branchKey(k,'near')],safe=result[branchKey(k,'safe')]
  const value=win?'超杀 '+fmt(win.total-HP)+' 亿':near?'未通过':running?'搜索中':'未找到完整轴'
  const extra=win?'最佳关键余量 '+(safe.margin*100).toFixed(2)+'%':near?.reason||'等待完整候选'
  const n=logs.reduce((sum,p)=>sum+(p?.routeCounts?.[k]||0),(spFinal?.byRoute[k]||0)+(gearFinal?.byRoute[k]||0))
  return '<button data-act="pickRoute" data-idx="'+k+'" class="'+(scope===k?'active':'')+'" '+(!win&&!near?'disabled':'')+'>'+routeNames[k]+'<strong class="'+(win?'good':'amber')+'">'+value+'</strong><small>'+esc(extra)+'</small>'+(n?'<small>已评估 '+n.toLocaleString()+' 次</small>':'')+'</button>'
 }).join('')
 return '<section class="routesPanel panel"><div class="spread"><h2>路线对比</h2><button data-act="pickRoute" data-idx="all" class="'+(scope==='all'?'active':'')+'">综合最优</button></div><div class="routeRows">'+rows+'</div><p class="space">点击路线查看排轴。最高超杀与最佳关键余量分别计算，可能对应不同方案。</p></section>'
}
function spReport(v,key){
 const {z,s,a}=v,turns=z.trace,budget=spBudget(z),last=turns.at(-1)
 const overflow=turns.reduce((sum,w)=>sum+w.overflow,0)
 const head='T'+last.t+' 出手前余 '+(last.start-last.spend)+' SP　·　此前溢出 '+overflow+' SP'
 const cash=turns.map((w,i)=>['T'+w.t,w.start,w.spend,budget[i].slack,w.returns+w.enemyRefund,w.overflow,budget[i].spare]).reverse()
 let text='<details class="spReport"><summary>SP 倒推与普攻原因　｜　'+head+'</summary>'
 text+='<p>倒推从最后一轮扣费后的余额开始。行动后回复只能留给下一轮。下表的可追加量假设后续费用和回复不变，若普攻换技能少回 1 SP，还要核对后续回合。</p>'
 text+=table(['回合','可用','消耗','扣费后','行动及效果回 SP','超出 30 上限','可追加'],cash)
 const moves=spChoices(runConfig,s,a,z).filter(x=>x.value&&(!x.old&&!x.b||x.j!==8&&x.old&&(x.old>>2)===x.k&&x.value===x.old+1))
 const rows=moves.map(x=>['T'+x.t,s.role[x.j],(x.old?'加火至 ':'普攻换 ')+title(x.k)+(x.b?' '+x.b+' 火':''),'+'+x.delta,esc(explainSP(runConfig,v,x,key))])
 text+='<p class="space">固定当前配装、站位和其余行动，逐项试换基础技能或追加一档爆发。下表只解释单项调整。旧存档保持原轴，重新求解时自动优化。</p>'
 if(rows.length)text+=table(['回合','角色','试换动作','多付 SP','整轴复算结果'],rows)
 return text+'</details>'
}
function draw(){
 const group=scope==='all'?result:Object.fromEntries(resultKeys.map(k=>[k,result[branchKey(scope,k)]]))
 const target=$('result'),r=group.over?(group[choice]?.win?group[choice]:group[runConfig.objective]):group.near
 if(!r){target.innerHTML='<div class="panel empty"><div class="blue">LV.15　 /　 水之统治者</div><h2>'+(running?'正在尝试配装和行动顺序':'暂时没有完整排轴')+'</h2><p>'+(running?'找到完整候选后会显示在这里。':'请核对装备、破度和爆发上限后开始求解。')+'</p></div>';return}
 let v
 try{v=replay(runConfig,r)}catch(e){msg('方案复算失败，请重新求解。'+e.message);return}
 const {z,s,life,gates}=v
 const actions=(group.over?['safe','over']:['near']).map(k=>'<button data-act="select" data-idx="'+k+'" class="'+(group[k]===r?'active':'')+'">'+({safe:'关键余量',over:'最高超杀',near:'未通过分支'})[k]+'</button>').join('')
 let line=(r.win?'T15 击杀':'未达标 · '+v.issue)+'　｜　'+routeNames[s.route]+'　｜　'+teams[r.mode]
 line+=s.o.noET?'　｜　不带魔法革新者':'　｜　黛安娜减伤潜能'+(s.o.node3?'开启':'关闭')
 const stats=[[r.win?'超杀':'累计伤害',fmt(r.win?z.over:z.total)+' 亿'],['T6 充能（封顶前）',z.openingGauge.toFixed(2)],['T10 剩余生命',pct(z.d10)],['全队最低余血',life.min]]
 const press=z.trace.find(t=>t.dispel)
 const gateInfo=gates.map(([k,v])=>k+' '+(v*100).toFixed(2)+'%').join('　·　')
 let text='<section class="panel"><div class="spread"><div class="tabs">'+actions+'</div><div class="row"><button data-act="dump">保存可复算结果</button><button data-act="print">打印 / PDF</button></div></div>'
 if(dirty)text+='<div class="space amber">当前配置已修改。这里是上次运行的结果，请重新求解。</div>'
 text+='<h2 class="space '+(r.win?'good':'bad')+'">'+esc(line)+'</h2><div class="score">'+stats.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div><p>'+gateInfo+'</p><p class="space">'+(z.pressure?'T'+z.pressure+' 水压':'T15 行动前未触发水压')+'　｜　T13 末剩余 '+pct(z.d13)+'　｜　'+(z.broken===14?'T14 海啸':'T15 不含海啸增伤')+'　｜　T15 引爆 '+(z.trace.at(-1).costs.find(q=>q.k===19)?.stacks??0)+' 层</p><small>关键余量取充能相对 1000 的余量、各段血线与击杀相对首领总生命余量的最小值。先筛全员生存。结果已独立重放，仍需实机验证。</small></section>'
 if(press){
  const d=press.dispel,owner=d.rows[2]
  const state=d.auraHeld?'十字光环 1 项，加上自身持有光环 1 项':'未持有光环'
  text+='<div class="panel space"><b>T'+d.u+' 水压前　黛安娜 '+owner.count+' 项</b>　<span class="'+(owner.clear?'amber':'good')+'">'+(owner.clear?'被驱散':'保留')+'</span>　'+state+'<p>内肯 '+d.rows[6].count+' 项　·　达菲 '+d.rows[7].count+' 项　·　达到 '+d.limit+' 项触发驱散。'+(owner.clear&&d.auraHeld?'本次光环已失效，重新施放后才会生效。':'')+'</p></div>'
 }
 if(!running){
  const metric=r===group.safe?'safe':'over'
  text+=spReport(v,metric)+gloveReport(runConfig,r,v,metric)
 }
 const info=[7,6].map(i=>recommendations(i,s.roster[i])).join('')
 text+='<div class="pair space">'+info+'</div>'
 text+='<details><summary>全队装备、破度与爆发设置</summary>'+table(['队员','魔力 / 攻击','HP','物防',...slotNames],[7,6,0,1,2,3,4].map(i=>{let u=s.roster[i];return [s.role[i],u.stat,u.hp,u.def+'%',...u.pieces.map(q=>'<b>'+itemLabel(itemsById[q.id])+'</b><br>'+q.grade+' · '+q.score+' 分<br>'+statText(q)+'<br>'+subs(q))]}))
 text+=table(['角色','服装强化与爆发上限'],[7,6,0,1,2,3,4].map(j=>[s.role[j],costumes[j===3&&hasLib(r.mode)?8:j===4&&hasPal(r.mode)?9:j].map(i=>title(i)+' '+label(runConfig.lv[i])+(fireMax(i)?' / '+fire(runConfig.fire[i]):'')).join('　')]))+'</details>'
 text+='<details><summary>逐回合余血、SP 与水压驱散</summary>'+table(['回合','可用 / 消耗 / 剩余','连锁',...s.actors.map(j=>s.role[j])],z.trace.map((t,i)=>['T'+t.t,[t.start,t.spend,t.end].join(' / '),t.links,...s.actors.map(j=>life.rows[i]?.[j]?.left??'—')]))
 if(press)text+=table(['目标','增益','水压','驱散前的增益明细'],press.dispel.rows.filter(q=>!q.absent).map(q=>[s.role[q.a],q.count,q.clear?'驱散':'保留',q.entries.map(e=>e.effect).join('、')]))
 text+='</details><p class="space">格内数字为出手顺序，红框为首领技能范围。累计伤害含下一敌方回合，T15 截止我方行动。'+(!r.win?'本分支没有通过全部检查，不可作为通关轴。':'')+'</p>'
 target.innerHTML=routeBoard()+text+'<div class="deck">'+z.trace.map(w=>roundCard(w,s)).join('')+'</div>'

}
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{
  ensure(f.size<1500000,'配置文件过大')
  const data=JSON.parse((await f.text()).replace(/^\ufeff/,''))
  const legacy=data.config&&data.config.dianaP3===undefined&&(data.results?.safe||data.results?.near)
  if(legacy)data.config.dianaP3='on'
  const cfg=validate(data.config||data)
  let res={}
  for(let k of storedKeys)if(data.results?.[k]){
   const r=data.results[k]
   ensure(teamModes(cfg).includes(r.mode)&&r.plan?.length===88)
   for(let [i,x] of r.plan.entries()){
    if(i%11===9){ensure(Array.isArray(x.p)&&x.p.length===8&&x.p.every(Number.isInteger)&&(!x.second||x.second.pos>=0&&x.second.pos<25))}
    else if(i%11===8)ensure(Array.isArray(x)&&x.every(Number.isInteger)&&x.length===8)
    else ensure(Number.isInteger(x)&&x>=0&&x<=(i%11===10?4:99))
   }
   ensure((!k.endsWith('near'))===r.win,'结果类型不匹配')
   if(k.includes('_'))ensure(k.split('_')[0]===r.route,'路线标签不匹配')
   const check=replay(cfg,r)
   res[k]={...r,reason:check.issue,margin:Math.min(...check.gates.map(g=>g[1])),over:check.z.over}
  }
  for(let prefix of ['',...routeKeys.map(id=>id+'_')])ensure(!!res[prefix+'safe']===!!res[prefix+'over'],'缺少击杀结果')
  if(cfg.threads>en())cfg.threads=en()
  c=cfg;result=res;choice=c.objective;scope='all';logs=[];spFinal=null;gearFinal=null;runConfig=structuredClone(c)
  if(legacy)c.dianaP3='off'
  dirty=!!legacy;refresh();save()
  $('status').textContent=res.over||res.near?'已复算':'已载入配置'
  $('progress').style.width='0%';$('duration').textContent='0 秒'
  for(const k of ['tried','kills','kits'])$(k).textContent=res.over||res.near?'—':'0'
  $('best').textContent=res.over?fmt((res.over.total-HP))+' 亿':'—'
  tab(res.over||res.near?2:0);msg('已载入 '+f.name+(legacy?'。旧版结果按开启减伤复算，新求解默认关闭。':''))
 }catch(e){msg('导入失败，'+e.message)}
}
document.addEventListener('click',click)
document.addEventListener('change',change)
try{const v=localStorage.getItem(key);if(v)c=validate(JSON.parse(v))}catch{c=fresh()}
refresh();tab(0)
if(native){native.addEventListener('message',e=>msg(String(e.data).split('|').at(-1)));native.postMessage('ready|1')}
