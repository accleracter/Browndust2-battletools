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
function openGear(j,slot,bulk=false){
 const p=j>=0?structuredClone(c.items[j]):bulk?null:{...structuredClone(items[slot]),score:18,who:0}
 const g=p&&itemsById[p.id]
 if(p&&!visibleItem(p))return
 edit={j,p,bulk}
 $('pickTitle').textContent=bulk?'批量设置共用装备精炼分':g.owner?'编辑内肯专武':(j<0?'添加共用':'编辑共用')+slotLabel(p)
 const list=bulk?[]:db.gear.filter(x=>g.owner?x.id===g.id:x.slot===g.slot&&!x.owner&&(x.id===g.id||x.variants.at(-1).stats[2][2]['MATK%']))
 const gallery=list.map(x=>tile(x.id,'pickGear','data-gear="'+x.id+'" aria-pressed="'+(p.id===x.id)+'"',p.id===x.id?'chosen':'')).join('')
 const fields=bulk?'':'<label>品级<select id="quality">'+opt(g.variants.map(x=>x.grade),p.grade)+'</select></label>'
 const hint=bulk?'只修改共用武器、项链和手套，内肯专武的精炼分单独保留。':g.owner?'仅限内肯装备。取消勾选「内肯持有专武」可停用。':'由求解器分配给达菲或内肯。拥有多件相同装备时，每件各录入一次。'
 $('gearEditor').innerHTML=(bulk?'':'<div class="gallery">'+gallery+'</div>')+'<div class="sizing">'+fields+'<label>精炼分<input id="refine" type="number" min="0" max="24" step="1" required value="'+(p?.score??18)+'"></label></div><p>'+hint+'</p><p id="gearError" class="bad"></p><div class="editActions">'+(j>=0&&!g.owner?'<button data-act="removeGear" class="bad">删除</button><button data-act="copyGear">另存一件</button>':'')+'<button data-act="cancelGear">取消</button><button data-act="saveGear" class="cta">'+(bulk?'应用':'保存')+'</button></div>'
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
  return '<div class="rec">'+gearPic(p.id)+'<div>'+itemLabel(itemsById[p.id])+'<small>'+p.grade+' · '+p.score+' 分 · '+statText(p)+'</small></div><b>'+subs(p)+'</b></div>'
 }).join('')
 return '<div class="player"><div class="spread"><h3>'+fighters[i]+'</h3><small>最终配装与副词条</small></div>'+pip(u)+'<div class="rollList">'+lines+'</div></div>'
}
