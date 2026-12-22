const salaHost=''
function salaLink(){
  const base=salaHost || (location.protocol==='http:' && location.port==='8791'?location.origin:'')
  const known=new Set(films.map(f=>String(f.id)))
  let session,owner
  const storageKey=()=> 'sala.pair.'+owner
  async function call(op,auth,extra={},signal){
    const response=await fetch(base+'/sala',{method:'POST',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({op,auth,...extra})})
    if(!response.ok)throw Error(response.status===403?'vínculo inválido o vencido':'puente no disponible')
    return response.json()
  }
  function stop(){
    if(!session)return
    if(session.inviting)dismiss()
    clearTimeout(session.timer)
    session.request?.abort()
    session=null
  }
  function command(k){
    if(document.hidden || !$('#profiles').hidden || !preferences.hidden || !menu.hidden)return
    const el=document.activeElement
    if(!player.hidden){
      playback.key(k)
      return
    }
    if(k===13){
      if(el?.tagName==='BUTTON' && !['people','device','style'].includes(el.id))el.click()
      return
    }
    if(k===39 && ['people','device','style'].includes(el?.id))return
    if([27,37,38,39,40].includes(k))
      document.onkeydown({keyCode:k,target:el,preventDefault(){}})
  }
  function queue(s,ms){
    clearTimeout(s.timer)
    s.timer=setTimeout(()=>sync(s),ms)
  }
  async function sync(s){
    if(s!==session || s.request)return
    const controller=s.request=new AbortController()
    const timeout=setTimeout(()=>controller.abort(),17000)
    const dirty=Array.from(s.pending)
    let delay=s.tv?50:5000
    try{
      const progress=dirty.map(id=>[id,saved[id].time,saved[id].date])
      const result=await call('sync',s.auth,{progress,revision:s.rev},controller.signal)
      if(session!==s)return
      s.online=true
      for(const [id,,date] of progress)if(saved[id]?.date===date)s.pending.delete(id)
      let changed=false
      for(const [id,time,date] of result.updates){
        if(!known.has(id)||date<=(saved[id]?.date||0))continue
        if(!player.hidden && String(list[index]?.id)===id)continue
        saved[id]={...saved[id],time,date}
        changed=true
      }
      s.rev=result.revision
      if(changed){
        writeHistory()
        if(player.hidden && sheet.hidden && menu.hidden && preferences.hidden && $('#profiles').hidden){
          const id=list[index]?.id,next=selection()
          const found=next.findIndex(f=>f.id===id)
          if(found>=0)index=found
          const active=document.activeElement
          render(active?.classList.contains('card')?'rail':active,next)
        }
      }
      if(result.paired && s.inviting){
        s.inviting=false
        if(!menu.hidden && $('#pairImage'))showPanel()
      }
      for(const k of result.commands)command(k)
    }catch(e){
      if(session!==s)return
      s.online=false
      delay=e.message.includes('vínculo')?30000:3000
    }finally{
      clearTimeout(timeout)
      s.request=null
      if(session===s)queue(s,s.wake?0:delay)
      s.wake=false
    }
  }
  function start(data){
    stop()
    session={...data,rev:-1,pending:new Set(Object.keys(saved).filter(id=>known.has(id)&&saved[id]?.date && Number.isFinite(saved[id].time)))}
    sync(session)
  }
  function remember(auth,tv){
    const data={auth,tv}
    localStorage.setItem(storageKey(),JSON.stringify(data))
    start(data)
  }
  function activate(id){
    stop()
    owner=id
    if(!base || temporary)return
    try{
      const data=JSON.parse(localStorage.getItem(storageKey()))
      if(data?.auth)start(data)
      if(sessionStorage.getItem('linkProgress'))showPanel()
    }catch{}
  }
  function changed(id){
    if(!session || !known.has(String(id)))return
    session.pending.add(String(id))
    if(session.request){
      session.wake=true
      session.request.abort()
    }else queue(session,0)
  }
  function showPanel(){
    opener=device
    menu.hidden=false
    menu.textContent=''
    const box=document.createElement('div')
    box.className='info pairing'
    menu.appendChild(box)
    const add=(tag,text)=>{
      const el=document.createElement(tag)
      el.textContent=text
      box.appendChild(el)
      return el
    }
    const scope=owner
    function action(label,fn){
      const b=add('button',label)
      b.onclick=async()=>{
        if(b.dataset.busy)return
        b.dataset.busy='1'
        try{await fn()}catch(e){message.textContent=e.message}
        finally{delete b.dataset.busy}
      }
      return b
    }
    add('h2','mando y progreso')
    const message=add('div','')
    const invited=base && !temporary && sessionStorage.getItem('linkProgress')
    let first
    if(!base || temporary){
      message.textContent='abrí sala desde la mac con el puente local o instalá la versión vinculada para tv.'
    }else if(invited && !session){
      message.textContent='¿sincronizar el progreso de este perfil con la tv? se conserva el punto más reciente de cada película.'
      first=action('vincular este perfil',()=>{
        remember(invited,false)
        sessionStorage.removeItem('linkProgress')
        menu.hidden=true
        $('#play').focus()
      })
    }else if(!session || session.tv){
      message.textContent=session?'generá un qr para reemplazar el mando anterior.':'ingresá el código de la mac para vincular el iphone por wifi.'
      let input
      if(!session){
        input=add('input','')
        input.inputMode='numeric'
        input.maxLength=8
        input.placeholder='código de 8 dígitos'
        input.setAttribute('aria-label',input.placeholder)
        input.onkeydown=e=>{
          if(e.key==='Enter'||e.key==='ArrowDown'){e.stopPropagation();e.preventDefault();first.focus()}
          if(e.key==='Backspace')e.stopPropagation()
        }
      }
      first=action('mostrar qr',async()=>{
        if(!session){
          const result=await call('create',input.value)
          if(owner!==scope||menu.hidden||!box.isConnected)return
          remember(result.auth,true)
          input.remove()
        }
        const s=session
        const result=await call('invite',s.auth)
        if(session!==s||menu.hidden||!box.isConnected){call('cancel',s.auth).catch(()=>{});return}
        s.inviting=true
        message.textContent='escaneá con la cámara del iphone · válido por dos minutos'
        const img=box.querySelector('img')||add('img','')
        img.id='pairImage'
        img.alt='código para vincular el mando'
        img.src=result.image
        back.focus()
      })
      if(input)first=input
    }else message.textContent='progreso vinculado a la tv'
    if(session){
      if(invited)message.textContent='desvinculá el perfil anterior para vincularlo a otra tv'
      if(session.online===false)message.textContent='puente sin conexión o vencido · desvinculá para iniciar de nuevo'
      action('desvincular',async()=>{
        const s=session
        stop()
        localStorage.removeItem(storageKey())
        showPanel()
        if(s.tv)await call('close',s.auth)
      })
    }
    const back=action('volver',()=>{
      dismiss()
      menu.hidden=true
      device.focus()
    })
    ;(first||back).focus()
  }
  function dismiss(){
    if(session?.inviting){
      session.inviting=false
      call('cancel',session.auth).catch(()=>{})
    }
    if(base)try{sessionStorage.removeItem('linkProgress')}catch{}
  }
  return {activate,stop,changed,showPanel,dismiss}
}
