self.onmessage=({data})=>{
 const {c,tid,count}=data
 try{
  const runSlice=solver(c,tid,count,report=>postMessage(report))
  const go=()=>{try{runSlice(115);setTimeout(go,1)}catch(e){postMessage({error:e.message})}}
  go()
 }catch(e){postMessage({error:e.message})}
}
