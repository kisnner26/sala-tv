function createPlayer(save, onClose) {
  const layer = document.querySelector('aside')
  const video = layer.querySelector('video')
  const output = layer.querySelector('output')
  const bar = layer.querySelector('progress')
  let film, start, failed, watchdog, hide, warm, generation = 0
  function show(text) {
    clearTimeout(hide)
    output.hidden = false
    output.querySelector('span').textContent = text || film.title + '   ·   ' +
      clock(video.currentTime)+' / '+clock(video.duration||0)+'   ·   ok para '+
      (video.paused?'continuar':'pausar')+'   ·   izquierda y derecha ±15 s'
    bar.hidden = !!text
    if (!text && !video.paused) hide=setTimeout(()=>output.hidden=true,3000)
  }
  function persist() {
    if (film && video.currentTime>=5 && Number.isFinite(video.duration))
      save(film.id,{time:resume(video.currentTime,video.duration),date:Date.now()})
  }
  function fail() {
    if (!film || failed) return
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
  function open(item, seconds) {
    clearTimeout(warm)
    generation++
    film=item
    start=seconds||0
    layer.hidden=false
    const refresh=failed || video.error
    failed=false
    waiting()
    try {
      const url=streamURL(item.url)
      if(refresh || video.src!==url) video.src=url
      else if(video.readyState) seekStart()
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
    if(failed) {
      if(k===13) open(film,video.currentTime||start)
      return
    }
    if([13,32,10252,415,19].includes(k)){
      if(k===19 || (!video.paused && k!==415)) video.pause()
      else run()
    }
    if((k===37 || k===39) && Number.isFinite(video.duration))
      video.currentTime=Math.max(0,Math.min(video.duration,video.currentTime+(k===37?-15:15)))
    if(video.readyState) show()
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
    if(!output.hidden && !bar.hidden && video.paused) show()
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
