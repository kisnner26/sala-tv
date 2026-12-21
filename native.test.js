const test=require('node:test')
const assert=require('node:assert/strict')
const nativeMedia=require('./app/native')
function setup(){
  const log=[]
  const api={
    open(){},setDisplayRect(){},setListener(l){this.events=l},
    prepareAsync(done){this.ready=done},getDuration(){return 123000},
    seekTo(ms,done){log.push(ms);this.done=done},
    play(){log.push('play')},pause(){log.push('pause')},stop(){},close(){log.push('close')}
  }
  const media=nativeMedia(api,{onended:()=>log.push('end'),onerror:()=>log.push('error')},8)
  media.start('movie')
  media.play()
  return {api,media,log}
}
test('avplay agrupa saltos pendientes y respeta pausa durante el salto',()=>{
  const {api,media,log}=setup()
  api.ready()
  media.currentTime=12
  media.currentTime=18
  media.currentTime=24
  media.pause()
  assert.deepEqual(log,['play',12000])
  api.done()
  api.done()
  assert.deepEqual(log,['play',12000,24000,'pause'])
  assert.equal(media.currentTime,24)
  assert.equal(media.duration,123)
  media.dispose()
})
test('avplay ignora respuestas de películas cerradas',()=>{
  const {api,media,log}=setup()
  media.dispose()
  api.ready()
  api.events.onstreamcompleted()
  api.events.onerror()
  assert.deepEqual(log,['close'])
})

test('avplay consulta el reloj solo al faltar eventos y descarta lecturas inválidas',()=>{
  const {api,media}=setup()
  api.ready()
  let queries=0
  api.getCurrentTime=()=>{queries++;return 44000}
  api.events.oncurrentplaytime(41000)
  const now=performance.now()
  media.syncClock(now+500)
  assert.equal(queries,0)
  media.syncClock(now+1800)
  assert.equal(media.currentTime,44)
  api.events.oncurrentplaytime(0)
  api.events.oncurrentplaytime(Infinity)
  api.events.oncurrentplaytime(9999999)
  assert.equal(media.currentTime,44)
  media.currentTime=12
  media.syncClock(now+5000)
  assert.equal(queries,1)
  api.done()
  assert.equal(media.currentTime,12)
  media.pause()
  media.syncClock(now+9000)
  assert.equal(queries,1)
  media.dispose()
})
