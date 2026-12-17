function createPlayer(save, onClose, adjacent) {
  const layer = document.querySelector('aside')
  // El marco local nunca recibe HTML ni scripts de los proveedores.
  const doc=layer.querySelector('iframe').contentDocument
  const video=doc.createElement('video')
  video.playsInline=true
  video.preload='metadata'
  video.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain'
  doc.body.appendChild(video)
  const output = layer.querySelector('output')
  const bar = layer.querySelector('progress')
  let film, start, failed, watchdog, hide, warm, generation = 0
  const strip=document.createElement('div')
  strip.id='transport'
  output.appendChild(strip)
  let cursor=-1
  const commands=[10232,412,13,417,10233,189,77,187,27]
  const buttons=['anterior','−15 s','pausar','+15 s','siguiente','vol −','silencio','vol +','salir'].map((label,i)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.tabIndex=-1
    b.onclick=()=>{cursor=-1;key(commands[i])}
    strip.appendChild(b)
    return b
  })
  function volume(delta){
    if(window.tizen) {
      try {
        const audio=tizen.tvaudiocontrol
        if(!delta)audio.setMute(!audio.isMute())
        else if(delta>0)audio.setVolumeUp()
        else audio.setVolumeDown()
        return audio.isMute()?'sin sonido':'volumen '+audio.getVolume()
      } catch {return 'usá el volumen del mando'}
    }
    video.muted=delta?false:!video.muted
    video.volume=Math.min(1,Math.max(0,video.volume+delta*.05))
    return video.muted?'sin sonido':'volumen '+Math.round(video.volume*100)+'%'
  }
  function show(text) {
    clearTimeout(hide)
    output.hidden = false
    buttons.forEach((b,i)=>b.classList.toggle('selected',cursor===i))
    buttons[2].textContent=failed?'reintentar':video.paused?'continuar':'pausar'
    if(failed)text='no se pudo cargar. ok para reintentar · atrás para volver'

    output.querySelector('span').textContent = text || film.title + '   ·   ' +
      clock(video.currentTime)+' / '+clock(video.duration||0)+'   ·   ok para '+
      (video.paused?'continuar':'pausar')+'   ·   abajo para controles'
    bar.hidden = !!text
    if (!failed && cursor<0 && !video.paused && video.readyState>=2) hide=setTimeout(()=>output.hidden=true,3000)
  }
  function persist() {
    if (film && video.currentTime>=5 && plausibleDuration(film.minutes,video.duration))
      save(film.id,{time:resume(video.currentTime,video.duration),date:Date.now()})
  }
  function fail() {
    if (!film || failed) return
    if(film.fallback && video.src===streamURL(film.url)){
      return open(film,video.currentTime||start,true)
    }
    failed=true
    clearTimeout(watchdog)
    persist()
    video.pause()
    show('no se pudo cargar. ok para reintentar · atrás para volver')
  }
  function waiting() {
    if (!film || failed) return
    show('cargando '+film.title+'…')
    clearTimeout(watchdog)
    watchdog=setTimeout(fail,30000)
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
    const current=generation
    const promise=video.play()
    if(promise) promise.catch(error=>{
      if(current===generation && error.name!=='AbortError') fail()
    })
  }
  function open(item, seconds, backup=false) {
    clearTimeout(warm)
    generation++
    cursor=-1
    film=item
    start=seconds||0
    layer.hidden=false
    const refresh=failed || video.error
    failed=false
    waiting()
    try {
      const url=streamURL(backup?item.fallback:item.url)
      if(refresh || video.src!==url) video.src=url
      else if(video.readyState && seekStart()===false)return
      run()
    } catch { fail() }
  }
  function close() {
    persist()
    clearTimeout(watchdog)
    generation++
    film=null
    layer.hidden=true
    video.pause()
    video.removeAttribute('src')
    video.load()
    onClose()
  }
  function key(k) {
    if([8,27,10009,413].includes(k)) return close()
    if(k===40)cursor=cursor<0?2:cursor
    if(k===38)cursor=-1
    if(cursor>=0 && (k===37 || k===39)){
      cursor=Math.min(buttons.length-1,Math.max(0,cursor+k-38))
      return show()
    }
    if(k===13 && cursor>=0)k=commands[cursor]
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
      if(k===13) open(film,video.currentTime||start)
      return
    }
    if([13,32,10252,415,19].includes(k)){
      if(k===19 || (!video.paused && k!==415)) video.pause()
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
    if(!film || failed) return video.pause()
    clearTimeout(watchdog)
    show()
  }
  video.onpause=()=>{
    if(!film || failed) return
    clearTimeout(watchdog)
    persist()
    show()
  }
  video.ontimeupdate=()=>{
    if(!film) return
    bar.value=video.currentTime/video.duration||0
    if(!output.hidden && !bar.hidden && !failed)output.querySelector("span").textContent=film.title+"   ·   "+clock(video.currentTime)+" / "+clock(video.duration||0)+"   ·   abajo para controles"
  }
  video.onwaiting=waiting
  video.onerror=()=>{if(video.error) fail()}
  video.onended=close
  setInterval(persist,5000)
  document.onvisibilitychange=()=>{if(document.hidden && film) video.pause()}
  window.addEventListener('pagehide',persist)
  return {open,key,prepare(item){
    clearTimeout(warm)
    warm=setTimeout(()=>{
      if(!film && item && !document.hidden && video.src!==item.url)
        video.src=streamURL(item.url)
    },800)
  }}
}
