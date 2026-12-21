'use strict'
const routeNames={double:'双 ET · T9 湖畔',late:'单 ET · T11 湖畔',early:'单 ET · T9 湖畔',none:'无 ET'}
const routeKeys=Object.keys(routeNames)
function enabledRoutes(c){
 return c.lv[14]<0?['none']:routeKeys
}
function routeValid(route,s,a){
 if(a.length!==88||a[43]!==3||a[84]>>2!==19)return false
 const dual=route==='double',late=a[65]===2
 if((route==='late'&&!late)||(route==='early'&&late))return false
 if(dual&&(late||a[57]!==88)||!dual&&a[57]===88)return false
 if((late?a[65]:a[54])!==2||![1,4].includes(late?a[54]:a[65]))return false
 for(let i=0;i<88;i+=11){
  if(i!==33&&i!==44&&i!==55&&a[i+10]!==0)return false
  if(route==='none'&&a[i+5]!==0)return false
  if(!!s.m.boards[a[i+9]].second!==(dual&&i>=66))return false
 }
 return true
}
// Keep the familiar eight-index encoding for compatibility. In the no-summon
// branch index 5 is inert in the simulation, not a free basic attack.
function routePlans(mode,route){
 const dual=route==='double',out=[]
 const add=raw=>{
  const p=raw.slice()
  if(!dual){
   if(p[57]===88)p[57]=0
   for(const k of [75,86])p[k]={p:p[k].p}
  }
  for(let i=0;i<88;i+=11){
   if(route==='none')p[i+5]=0
   const t=i/11
   if(hasLib(mode)&&(p[i+3]>>2)>=20)p[i+3]=[0,36,43,36,44,43,36,44][t]
   if(hasPal(mode)&&[12,13].includes(p[i+4]>>2))p[i+4]=[0,0,97,92,97,92,0,97][t]
  }
  out.push(p)
  // At 18 refinement Helena can need Pure White's shield on T12. Compare
  // swapping her with Diana rather than assuming the older high-HP support kit.
  if(p[55]===8){
   const swap=p.slice(),cells=p[64].p.slice()
   ;[cells[1],cells[2]]=[cells[2],cells[1]]
   swap[64]={...p[64],p:cells}
   out.push(swap)
  }
 }
 if(route==='late'||route==='none'){
  if(hasPal(mode))add(BRANCHES.palette)
  for(const p of BRANCHES.late)add(p)
 }
 if(route!=='late'){
  for(const p of plans[mode]||plans[0])add(p)
  if(mode)for(const p of plans[0].slice(0,3))add(p)
 }
 return out
}
const branchKey=(id,metric)=>id+'_'+metric
const resultKeys=['over','safe','near']
const storedKeys=[...resultKeys,...routeKeys.flatMap(id=>resultKeys.map(k=>branchKey(id,k)))]
