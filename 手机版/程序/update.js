let initialVersion='',checking=false
async function checkUpdate(){
 if(location.protocol==='file:'||checking||document.hidden)return
 checking=true
 try{
  let r=await fetch('/version',{cache:'no-store'})
  if(!r.ok)return
  let code=await r.text()
  if(initialVersion&&code!==initialVersion)$('#fresh').hidden=false
  else initialVersion=code
 }catch{}finally{checking=false}
}
document.addEventListener('visibilitychange',checkUpdate)
setInterval(checkUpdate,60000);checkUpdate()
$('#fresh').onclick=()=>location.reload()
