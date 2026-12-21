// Una instancia por apertura. AVPlay usa milisegundos y no admite saltos simultáneos.
function nativeMedia(api,events,bufferSeconds){
  let closed=false, ready=false, running=false, requested=false
  let time=0, pending=null, timeout, lastClock=0
  const media={
    duration:NaN, readyState:0, seeking:false, ended:false, error:null,
    volume:1, muted:false, playbackRate:1, buffered:{length:0},
    get paused(){return !requested},
    get currentTime(){return time},
    set currentTime(seconds){
      pending=Math.round(seconds*1000)
      reconcile()
    },
    syncClock(now){
      if(!ready || !running || closed || media.error || media.seeking || now-lastClock<1500)return
      lastClock=now
      try{recordTime(api.getCurrentTime(),now)}catch{}
    },
    play(){requested=true;reconcile()},
    pause(){requested=false;reconcile()},
    dispose(){
      if(closed)return
      closed=true
      clearTimeout(timeout)
      try{api.stop()}catch{}
      try{api.close()}catch{}
    },
    start(url){
      api.open(url)
      api.setDisplayRect(0,0,1920,1080)
      try{api.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX')}catch{}
      try{
        api.setBufferingParam('PLAYER_BUFFER_FOR_PLAY','PLAYER_BUFFER_SIZE_IN_SECOND',4)
        api.setBufferingParam('PLAYER_BUFFER_FOR_RESUME','PLAYER_BUFFER_SIZE_IN_SECOND',bufferSeconds)
      }catch{}
      api.setListener({
        onerror:fail,
        onbufferingstart(){
          media.bufferPercent=0
          if(ready && !media.seeking)emit('waiting')
        },
        onbufferingprogress(percent){
          if(Number.isFinite(percent))media.bufferPercent=Math.max(0,Math.min(100,Math.floor(percent)))
          emit('progress')
        },
        onbufferingcomplete(){
          media.bufferPercent=null
          if(running && !media.seeking)emit('playing')
        },
        oncurrentplaytime(ms){
          recordTime(ms,performance.now())
        },
        onstreamcompleted(){
          if(!ready || closed || media.seeking)return
          media.ended=true
          time=media.duration
          emit('ended')
        }
      })
      timeout=setTimeout(fail,18000)
      api.prepareAsync(()=>{
        if(closed || media.error)return
        clearTimeout(timeout)
        try{
          media.duration=api.getDuration()/1000
          if(!Number.isFinite(media.duration) || media.duration<=0)return fail()
          media.readyState=3
          ready=true
          emit('loadedmetadata')
          reconcile()
        }catch{fail()}
      },fail)
    }
  }
  function recordTime(ms,now){
    if(!ready || closed || media.error || media.seeking || !Number.isFinite(ms))return
    // Los retrocesos válidos se aplican en el callback del salto.
    if(ms<=time*1000 || ms>media.duration*1000)return
    time=ms/1000
    lastClock=now
    emit('timeupdate')
  }
  function emit(name){
    if(!closed)events['on'+name]?.()
  }
  function fail(){
    if(closed || media.error)return
    clearTimeout(timeout)
    media.error={code:3}
    // Dejar terminar la llamada nativa antes de liberar el decodificador.
    setTimeout(()=>emit('error'),0)
  }
  function reconcile(){
    if(closed || !ready || media.seeking || media.error)return
    try{
      if(pending!==null){
        const target=pending
        pending=null
        media.seeking=true
        emit('seeking')
        timeout=setTimeout(fail,12000)
        api.seekTo(target,()=>{
          if(closed || media.error)return
          clearTimeout(timeout)
          media.seeking=false
          if(pending!==null)return reconcile()
          time=target/1000
          lastClock=performance.now()
          emit('seeked')
          reconcile()
        },fail)
      }else if(requested!==running){
        running=requested
        if(running)api.play()
        else api.pause()
        emit(running?'playing':'pause')
      }
    }catch{fail()}
  }
  return media
}
if(typeof module!=='undefined')module.exports=nativeMedia
