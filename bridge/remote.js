const state=document.querySelector('#state'),link=document.querySelector('a')
let auth=sessionStorage.getItem('remote')
const invite=location.hash.slice(1)
history.replaceState(null,'','/remote')
async function send(op,key){
  const res=await fetch('/sala',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({auth:op==='join'?invite:auth,op,key})})
  if(!res.ok)throw Error(res.status===409?'tv desconectada':'volvé a escanear el qr')
  return res.json()
}
async function start(){
  if(invite)auth=(await send('join')).auth
  if(!auth)throw Error('escaneá el qr de la tv')
  sessionStorage.setItem('remote',auth)
  state.textContent='mando vinculado'
  link.hidden=false
  link.onclick=()=>sessionStorage.setItem('linkProgress',auth)
  let pending=Promise.resolve()
  for(const b of document.querySelectorAll('[data-key]'))b.onclick=()=>{
    pending=pending.then(()=>send('key',Number(b.dataset.key))).then(()=>state.textContent='conectado').catch(e=>state.textContent=e.message)
  }
}
document.querySelector('#forget').onclick=()=>{
  sessionStorage.removeItem('remote')
  sessionStorage.removeItem('linkProgress')
  location.reload()
}
start().catch(e=>state.textContent=e.message)
