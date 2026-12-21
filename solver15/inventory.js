'use strict'
const itemLabel=g=>art[g.id][0]
const gearPic=id=>'<img src="'+art[id][1]+'" alt="'+esc(art[id][0])+'" draggable="false">'
function tile(id,action,extra='',cls=''){
 const name=itemLabel(itemsById[id])
 return '<button type="button" title="'+esc(name)+'" aria-label="'+esc(name)+'" class="tile '+(itemsById[id].owner?'exclusive ':'')+cls+'" data-act="'+action+'" '+extra+'>'+gearPic(id)+'</button>'
}
function inventory(){
 const lanes=outputSlots.map(slot=>{
  const hint='添加共用'+slotNames[slot]
  const tiles=c.items.map((p,j)=>sharedItem(p)&&itemsById[p.id].slot===slots[slot]?tile(p.id,'editGear','data-idx="'+j+'"'):'').join('')
  return '<div class="lane"><h4>'+slotNames[slot]+'</h4><div class="pile">'+tiles+'<button type="button" class="addTile" data-act="newGear" data-slot="'+slot+'" title="'+hint+'" aria-label="'+hint+'">+</button></div></div>'
 }).join('')
 const toggle=(i,label)=>'<label class="pill"><input type="checkbox" data-ex="'+i+'" '+(c.ex[i]?'checked':'')+'>'+label+'</label>'
 const j=c.items.findIndex(p=>p.id==='gear-35')
 const weapon=c.ex[6]&&j>=0?tile(c.items[j].id,'editGear','data-idx="'+j+'"'):''
 $('inventory').innerHTML='<section class="pool lanes">'+lanes+'</section><div class="exclusiveOptions"><div class="inline">'+toggle(6,'内肯持有专武')+weapon+'</div>'+toggle(7,'达菲持有专属发簪（自动配装）')+'</div>'
 try{
  validate(c)
  const count=pairOptions(automaticArmor(structuredClone(c)),true).reduce((n,l)=>n*l.length,1)
  $('live').textContent=count.toLocaleString()+' 套装备组合可参与求解。'
  msg()
 }catch(e){$('live').textContent='请补齐装备后求解。';msg(e.message)}
}
let edit=null
const weaponStat=k=>({auto:'自动择优',MATK:'固定魔力','MATK%':'百分比魔力',CR:'暴击率',CDMG:'暴击伤害'}[k]||attrs[k])
function weaponFields(p){
 return '<div class="sizing weaponFields">'+pieceStats(p).main.map((choices,i)=>
  '<label>第'+(i+1)+'条主属性<select id="weaponMain'+i+'">'+opt(['auto',...Object.keys(choices)],p.mainLock?.[i]??'auto',weaponStat)+'</select></label>'
 ).join('')+'</div>'
}
function openGear(j,slot,bulk=false){
 const p=j>=0?structuredClone(c.items[j]):bulk?null:{...structuredClone(items[slot]),score:18,who:0}
 const g=p&&itemsById[p.id]
 if(p&&!visibleItem(p))return
 edit={j,p,bulk}
 $('pickTitle').textContent=bulk?'批量设置共用装备精炼分':g.owner?'编辑内肯专武':(j<0?'添加共用':'编辑共用')+slotLabel(p)
 const list=bulk?[]:db.gear.filter(x=>g.owner?x.id===g.id:x.slot===g.slot&&!x.owner&&(x.id===g.id||x.variants.at(-1).stats[2][2]['MATK%']))
 const gallery=list.map(x=>tile(x.id,'pickGear','data-gear="'+x.id+'" aria-pressed="'+(p.id===x.id)+'"',p.id===x.id?'chosen':'')).join('')
 const fields=bulk?'':'<label>品级<select id="quality">'+opt(g.variants.map(x=>x.grade),p.grade)+'</select></label>'
 const hint=bulk?'只修改共用武器、项链和手套，内肯专武的精炼分单独保留。':g.owner?'默认比较全部 8 种主属性搭配。若不打算改某一条，可单独锁定。专属加成始终保留。':'由求解器分配给达菲或内肯。拥有多件相同装备时，每件各录入一次。'
 $('gearEditor').innerHTML=(bulk?'':'<div class="gallery">'+gallery+'</div>')+'<div class="sizing">'+fields+'<label>精炼分<input id="refine" type="number" min="0" max="24" step="1" required value="'+(p?.score??18)+'"></label></div><p>'+hint+'</p><p id="gearError" class="bad"></p><div class="editActions">'+(j>=0&&!g.owner?'<button data-act="removeGear" class="bad">删除</button><button data-act="copyGear">另存一件</button>':'')+'<button data-act="cancelGear">取消</button><button data-act="saveGear" class="cta">'+(bulk?'应用':'保存')+'</button></div>'
 if(p?.id==='gear-35')$('gearEditor').querySelector('.sizing').insertAdjacentHTML('afterend',weaponFields(p))
 $('gearDialog').showModal()
}
function gearAction(button){
 const {act,idx,slot}=button.dataset
 if(act==='newGear')return openGear(-1,+slot)
 if(act==='editGear')return openGear(+idx)
 if(act==='batch')return openGear(-1,0,true)
 if(act==='cancelGear')return $('gearDialog').close()
 const {j,p,bulk}=edit
 if(act==='pickGear'){
  const id=button.dataset.gear
  if(id!==p.id){
   p.id=id
   p.main=pieceStats(p).main.map(m=>Object.keys(m)[0])
   p.used=['CDMG','CDMG','CDMG']
  }
  for(const el of document.querySelectorAll('#gearEditor .tile')){
   const chosen=el.dataset.gear===id
   el.classList.toggle('chosen',chosen);el.setAttribute('aria-pressed',chosen)
  }
  return
 }
 try{
  if(act==='removeGear')c.items.splice(j,1)
  else{
   const value=$('refine').valueAsNumber
   ensure(Number.isInteger(value)&&value>=0&&value<=24,'精炼分需为 0 到 24 的整数')
   if(bulk){for(const v of c.items)if(sharedItem(v))v.score=value}
   else{
    p.grade=$('quality').value;p.score=value
    if(p.id==='gear-35'){
     p.mainLock=[0,1].map(i=>$('weaponMain'+i).value)
     p.main=weaponMains(p)[0]
    }
    effects(p)
    if(j<0||act==='copyGear'){
     ensure(c.items.length<400,'装备库已满')
     c.items.push(p)
    }else c.items[j]=p
   }
  }
  $('gearDialog').close();inventory();saveChange()
 }catch(e){$('gearError').textContent=e.message}
}
function recommendations(i,u){
 const lines=[0,3,4,1,2].map(n=>{
  const p=u.pieces[n]
  const bonus=p.id==='gear-35'?'<small>专属加成 · 魔力 +'+pieceStats(p).ex['MATK%'][1]+'%</small>':''
  return '<div class="rec">'+gearPic(p.id)+'<div>'+itemLabel(itemsById[p.id])+'<small>'+p.grade+' · '+p.score+' 分 · '+statText(p)+'</small>'+bonus+'</div><b>'+subs(p)+'</b></div>'
 }).join('')
 return '<div class="player"><div class="spread"><h3>'+fighters[i]+'</h3><small>最终配装与副词条</small></div>'+pip(u)+'<div class="rollList">'+lines+'</div></div>'
}
function gloveReport(cfg,r,v,metric){
 const parts=v.s.roster[6].pieces
 const pairs=pairOptions(cfg,true)[4],best=new Map(),limit=48
 const active={...r,weaponMain:parts[0].id==='gear-35'?parts[0].main:undefined,nStat:v.s.roster[6].stat,fStat:v.s.roster[7].stat}
 const desc=i=>{
  const p=cfg.items[i]
  return itemLabel(itemsById[p.id])+' · '+p.grade+' · '+p.score+' 分'
 }
 const current=[]
 for(const choice of gloveChecks(cfg,r,v,pairs.slice(0,limit),true)){
  const k=choice.picks[4].join('/')
  if(choice.weaponMain&&k===r.picks[4].join('/'))current.push(choice)
  if(gloveBetter(cfg,choice,best.get(k),metric))best.set(k,choice)
 }
 const selected=x=>x.picks[4].join('/')===active.picks[4].join('/')&&String(x.weaponMain)===String(active.weaponMain)
 const others=[...best.values()].filter(x=>!selected(x)).sort((a,b)=>gloveRank(b,metric)-gloveRank(a,metric))
 const rows=[active,...others].map((x,i)=>[
  i?'对照':'<b>本轴</b>',...x.picks[4].map(desc),x.weaponMain?x.weaponMain.map(weaponStat).join(' / '):'未佩戴',
  x.nStat+' / '+x.fStat,x.win?fmt(x.over)+' 亿':esc(x.reason),x.win?(x.margin*100).toFixed(3)+'%':'—'
 ])
 const scope=pairs.length>limit?'仅展示当前配装和排序靠前的 '+limit+' 种手套分配。':''
 let detail=''
 if(current.length>1){
  current.sort((a,b)=>Number(selected(b))-Number(selected(a))||gloveRank(b,metric)-gloveRank(a,metric))
  const stats=current.map(x=>[selected(x)?'<b>本轴</b>':'对照',...x.weaponMain.map(weaponStat),x.nStat,
   x.win?fmt(x.over)+' 亿':esc(x.reason),x.win?(x.margin*100).toFixed(3)+'%':'—'])
  detail='<p>保持本轴手套分配，只更换内肯专武主属性，共 '+current.length+' 种组合。</p>'+table(['方案','第一条','第二条','内肯魔力','超杀或未通过原因','关键余量'],stats)
 }
 return '<details class="gearReport"><summary>手套与专武对比　｜　'+(metric==='safe'?'关键余量优先':'超杀优先')+'</summary><p>固定这条轴、其他部位和副词条。每种手套分配展示符合锁定条件的最佳专武主属性。魔力顺序为内肯 / 达菲。'+scope+'</p>'+table(['方案','内肯手套','达菲手套','内肯专武主属性','魔力','超杀或未通过原因','关键余量'],rows)+detail+'</details>'
}
