function createPlayer(save, onClose, adjacent) {
  const tv=!!window.tizen
  let seekTimer=null, seekingTo=null, seekSince=0
  let heldKey=0, lastStep=0
  const layer = document.querySelector('aside')
  // El marco local nunca recibe HTML ni scripts de los proveedores.
  const doc=layer.querySelector('iframe').contentDocument
  const html=doc.createElement('video')
  let video=html, surface, preferNative=false, fallbackUsed=false
  let stats=null, resumeBuffer=8, rescued=false
  const events={}
  function available(){
    try{return tv && typeof window.webapis?.avplay?.prepareAsync==='function'}catch{return false}
  }
  try{preferNative=tv && localStorage.getItem('sala.avplay')==='1'}catch{}
  function releaseNative(){
    if(video===html)return
    video.dispose()
    video=html
    surface.remove()
    layer.querySelector('iframe').hidden=false
    document.body.classList.remove('native')
  }
  function startNative(url){
    if(html.src){
      html.pause()
      html.removeAttribute('src')
      html.load()
    }
    video=nativeMedia(window.webapis.avplay,events,resumeBuffer)
    surface=document.createElement('object')
    surface.type='application/avplayer'
    surface.tabIndex=-1
    surface.setAttribute('aria-hidden','true')
    layer.prepend(surface)
    document.body.classList.add('native')
    layer.querySelector('iframe').hidden=true
    video.start(url)
  }
  video.playsInline=true
  video.preload='metadata'
  video.style.cssText='position:fixed;inset:0;width:100%;height:100%;object-fit:contain'
  const mediaStyle=doc.createElement('style')
  mediaStyle.textContent='video::-webkit-media-controls,video::-webkit-media-controls-enclosure{display:none!important}'
  doc.head.appendChild(mediaStyle)
  doc.body.appendChild(video)
  const output=layer.querySelector('#controls')
  const idle=document.createElement('div')
  idle.id='pauseArt'
  idle.hidden=true
  layer.insertBefore(idle,output)
  let idleTimer, saverTimer
  function screenSaver(enabled){
    if(!tv)return
    try{window.webapis?.appcommon?.setScreenSaver(enabled?1:0,()=>{},()=>{})}catch{}
  }
  function clearIdle(){
    clearTimeout(idleTimer)
    clearTimeout(saverTimer)
    idle.hidden=true
    idle.style.backgroundImage=''
  }
  function pauseArt(){
    clearIdle()
    if(!tv || document.hidden || !film || failed)return screenSaver(true)
    idleTimer=setTimeout(()=>{
      if(!film || wanted || document.hidden)return
      idle.style.backgroundImage='linear-gradient(#10101044,#101010e6),url("'+(film.art||'art/'+film.id+'.jpg')+'")'
      idle.textContent=film.title+' · en pausa · '+stamp(checkpoint())
      idle.hidden=false
      output.hidden=true
      cursor=-1
      editing=false
    },20000)
    saverTimer=setTimeout(()=>screenSaver(true),15*60000)
  }
  const strip=layer.querySelector('#transport')
  const bar=layer.querySelector('#timeline')
  const gain=layer.querySelector('#gain')
  const notice=layer.querySelector('#notice')
  const elapsed=layer.querySelector('#elapsed')
  const remaining=layer.querySelector('#remaining')
  let film, failed, retry, hide, warm, generation=0
  let heldAt=-1, wanted=false, holding=0, attempts=0, backup=false
  const frames=frameMonitor()
  let validated=false, frameRetry=false, lastData=0
  let parked=false, reload=false, stalls=0, knownDuration=0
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
  const RESTART=-1, SPEED=-2
  const jumpSeconds=()=>[15,5,10,30][document.body.dataset.jump]||15
  const hideDelay=()=>document.body.dataset.cinema==='1'?2000:([4000,2000,6000,10000][document.body.dataset.delay]||4000)
  const speeds=[1,1.25,1.5,.75]
  let speed=0
  const controls=[
    [27,'volver',line('M21 12H3M11 4L3 12L11 20')],
    [RESTART,'desde el inicio',line('M4 4V10H10M4 10A9 9 0 1 1 5 17')],
    [SPEED,'velocidad 1×','1×'],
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
  const groups=['tools','center','audio'].map(name=>{
    const group=document.createElement('div')
    group.className='dock '+name
    strip.appendChild(group)
    return group
  })
  const index=command=>controls.findIndex(entry=>entry[0]===command)
  const buttons=controls.map(([command,label,image])=>{
    const button=document.createElement('button')
    icon(button,label,image)
    button.tabIndex=-1
    button.onclick=()=>{cursor=-1;editing=false;key(command)}
    if(command===13)button.className='primaryPlay'
    groups[command===77?2:[27,RESTART,SPEED].includes(command)?0:1].appendChild(button)
    return button
  })
  buttons.push(gain)
  groups[2].appendChild(gain)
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
    icon(buttons[index(77)],muted?'activar sonido':'silenciar',muted?silent:sound)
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
  let lastDraw=0, lastActivity=0, lastSaved=null
  function setText(node,text){
    if(node.textContent!==text)node.textContent=text
  }
  function draw(){
    lastDraw=performance.now()
    const live=!validated && !reload && video.readyState && Number.isFinite(video.currentTime)
    const current=dragging?Number(bar.value):live?video.currentTime:checkpoint()
    const duration=knownDuration || Number(film.minutes)*60 || 0
    const left=Math.ceil(duration-current)
    setText(elapsed,stamp(current))
    const total=document.body.dataset.counter==='1'
    setText(remaining,duration && (total || left>=0)?
      (knownDuration?'':'≈ ')+(total?stamp(duration):'−'+stamp(left)):'')
    if(bar.getAttribute('aria-valuetext')!==elapsed.textContent)bar.setAttribute('aria-valuetext',elapsed.textContent)
    const disabled=!validated || failed || reload
    if(bar.disabled!==disabled)bar.disabled=disabled
    if(!dragging){
      const max=Math.max(duration,current,1)
      if(+bar.max!==max)bar.max=max
      bar.value=current
    }
    fill(bar)
    let end=0
    const ranges=video.buffered
    for(let i=0;i<ranges.length;i++){
      if(ranges.start(i)<=current && current<=ranges.end(i)){end=ranges.end(i);break}
    }
    bar.style.setProperty('--buffered',Math.min(100,100*end/bar.max)+'%')
    if(document.body.dataset.finish!=='1' && validated && left>=0 && !notice.textContent){
      const finish=new Date(Date.now()+1000*left/(video.playbackRate||1))
      const label='termina a las '+String(finish.getHours()).padStart(2,'0')+':'+String(finish.getMinutes()).padStart(2,'0')
      if(notice.dataset.finish!==label)notice.dataset.finish=label
    }else if(notice.dataset.finish)delete notice.dataset.finish
  }
  function show(text){
    clearTimeout(hide)
    output.hidden=false
    layer.style.cursor=''
    buttons.forEach((b,i)=>b.classList.toggle('selected',cursor===i))
    gain.classList.toggle('editing',editing)
    icon(buttons[index(13)],failed?'reintentar':!wanted?'continuar':'pausar',failed||!wanted?playIcon:pauseIcon)
    if(seekingTo!==null)text='ir a '+stamp(seekingTo)
    if(parked && wanted)text='sin conexión · se reanudará al volver la red'
    else if(retry)text='reconectando · '+attempts+' de 3'
    else if(holding)text='cargando…'
    setText(notice,failed?'no se pudo cargar. ok para reintentar · atrás para volver':text||'')
    draw()
    lastActivity=performance.now()
    if(!dragging&&!failed&&!video.paused&&video.readyState>=2&&!stats?.waiting)hide=setTimeout(hideControls,hideDelay())
  }
  function hideControls(){
    if(!film || dragging || failed || video.paused || video.readyState<2)return
    const delay=hideDelay()-(performance.now()-lastActivity)
    if(delay>1){
      hide=setTimeout(hideControls,delay)
      return
    }
    output.hidden=true
    cursor=-1
    editing=false
    layer.style.cursor='none'
  }
  bar.oninput=()=>{clearTimeout(hide);dragging=true;draw()}
  bar.onchange=()=>{
    const seconds=Number(bar.value)
    dragging=false
    if(!bar.disabled)seek(seconds)
    show()
  }
  bar.onpointercancel=()=>{dragging=false;show()}

  gain.oninput=()=>show(volume(0,Number(gain.value)))
  for(const slider of [bar,gain]){
    slider.onpointerdown=()=>{cursor=-1;editing=false;clearTimeout(hide)}
    slider.onpointerup=()=>{slider.blur();if(!dragging)show()}
  }
  layer.onpointermove=()=>{
    if(!film || dragging || video.readyState<2)return
    if(!idle.hidden)pauseArt()
    if(output.hidden)show()
    else lastActivity=performance.now()
  }
  layer.onclick=e=>{if(e.target===layer){cursor=-1;editing=false;key(13)}}
  video.onvolumechange=syncSound
  function persist(){
    const time=heldKey?video.currentTime:checkpoint()
    if(!film || time<5 || (!knownDuration && (position || failed)))return
    const seconds=knownDuration?resume(time,knownDuration):Math.floor(time)
    if(seconds===lastSaved)return
    if(save(film.id,{time:seconds,date:Date.now()})!==false)lastSaved=seconds
  }
  function checkpoint(){
    if(seekingTo!==null)return seekingTo
    if(reload || (!validated && position))return position
    if(!video.readyState || video.error){
      return validated && video.currentTime>0 && Number.isFinite(video.currentTime)?video.currentTime:position
    }
    return Number.isFinite(video.currentTime)?video.currentTime:position
  }
  function cancelSeek(){
    heldKey=0
    clearTimeout(seekTimer)
    seekTimer=seekingTo=null
  }
  function commitSeek(){
    heldKey=0
    seekTimer=null
    if(!film || seekingTo===null)return
    seekSince=lastAdvance=performance.now()
    if(Math.abs(video.currentTime-seekingTo)<.05 && !video.seeking){
      return finishSeek()
    }
    try{video.currentTime=seekingTo}
    catch{fail(true)}
  }
  function releaseKey(code){
    if(!heldKey || code!==heldKey)return
    heldKey=0
    clearTimeout(seekTimer)
    seekTimer=setTimeout(commitSeek,100)
  }
  function seek(seconds,previewKey=0){
    if(!wanted)pauseArt()
    frames.reset()
    cancelSeek()
    position=Math.max(0,Math.min(knownDuration,seconds))
    if(!validated || reload || video.error)return
    if(!tv){
      try{video.currentTime=position}catch{return fail(true)}
      lastAdvance=performance.now()
      if(holding)run()
      return
    }
    seekingTo=position
    holding=0
    if(previewKey){
      heldKey=previewKey
      lastStep=performance.now()
      // Algunos mandos pierden keyup al salir de la ventana.
      seekTimer=setTimeout(commitSeek,750)
      return
    }
    // Agrupar pulsaciones, con menos espera si el destino ya está en memoria.
    const ranges=video.buffered
    let delay=300
    for(let i=0;i<ranges.length;i++){
      if(ranges.start(i)<=position && position<ranges.end(i)){
        delay=160
        break
      }
    }
    seekTimer=setTimeout(commitSeek,delay)
  }
  function finishSeek(){
    if(seekTimer || seekingTo===null || video.seeking || !film)return
    if(Math.abs(video.currentTime-seekingTo)>2)return
    cancelSeek()
    sampled=position=video.currentTime
    lastAdvance=performance.now()
    if(wanted && video.paused && !document.hidden)run()
    show()
  }
  video.onseeked=finishSeek
  function park(){
    position=checkpoint()
    cancelSeek()
    clearTimeout(retry)
    retry=null
    screenSaver(true)
    parked=reload=true
    persist()
    holding=0
    generation++
    video.pause()
    show()
  }
  function restore(){
    if(parked && film && wanted && !document.hidden && navigator.onLine!==false)
      open(film,position,backup,true)
  }
  window.addEventListener('online',restore)
  window.addEventListener('offline',()=>{
    // Dejar que se consuma el vídeo ya descargado.
    if(film && retry)park()
  })
  function fail(transient=false, seconds=checkpoint()) {
    if(!film || failed || retry || parked)return
    position=seconds
    cancelSeek()
    reload=true
    holding=0
    persist()
    if(wanted && navigator.onLine===false)return park()
    if(wanted && video!==html){
      fallbackUsed=true
      return open(film,seconds,backup,true)
    }
    if(wanted && film.fallback && !backup){
      return open(film,seconds,true,true)
    }
    if(transient && wanted && attempts<3){
      generation++
      const delay=[600,1600,3500][attempts++]
      video.pause()
      const token=generation
      retry=setTimeout(()=>{
        if(token!==generation || !wanted || !film)return
        if(navigator.onLine===false)return park()
        open(film,position,backup,true)
      },delay)
      show()
      return
    }
    clearIdle()
    screenSaver(true)
    wanted=false
    failed=true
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
    if(!film || failed || !wanted || retry || parked)return
    if(seekingTo!==null)return
    if(validated && stats?.first!=null && !stats.waiting && !video.seeking){
      stats.waiting=true
      stats.stalls++
    }
    if(video!==html)return navigator.onLine===false?park():show('cargando…')
    if(navigator.onLine===false && !video.seeking && ahead()<.1)return park()
    if(!holding && video.currentTime!==heldAt && video.currentTime>0 && !video.seeking && !video.paused &&
       video.duration-video.currentTime>4 && ahead()<1){
      stable=0
      stalls=Math.min(3,stalls+1)
      heldAt=video.currentTime
      holding=performance.now()
      video.pause()
    }
    show('cargando…')
  }
  function presentedFrames(){
    try{
      const stats=video.getVideoPlaybackQuality?.()
      if(stats)return stats.totalVideoFrames-stats.droppedVideoFrames
      return video.webkitDecodedFrameCount
    }catch{return undefined}
  }
  video.onprogress=()=>{
    if(!film || !wanted || reload)return
    lastData=performance.now()
    if(video!==html && !output.hidden && seekingTo===null && video.bufferPercent!=null)
      setText(notice,'cargando · '+video.bufferPercent+' %')
  }
  video.onseeking=()=>frames.reset()
  // Algunos televisores dejan de avanzar sin emitir waiting ni error.
  setInterval(()=>{
    if(!film || failed || retry || document.hidden || video.ended)return
    if(!wanted){
      // Si se pierde seeked en pausa, confirmar sin arrancar el vídeo.
      if(seekingTo!==null && !seekTimer){
        finishSeek()
        if(seekingTo!==null && performance.now()-seekSince>15000){
          cancelSeek()
          reload=true
          show('salto pendiente · ok para reanudar')
        }
      }
      return
    }
    if(parked)return restore()
    const now=performance.now()
    if(video!==html && seekingTo===null)video.syncClock(now)
    // Tizen puede omitir loadedmetadata o espaciar los timeupdate.
    if(!validated && video.readyState && Number.isFinite(video.duration) && video.duration>0){
      if(seekStart()===false)return
    }
    if(!output.hidden && !dragging && now-lastDraw>=450)draw()
    if(seekingTo!==null){
      if(!seekTimer){
        finishSeek()
        if(seekingTo!==null && now-seekSince>(now-lastData<2000?15000:7000))fail(true)
      }
      return
    }
    if(holding){
      const target=Math.min(knownDuration?knownDuration-video.currentTime:Infinity,2+2*stalls)
      const buffered=ahead()
      if(buffered>=target || now-holding>=target*1500)run()
      else if(buffered<.1 && navigator.onLine===false)park()
      return
    }
    if(validated && !video.paused && !video.seeking && video.readyState>=2){
      const visible=frames.sample(presentedFrames(),video.currentTime)
      if(visible!==undefined && !frameRetry){
        frameRetry=true
        return fail(true,visible)
      }
    }else frames.reset()
    if(video.currentTime!==sampled){
      if(video.currentTime>sampled && !video.seeking)stable+=Math.min(1,video.currentTime-sampled)
      if(stable>=20){
        attempts=stalls=stable=0
        rescued=false
        frameRetry=false
      }
      sampled=video.currentTime
      if(validated && video.readyState && !reload)position=sampled
      lastAdvance=now
    }else{
      // Una pausa del motor o un hueco pequeño no requieren otra descarga.
      if(!rescued && validated && video===html && !video.seeking && !dragging && !reload &&
          now-lastAdvance>2400 && knownDuration-sampled>2){
        const gap=nextBuffered(video.buffered,sampled)
        if(gap!==null || (video.paused && ahead()>.5)){
          rescued=true
          stats.rescues++
          if(gap!==null)seek(gap)
          else run()
          return
        }
      }
      const limit=video.readyState || video.seeking?10000:22000
      const receiving=now-lastData<2500 && ahead()<1
      if(now-lastAdvance>limit && (!receiving || now-lastAdvance>limit*2))fail(true)
    }
  },500)
  function pause(){
    generation++
    pauseArt()
    wanted=false
    holding=0
    clearTimeout(retry)
    retry=null
    video.pause()
    persist()
    show()
  }
  function seekStart() {
    if(!film || retry || parked || reload || failed || !video.readyState || video.error)return
    const duration=video.duration
    if(!Number.isFinite(duration) || duration<=0)return
    if(validated){
      if(plausibleDuration(film.minutes,duration))knownDuration=duration
      return
    }
    if(!plausibleDuration(film.minutes,duration)){
      fail()
      return false
    }
    validated=true
    knownDuration=duration
    if(video.playbackRate!==speeds[speed]){
      try{video.playbackRate=speeds[speed]}catch{
        speed=0
        icon(buttons[index(SPEED)],'velocidad 1×','1×')
      }
    }
    if(position>=knownDuration)position=0
    if(position && tv){
      seekingTo=position
      commitSeek()
    }else if(position){
      try{video.currentTime=position}catch{fail(true);return false}
    }
    lastAdvance=performance.now()
  }
  function run() {
    clearIdle()
    screenSaver(false)
    wanted=true
    holding=0
    frames.reset()
    lastAdvance=performance.now()
    if(seekingTo!==null)seekSince=lastAdvance
    const current=++generation
    let promise
    try{promise=video.play()}catch{mediaFailure();return}
    if(promise) promise.catch(error=>{
      if(current===generation && wanted && !holding && error?.name!=='AbortError')mediaFailure()
    })
  }
  function open(item, seconds, useBackup=false, reconnect=false) {
    releaseNative()
    if(!reconnect){
      // Ajustar la reserva de la siguiente película según los cortes de la sesión.
      if(stats?.stalls)resumeBuffer=Math.min(14,resumeBuffer+2)
      else if(stats?.first!=null && performance.now()-stats.start>120000)resumeBuffer=Math.max(6,resumeBuffer-2)
      fallbackUsed=false
      stats={start:performance.now(),first:null,rescues:0,stalls:0,waiting:false,reloads:0,engine:'web'}
    }else stats.reloads++
    clearTimeout(retry)
    retry=null
    cancelSeek()
    rescued=false
    heldAt=-1
    holding=stable=sampled=0
    validated=false
    lastData=-Infinity
    if(!reconnect){
      lastSaved=null
      attempts=stalls=knownDuration=0
      frameRetry=false
    }
    parked=reload=false
    backup=useBackup
    wanted=true
    video.preload='auto'
    clearTimeout(warm)
    generation++
    cursor=-1
    film=item
    for(const key of [412,417]){
      const i=index(key),seconds=jumpSeconds()
      icon(buttons[i],controls[i][1].replace('15',seconds),controls[i][2].replace('>15<','>'+seconds+'<'))
    }
    dragging=editing=false
    layer.querySelector('#now').textContent=item.title
    syncSound()
    position=seconds||0
    document.body.classList.add('playing')
    layer.hidden=false
    const refresh=reconnect || failed || video.error || video.ended
    failed=false
    try {
      const url=streamURL(backup?item.fallback:item.url)
      const native=preferNative && available() && !fallbackUsed && speed===0
      stats.engine=native?'avplay':'web'
      if(native)startNative(url)
      else if(refresh || video.src!==url) video.src=url
      else if(video.readyState && seekStart()===false)return
      show('cargando…')
      run()
    } catch { fail() }
  }
  function close() {
    clearIdle()
    screenSaver(true)
    persist()
    cancelSeek()
    clearTimeout(retry)
    retry=null
    wanted=false
    generation++
    clearTimeout(hide)
    film=null
    document.body.classList.remove('playing')
    layer.hidden=true
    releaseNative()
    video.pause()
    video.preload='metadata'
    video.removeAttribute('src')
    video.load()
    onClose()
  }
  function key(k,remote=false) {
    if(!idle.hidden)pauseArt()
    if([8,27,10009,413].includes(k)) return close()
    if(editing && (k===37||k===39))return show(volume(k-38))
    if(buttons[cursor]===gain && k===13){editing=!editing;return show()}
    if(k===40)cursor=cursor<0?index(13):cursor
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
    if(k===RESTART){
      if(!validated || reload || video.error || retry || parked)return show('esperando conexión')
      seek(0)
      lastSaved=0
      save(film.id,{time:0,date:Date.now()})
      cursor=-1
      if(!wanted)run()
      return show('desde el inicio')
    }
    if(k===SPEED){
      const next=(speed+1)%speeds.length
      if(video!==html && !wanted)return show('reanudá para cambiar la velocidad')
      if(video===html)try{video.playbackRate=speeds[next]}catch{return show('velocidad no disponible')}
      speed=next
      const label=String(speeds[speed]).replace('.',',')+'×'
      icon(buttons[index(SPEED)],'velocidad '+label,label)
      if(video!==html){
        fallbackUsed=true
        return open(film,checkpoint(),backup,true)
      }
      return show()
    }
    if([13,32,10252,415,19].includes(k)){
      if(k===19 || (wanted && k!==415)) pause()
      else if(reload || video.error || retry){
        wanted=true
        if(navigator.onLine===false)return park()
        open(film,checkpoint(),backup,true)
      }
      else run()
    }
    if(k===412)k=37
    if(k===417)k=39
    if((k===37 || k===39) && validated){
      const preview=tv && remote && !reload && !video.error
      if(preview && heldKey===k && performance.now()-lastStep<120)return
      const target=checkpoint()+(k===37?-1:1)*jumpSeconds()
      seek(Math.min(target,Math.max(0,knownDuration-1)),preview?k:0)
    }
    show()
  }
  video.onloadedmetadata=video.ondurationchange=()=>{
    if(seekStart()!==false && film && !output.hidden)draw()
  }
  video.onplaying=()=>{
    if(!film || failed || !wanted || holding || retry || parked || reload) return video.pause()
    if(!validated && seekStart()===false)return
    stats.waiting=false
    if(stats.first===null)stats.first=performance.now()-stats.start
    show()
  }
  video.onpause=()=>{
    if(!film || failed || wanted) return
    persist()
    show()
  }
  video.ontimeupdate=()=>{if(film&&!output.hidden&&!dragging && performance.now()-lastDraw>=200)draw()}
  video.onwaiting=waiting
  function mediaFailure(){
    if(!film || retry || failed || parked || reload)return
    // Un error en pausa no debe iniciar una carga ni perder el punto elegido.
    if(!wanted){
      if(video!==html)fallbackUsed=true
      position=checkpoint()
      cancelSeek()
      reload=true
      show('en pausa · ok para reconectar')
      return
    }
    const code=video.error?.code
    // Chromium también usa código 4 si se corta la primera petición.
    fail(code===2 || (code===3 && attempts===0) || (code===4 && (position>0 || attempts===0)))
  }
  video.onerror=()=>{if(video.error)mediaFailure()}
  video.onended=()=>{if(film && video.ended && !reload)close()}
  setInterval(()=>{if(wanted && !reload && !holding)persist()},5000)
  document.onvisibilitychange=()=>{
    if(!film)return
    if(document.hidden)pause()
    else if(!wanted){pauseArt();show()}
  }
  window.addEventListener('pagehide',()=>{persist();clearIdle();screenSaver(true)})
  window.addEventListener('pageshow',()=>{if(film && !wanted)show()})
  // Ignorar eventos residuales del elemento web mientras AVPlay está activo.
  for(const name of ['volumechange','seeked','progress','seeking','loadedmetadata','durationchange','playing','pause','timeupdate','waiting','error','ended']){
    const key='on'+name
    events[key]=html[key]
    html[key]=()=>{if(video===html)events[key]()}
  }
  return {open,key,releaseKey,available,jumpSeconds,
    nativeEnabled:()=>preferNative,
    toggleNative(){
      preferNative=!preferNative
      try{localStorage.setItem('sala.avplay',preferNative?'1':'0')}catch{}
      return preferNative
    },
    diagnostics(){
      if(!stats)return ''
      const start=stats.first===null?'sin inicio':(stats.first/1000).toFixed(1)+' s'
      return 'última sesión · '+stats.engine+' · inicio '+start+' · cortes '+stats.stalls+' · recuperaciones locales '+stats.rescues+' · recargas '+stats.reloads
    },
    prepare(item){
      clearTimeout(warm)
      if(film)return
      if(!item || (preferNative && available())){
        if(html.hasAttribute('src')){html.removeAttribute('src');html.load()}
        return
      }
      warm=setTimeout(()=>{
        if(film || document.hidden || navigator.onLine===false || !document.querySelector('#profiles').hidden ||
          !document.querySelector('#menu').hidden || !document.querySelector('#preferences').hidden)return
        try{
          const url=streamURL(item.url)
          if(html.src!==url){html.preload='metadata';html.src=url}
        }catch{}
      },tv?1400:900)
    }
  }
}

// Solo confiar en contadores que ya hayan demostrado que avanzan.
function frameMonitor(){
  let previous, lastTime, lastSample, confirmed=false
  function reset(){
    previous=lastTime=lastSample=undefined
    confirmed=false
  }
  function sample(frames,time){
    if(!Number.isFinite(frames) || frames<0 || !Number.isFinite(time)){
      reset()
      return
    }
    if(previous===undefined || frames<previous || time<lastSample || time-lastSample>2){
      confirmed=false
      lastTime=time
    }else if(frames>previous){
      confirmed=true
      lastTime=time
    }
    previous=frames
    lastSample=time
    if(confirmed && time-lastTime>=12)return lastTime
  }
  return {sample,reset}
}
function nextBuffered(ranges,time){
  for(let i=0;i<ranges.length;i++){
    if(ranges.end(i)<=time+.04)continue
    const gap=ranges.start(i)-time
    if(gap>0 && gap<=.4 && ranges.end(i)-ranges.start(i)>=1)return ranges.start(i)+.02
    break
  }
  return null
}
if(typeof module!=='undefined')module.exports={frameMonitor,nextBuffered}
