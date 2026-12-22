function profileScreen(account,activate,temporary=false){
  const root=$('#profiles'), trigger=$('#people')
  const faces=['órbita','luna','gato','montaña','fantasma','flor']
  const paths=[
    'M34 48a16 16 0 1 0 32 0a16 16 0 1 0-32 0M33 45C-14 81 77 55 80 36Q81 29 65 35',
    'M67 66A28 28 0 0 1 44 22A28 28 0 1 0 67 66ZM65 21V39M56 30H74',
    'M27 46L26 23L43 35Q50 33 57 35L74 23L73 46Q83 76 50 76Q17 76 27 46ZM40 49V53M60 49V53M47 60L50 63L53 60',
    'M15 70L41 31L55 51L64 39L85 70ZM32 46L40 50L49 44M58 23a6 6 0 1 0 12 0a6 6 0 1 0-12 0',
    'M25 75V46a25 25 0 1 1 50 0V75L63 65L50 75L37 65ZM41 44V50M59 44V50',
    'M50 34C30 3 3 32 34 50C3 68 30 97 50 66C70 97 97 68 66 50C97 32 70 3 50 34ZM42 50a8 8 0 1 0 16 0a8 8 0 1 0-16 0'
  ]
  let back,busy=false
  function node(parent,tag,text='',cls=''){
    const el=document.createElement(tag)
    el.className=cls
    el.textContent=text
    parent.appendChild(el)
    return el
  }
  const shapes=['círculo','cuadrado','arco']
  function face(parent,value,name=''){
    const shape=value?.shape||0
    value=value?.icon??value
    const el=node(parent,'div','','avatar')
    el.dataset.shape=shape
    if(value==='initials'){
      el.textContent=name.trim().split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toLowerCase()||'a'
      el.classList.add('initials')
    }else if(typeof value==='string' && value.startsWith('data:image/jpeg;base64,')){
      const img=node(el,'img')
      img.src=value
      img.alt=''
    }else{
      el.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="'+(paths[value]||paths[0])+'"/></svg>'
    }
    return el
  }
  function cover(hidden){
    root.hidden=!hidden
    for(const el of document.querySelectorAll('nav,main,header')){
      el.inert=hidden
      if(hidden)el.setAttribute('aria-hidden','true')
      else el.removeAttribute('aria-hidden')
    }
  }
  function page(title,cancel){
    cover(true)
    root.textContent=''
    back=cancel
    const box=node(root,'div','','profileBox')
    node(box,'div','sala   /   perfiles','eyebrow')
    node(box,'h2',title)
    node(root,'div','','warning').setAttribute('role','alert')
    return box
  }
  function warn(msg){root.querySelector('.warning').textContent=msg}
  function button(parent,label,fn,cls=''){
    const el=node(parent,'button',label,cls)
    el.onclick=async()=>{
      if(busy)return
      busy=true
      try{await fn()}catch(e){warn(e.name==='QuotaExceededError'?'espacio insuficiente para guardar el perfil':e.message)}
      finally{busy=false}
    }
    return el
  }
  function input(box,label,type,max){
    const el=node(box,'input')
    el.placeholder=label
    el.setAttribute('aria-label',label)
    el.type=type
    el.maxLength=max
    el.autocomplete='off'
    if(type==='password')el.inputMode='numeric'
    return el
  }
  function enter(id){
    const person=account.list().find(p=>p.id===id)
    trigger.textContent=''
    face(trigger,person.avatar,person.name)
    node(trigger,'span',person.name)
    cover(false)
    activate(id)
  }
  function choose(edit=false){
    account.lock()
    const people=account.list()
    if(!people.length)return editor()
    const box=page(edit?'elegí un perfil para editar':'¿quién va a ver?',edit?()=>choose():null)
    const row=node(box,'div','','users')
    for(const p of people){
      const go=()=>edit?editor(p):enter(p.id)
      const el=button(row,'',async()=>{
        if(!p.locked){await account.unlock(p.id);return go()}
        const prompt=page(p.name,()=>choose(edit))
        face(prompt,p.avatar,p.name)
        const pin=input(prompt,'pin de 4 dígitos','password',4)
        const controls=node(prompt,'div','','line')
        const submit=button(controls,'entrar',async()=>{
          if(await account.unlock(p.id,pin.value))return go()
          warn('pin incorrecto')
          pin.value=''
          pin.focus()
        },'primary')
        button(controls,'volver',back)
        pin.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit.click()}}
        pin.focus()
      })
      face(el,p.avatar,p.name)
      node(el,'div',p.name,'username')
      if(p.locked)node(el,'div','pin','lock')
    }
    if(!edit && people.length<6){
      const plus=button(row,'',()=>editor())
      node(plus,'div','+','avatar plus')
      node(plus,'div','añadir','username')
    }
    button(box,edit?'listo':'editar perfiles',()=>choose(!edit))
    row.firstChild.focus()
  }
  function editor(p={}){
    const first=!account.list().length
    const box=page(first?'creá tu perfil':p.id?'editar perfil':'nuevo perfil',first?null:()=>choose())
    let avatar=p.avatar?.icon??p.avatar??account.list().length
    let shape=p.avatar?.shape||0
    box.classList.add('editingProfile')
    const line=node(box,'div','','line')
    const preview=node(line,'div')
    const fields=node(line,'div')
    const name=input(fields,'nombre del perfil','text',18)
    name.value=p.name||''
    const pin=input(fields,p.locked?'nuevo pin o dejá vacío para conservar':'pin opcional de 4 dígitos','password',4)
    const palette=node(box,'div','','line palette')
    function select(value){
      avatar=value
      preview.textContent=''
      face(preview,{icon:value,shape},name.value)
      Array.from(palette.children).forEach((el,i)=>el.setAttribute('aria-pressed',i===value || (i===faces.length && value==='initials')))
    }
    faces.forEach((label,i)=>{
      const el=button(palette,'',()=>select(i))
      el.setAttribute('aria-label',label)
      face(el,i)
    })
    const initials=button(palette,'',()=>select('initials'))
    initials.setAttribute('aria-label','iniciales')
    face(initials,'initials','a b')
    name.oninput=()=>{if(avatar==='initials')select(avatar)}
    const options=node(box,'div','','line portrait')
    const frame=button(options,'forma · '+shapes[shape],()=>{
      shape=(shape+1)%shapes.length
      frame.textContent='forma · '+shapes[shape]
      select(avatar)
    })
    const file=node(box,'input')
    file.type='file'
    file.accept='image/jpeg,image/png,image/webp'
    file.hidden=true
    button(options,'subir foto',()=>file.click())
    select(avatar)
    file.onchange=()=>{
      const f=file.files[0]
      if(!f)return
      if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>12000000)return warn('elegí jpg, png o webp de hasta 12 mb')
      const img=new Image(),url=URL.createObjectURL(f)
      img.onerror=()=>{URL.revokeObjectURL(url);warn('no se pudo abrir la foto')}
      img.onload=()=>{
        URL.revokeObjectURL(url)
        if(!box.isConnected)return
        const size=Math.min(img.width,img.height),canvas=document.createElement('canvas')
        canvas.width=canvas.height=256
        canvas.getContext('2d').drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,256,256)
        select(canvas.toDataURL('image/jpeg',.86))
        warn('')
      }
      img.src=url
    }
    const actions=node(box,'div','','line')
    let remove=false
    const save=button(actions,'guardar',async()=>{
      const id=await account.put({id:p.id,name:name.value,avatar:shape?{icon:avatar,shape}:avatar,pin:pin.value||(remove?'':undefined)})
      enter(id)
    },'primary')
    if(!first)button(actions,'cancelar',back)
    if(p.locked){
      const toggle=button(actions,'quitar pin',()=>{
        remove=!remove
        pin.value=''
        pin.disabled=remove
        toggle.textContent=remove?'conservar pin':'quitar pin'
      })
    }
    if(p.id&&account.list().length>1)button(actions,'eliminar',()=>{
      const confirm=page('¿eliminar a '+p.name+'?',()=>editor(p))
      node(confirm,'div','se borrarán su lista, preferencias e historial de este dispositivo.')
      const row=node(confirm,'div','','line')
      button(row,'cancelar',back).focus()
      button(row,'eliminar perfil',()=>{account.remove(p.id);choose()})
    })
    name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();pin.focus()}}
    pin.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save.click()}}
    name.focus()
  }
  root.onkeydown=e=>{
    const code=e.keyCode
    if(e.target.tagName==='INPUT'&&code===8)return
    if([8,27,10009].includes(code)){e.preventDefault();if(back&&!busy)back();return}
    if(![9,37,38,39,40].includes(code))return
    if(e.target.tagName==='INPUT'&&(code===37||code===39))return
    e.preventDefault()
    const all=Array.from(root.querySelectorAll('button,input:not([hidden]):not(:disabled)'))
    const el=document.activeElement
    if(code===9)return all[(all.indexOf(el)+(e.shiftKey?-1:1)+all.length)%all.length].focus()
    const center=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
    const [x,y]=center(el)
    let best=Infinity,target
    for(const b of all){
      const [u,v]=center(b)
      const [dx,dy]=code%2?[u-x,v-y]:[v-y,u-x]
      const score=Math.abs(dx)+Math.abs(dy)*2
      if(dx*(code<39?-1:1)>2 && Math.abs(dy)<Math.abs(dx)*2 && score<best){best=score;target=b}
    }
    if(!target && code===40)target=root.querySelector('.users + button')
    if(target)target.focus()
  }
  trigger.onclick=()=>choose()
  const users=account.list()
  if(temporary){
    const box=page('no se pudieron leer los perfiles')
    node(box,'div','los datos originales siguen intactos. podés usar sala sin guardar cambios.')
    const row=node(box,'div','','line')
    button(row,'reintentar',()=>location.reload()).focus()
    button(row,'sesión temporal',async()=>enter(await account.put({name:'invitado',avatar:0})),'primary')
  }else if(users.length===1&&!users[0].locked)account.unlock(users[0].id).then(()=>enter(users[0].id)).catch(()=>choose())
  else choose()
}
