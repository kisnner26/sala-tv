function createPlayer(save, onClose, adjacent) {
  const layer = document.querySelector('aside')
  // El marco local nunca recibe HTML ni scripts de los proveedores.
  const doc=layer.querySelector('iframe').contentDocument
  const video=doc.createElement('video')
  video.playsInline=true
  video.preload='metadata'
  video.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain'
  const mediaStyle=doc.createElement('style')
  mediaStyle.textContent='video::-webkit-media-controls,video::-webkit-media-controls-enclosure{display:none!important}'
  doc.head.appendChild(mediaStyle)
  doc.body.appendChild(video)
  const output=layer.querySelector('#controls')
  const strip=layer.querySelector('#transport')
  const bar=layer.querySelector('#timeline')
  const gain=layer.querySelector('#gain')
  const notice=layer.querySelector('#notice')
  const elapsed=layer.querySelector('#elapsed')
  const remaining=layer.querySelector('#remaining')
  let film, start, failed, retry, hide, warm, generation=0
  let heldAt=-1, wanted=false, holding=0, attempts=0, backup=false
  let position=0, sampled=0, lastAdvance=0, stable=0
  let cursor=-1, dragging=false, editing=false
  const glyph=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'
  const solid=d=>glyph('<path fill="currentColor" stroke="none" d="'+d+'"/>')
  const line=d=>glyph('<path d="'+d+'"/>')
  const skip=glyph('<path d="M8 5H3V.8M3 5a10 10 0 1 1-1 10"/><text x="12" y="16">15</text>')
  const playIcon=solid('M6 3L21 12L6 21Z')
  const pauseIcon=solid('M5 3H10V21H5ZM14 3H19V21H14Z')
  const speaker='M2 9H6L12 4V20L6 15H2Z'
  const sound=line(speaker+'M16 8Q20 12 16 16M19 5Q26 12 19 19')
  const silent=line(speaker+'M16 9L22 15M22 9L16 15')
  const controls=[
    [27,'volver',line('M21 12H3M11 4L3 12L11 20')],
    [10232,'anterior',solid('M4 4H7V20H4ZM20 4L8 12L20 20Z')],
    [412,'retroceder 15 segundos',skip],
    [13,'pausar',pauseIcon],
    [417,'avanzar 15 segundos',skip.replace('<path ','<path transform="translate(24 0) scale(-1 1)" ')],
    [10233,'siguiente',solid('M17 4H20V20H17ZM4 4L16 12L4 20Z')],
    [77,'silenciar',sound]
  ]
  function icon(button,label,image){
    if(button.getAttribute('aria-label')===label)return
    button.setAttribute('aria-label',label)
    button.innerHTML=image
  }
  const buttons=controls.map(([command,label,image])=>{
    const button=document.createElement('button')
    icon(button,label,image)
    button.tabIndex=-1
    button.onclick=()=>{cursor=-1;editing=false;key(command)}
    strip.appendChild(button)
    return button
  })
  buttons.push(gain)
  strip.appendChild(gain)
  function fill(range){
    range.style.setProperty('--played',100*range.value/range.max+'%')
  }
  function syncSound(){
    let muted=video.muted,level=Math.round(video.volume*100)
    if(window.tizen)try{
      const audio=tizen.tvaudiocontrol
      muted=audio.isMute()
      level=audio.getVolume()
    }catch{}
    gain.value=muted?0:level
    fill(gain)
    icon(buttons[6],muted?'activar sonido':'silenciar',muted?silent:sound)
  }
  function volume(delta,level){
    if(window.tizen){
      try{
        const audio=tizen.tvaudiocontrol
        if(level!=null)audio.setVolume(level)
        else if(!delta)audio.setMute(!audio.isMute())
        else if(delta>0)audio.setVolumeUp()
        else audio.setVolumeDown()
      }catch{return 'usá el volumen del mando'}
    }else{
      video.muted=delta||level!=null?false:!video.muted
      video.volume=level!=null?level/100:Math.min(1,Math.max(0,video.volume+delta*.05))
    }
    syncSound()
  }
  function stamp(t){
    const h=Math.floor(t/3600)
    return h?h+':'+clock(t%3600).padStart(5,'0'):clock(t)
  }
  function draw(){
    const duration=video.duration
    const ready=Number.isFinite(duration)&&duration>0&&!failed&&video.readyState>0
    bar.disabled=!ready
    if(!dragging){
      bar.max=ready?duration:1
      bar.value=ready?video.currentTime:0
    }
    fill(bar)
    elapsed.textContent=ready?stamp(+bar.value):'—'
    remaining.textContent=ready?'−'+stamp(Math.ceil(duration-bar.value)):'—'
    bar.setAttribute('aria-valuetext',elapsed.textContent)
  }
  function show(text){
    clearTimeout(hide)
    output.hidden=false
    layer.style.cursor=''
    buttons.forEach((b,i)=>b.classList.toggle('selected',cursor===i))
    gain.classList.toggle('editing',editing)
    icon(buttons[3],failed?'reintentar':!wanted?'continuar':'pausar',failed||!wanted?playIcon:pauseIcon)
    notice.textContent=failed?'no se pudo cargar. ok para reintentar · atrás para volver':text||''
    draw()
    if(!dragging&&!failed&&!video.paused&&video.readyState>=2)hide=setTimeout(()=>{
      output.hidden=true
      cursor=-1
      editing=false
      layer.style.cursor='none'
    },4000)
  }
  bar.oninput=()=>{clearTimeout(hide);dragging=true;draw()}
  bar.onchange=()=>{
    const seconds=Number(bar.value)
    dragging=false
    if(!bar.disabled)video.currentTime=seconds
    show()
  }
  bar.onpointercancel=()=>{dragging=false;show()}

  gain.oninput=()=>show(volume(0,Number(gain.value)))
  for(const slider of [bar,gain]){
    slider.onpointerdown=()=>{cursor=-1;editing=false;clearTimeout(hide)}
    slider.onpointerup=()=>slider.blur()
  }
  layer.onpointermove=()=>{if(film&&video.readyState>=2&&!dragging)show()}
  layer.onclick=e=>{if(e.target===layer){cursor=-1;editing=false;key(13)}}
  video.onvolumechange=syncSound
  function persist() {
    if (film && !start && video.currentTime>=5 && plausibleDuration(film.minutes,video.duration))
      save(film.id,{time:resume(video.currentTime,video.duration),date:Date.now()})
  }
  function checkpoint(){
    return start || video.currentTime || position
  }
  function fail(transient=false) {
    if(!film || failed || retry)return
    const seconds=checkpoint()
    if(wanted && film.fallback && !backup){
      return open(film,seconds,true,true)
    }
    if(transient && wanted && attempts<3){
      generation++
      const delay=[600,1600,3500][attempts++]
      position=seconds
      video.pause()
      retry=setTimeout(()=>open(film,checkpoint(),backup,true),delay)
      show('reconectando · '+attempts+' de 3')
      return
    }
    wanted=false
    failed=true
    persist()
    video.pause()
    show()
  }
  function ahead(){
    const t=video.currentTime, ranges=video.buffered
    for(let i=0;i<ranges.length;i++){
      if(ranges.start(i)<=t+.05 && ranges.end(i)>t)return ranges.end(i)-t
    }
    return 0
  }
  function waiting(){
    if(!film || failed || !wanted || retry)return
    if(!holding && video.currentTime!==heldAt && video.currentTime>0 && !video.seeking && !video.paused &&
       video.duration-video.currentTime>4 && ahead()<1){
      heldAt=video.currentTime
      holding=performance.now()
      video.pause()
    }
    show('cargando…')
  }
  // Algunos televisores dejan de avanzar sin emitir waiting ni error.
  setInterval(()=>{
    if(!film || !wanted || failed || retry || document.hidden || video.ended)return
    const now=performance.now()
    if(holding){
      if(ahead()>=4 || now-holding>=6000)run()
      return
    }
    if(video.currentTime!==sampled){
      if(video.currentTime>sampled && !video.seeking)stable+=Math.min(1,video.currentTime-sampled)
      if(stable>=20)attempts=0
      sampled=video.currentTime
      if(!start)position=sampled
      lastAdvance=now
    }else if(now-lastAdvance>(video.readyState || video.seeking?10000:22000)){
      fail(true)
    }
  },500)
  function pause(){
    wanted=false
    holding=0
    clearTimeout(retry)
    retry=null
    video.pause()
    persist()
    show()
  }
  function seekStart() {
    if(film && !plausibleDuration(film.minutes,video.duration)){
      fail()
      return false
    }
    if (film && start && video.duration>start) {
      video.currentTime=start
      start=0
    }
  }
  function run() {
    wanted=true
    holding=0
    lastAdvance=performance.now()
    const current=generation
    const promise=video.play()
    if(promise) promise.catch(error=>{
      if(current===generation && error.name!=='AbortError') mediaFailure()
    })
  }
  function open(item, seconds, useBackup=false, reconnect=false) {
    clearTimeout(retry)
    retry=null
    heldAt=-1
    holding=stable=sampled=0
    if(!reconnect)attempts=0
    backup=useBackup
    wanted=true
    video.preload='auto'
    clearTimeout(warm)
    generation++
    cursor=-1
    film=item
    dragging=editing=false
    layer.querySelector('#now').textContent=item.title
    syncSound()
    start=position=seconds||0
    layer.hidden=false
    const refresh=reconnect || failed || video.error
    failed=false
    try {
      const url=streamURL(backup?item.fallback:item.url)
      if(refresh || video.src!==url) video.src=url
      else if(video.readyState && seekStart()===false)return
      waiting()
      run()
    } catch { fail() }
  }
  function close() {
    persist()
    clearTimeout(retry)
    retry=null
    wanted=false
    generation++
    clearTimeout(hide)
    film=null
    layer.hidden=true
    video.pause()
    video.preload='metadata'
    video.removeAttribute('src')
    video.load()
    onClose()
  }
  function key(k) {
    if([8,27,10009,413].includes(k)) return close()
    if(editing && (k===37||k===39))return show(volume(k-38))
    if(cursor===7 && k===13){editing=!editing;return show()}
    if(k===40)cursor=cursor<0?3:cursor
    if(k===38)editing=false
    if(k===38)cursor=-1
    if(cursor>=0 && (k===37 || k===39)){
      cursor=Math.min(buttons.length-1,Math.max(0,cursor+k-38))
      return show()
    }
    if(k===13 && cursor>=0)k=controls[cursor][0]
    if(k===27)return close()
    if(k===10232 || k===10233){
      persist()
      const next=adjacent(k===10232?-1:1)
      if(!next)return show('solo hay una película en esta lista')
      return open(next.item,next.seconds)
    }
    if([77,187,189,107,109].includes(k))return show(volume(k===77?0:[187,107].includes(k)?1:-1))
    if(failed) {
      show()
      if(k===13) open(film,checkpoint())
      return
    }
    if([13,32,10252,415,19].includes(k)){
      if(k===19 || (wanted && k!==415)) pause()
      else if(video.error || retry)open(film,checkpoint(),backup)
      else run()
    }
    if(k===412)k=37
    if(k===417)k=39
    if((k===37 || k===39) && Number.isFinite(video.duration))
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(k===37?-15:15)))
    show()
  }
  video.onloadedmetadata=seekStart
  video.onplaying=()=>{
    if(!film || failed || !wanted || holding || retry) return video.pause()
    show()
  }
  video.onpause=()=>{
    if(!film || failed || wanted) return
    persist()
    show()
  }
  video.ontimeupdate=()=>{if(film&&!output.hidden)draw()}
  video.onwaiting=waiting
  function mediaFailure(){
    const code=video.error?.code
    // Chromium también usa código 4 si se corta la primera petición.
    fail(code===2 || (code===4 && (position>0 || attempts===0)))
  }
  video.onerror=()=>{if(video.error)mediaFailure()}
  video.onended=close
  setInterval(persist,5000)
  document.onvisibilitychange=()=>{if(document.hidden && film) pause()}
  window.addEventListener('pagehide',persist)
  return {open,key,prepare(item){
    clearTimeout(warm)
    warm=setTimeout(()=>{
      if(!film && item && !document.hidden && video.src!==item.url)
        video.src=streamURL(item.url)
    },800)
  }}
}
