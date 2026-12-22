const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const file=require('node:path').join(require('node:os').tmpdir(),'sala-recovery-'+process.pid+'.mp4')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=black:s=160x90:r=5:d=240',
      '-c:v','libx264','-movflags','faststart','-g','5',file])
    const body=fs.readFileSync(file)
    const page=await browser.newPage()
    let runs=0
    await page.route('https://archive.org/**',route=>{
      runs++
      if(runs===1)return route.abort()
      const offset=Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1]||0)
      return route.fulfill({status:206,contentType:'video/mp4',body:body.subarray(offset),
        headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+offset+'-'+(body.length-1)+'/'+body.length}})
    })
    await page.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await page.fill('#profiles input[type=text]','cine')
    await page.click('#profiles .primary')
    await page.evaluate(()=>{films[0].minutes=4;playback.open(films[0],80)})
    const video=page.frameLocator('aside iframe').locator('video')
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>80)
    assert.ok(runs>=2)
    // Simular reloj activo sin imágenes nuevas, manteniendo el mp4 real.
    const original=runs
    await video.evaluate(v=>{
      let count=0
      v.getVideoPlaybackQuality=()=>({totalVideoFrames:Math.min(++count,3),droppedVideoFrames:0})
      v.addEventListener('loadstart',()=>{delete v.getVideoPlaybackQuality},{once:true})
    })
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>90)
    await page.waitForFunction(()=>{
      const v=document.querySelector('iframe').contentDocument.querySelector('video')
      return v.currentTime>=80 && v.currentTime<86 && !v.paused && v.readyState>=2
    },null,{timeout:10000})
    assert.ok(runs>original)
    const context=page.context()
    const disconnect=async()=>{
      await context.setOffline(true)
      await video.evaluate(v=>{
        Object.defineProperty(v,'error',{configurable:true,value:{code:2}})
        v.dispatchEvent(new Event('error'))
        delete v.error
      })
      await page.locator('#notice').filter({hasText:/sin conexión/}).waitFor({timeout:2000})
    }
    const reconnect=async()=>{
      await context.setOffline(false)
      await page.waitForFunction(()=>navigator.onLine)
    }
    await disconnect()
    const offline=runs
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(1100)
    assert.equal(runs,offline)
    await reconnect()
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>=95,null,{timeout:4000})
    await disconnect()
    await page.keyboard.press('Enter')
    const stopped=runs
    await reconnect()
    await page.waitForTimeout(800)
    assert.equal(runs,stopped)
    assert.ok(await video.evaluate(v=>v.paused))
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>=96,null,{timeout:4000})
    const freezeAt=await video.evaluate(v=>v.currentTime)
    const before=runs
    await video.evaluate(v=>{
      v.playbackRate=0
      v.addEventListener('loadstart',()=>{v.playbackRate=1},{once:true})
    })
    await page.waitForFunction(t=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>t+1,freezeAt,{timeout:18000})
    assert.ok(runs>before)
    await page.keyboard.press('Enter')
    const paused=runs
    await video.evaluate(v=>v.dispatchEvent(new Event('waiting')))
    await page.waitForTimeout(12500)
    assert.equal(runs,paused)
    assert.ok(await video.evaluate(v=>v.paused))
    await page.keyboard.press('Enter')
    await disconnect()
    await page.keyboard.press('Escape')
    await reconnect()
    await page.waitForTimeout(800)
    assert.ok(await page.locator('aside').isHidden())
    assert.ok(await video.evaluate(v=>v.paused))
    // Una reconexión pendiente no debe reemplazar la película siguiente.
    await page.evaluate(()=>{
      films[1].minutes=4
      playback.open(films[0],40)
    })
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>=40)
    await video.evaluate(v=>{
      Object.defineProperty(v,'error',{configurable:true,value:{code:2}})
      v.dispatchEvent(new Event('error'))
      delete v.error
    })
    await page.evaluate(()=>playback.key(10233))
    await page.waitForTimeout(1200)
    assert.equal(await video.evaluate(v=>v.src),await page.evaluate(()=>streamURL(films[1].url)))
    assert.ok(await video.evaluate(v=>!v.paused && v.currentTime<10))
    await page.keyboard.press('Escape')
    // Un error de decodificación persistente no debe generar un bucle.
    await page.evaluate(()=>playback.open({...films[0],fallback:null},60))
    const playing=()=>page.waitForFunction(()=>{
      const v=document.querySelector('iframe').contentDocument.querySelector('video')
      return v.currentTime>=60 && v.readyState>=2 && !v.paused
    },null,{timeout:5000})
    const decoderError=()=>video.evaluate(v=>{
      Object.defineProperty(v,'error',{configurable:true,value:{code:3}})
      v.dispatchEvent(new Event('error'))
      delete v.error
    })
    await playing()
    const initial=runs
    await decoderError()
    await playing()
    assert.ok(runs>initial)
    const recovered=runs
    await decoderError()
    await page.getByText(/ok para reintentar/).waitFor({timeout:2000})
    await page.waitForTimeout(2000)
    assert.equal(runs,recovered)
    await page.keyboard.press('Enter')
    await playing()
    await page.keyboard.press('Escape')
    // La promesa de play puede rechazarse después de pausar.
    await video.evaluate(v=>{
      v.play=()=>new Promise((resolve,reject)=>{v.rejectPlay=reject})
    })
    await page.evaluate(()=>playback.open({...films[0],fallback:null},60))
    await page.keyboard.press('Enter')
    await video.evaluate(v=>{
      delete v.play
      v.rejectPlay(new Error('tardío'))
    })
    assert.equal(await page.locator('#transport .primaryPlay').getAttribute('aria-label'),'continuar')
    await page.keyboard.press('Enter')
    await playing()
    await page.keyboard.press('Enter')
    const stopTime=await video.evaluate(v=>v.currentTime)
    const pausedLoads=runs
    await decoderError()
    await page.waitForTimeout(800)
    assert.equal(runs,pausedLoads)
    assert.ok(await video.evaluate(v=>v.paused))
    assert.equal(await page.locator('#transport .primaryPlay').getAttribute('aria-label'),'continuar')
    await page.keyboard.press('Enter')
    await playing()
    assert.ok(await video.evaluate((v,t)=>Math.abs(v.currentTime-t)<2,stopTime))
    // Si el motor se pausa por su cuenta y conserva datos, no volver a descargar.
    const localLoads=runs
    const localTime=await video.evaluate(v=>{v.pause();return v.currentTime})
    await page.waitForFunction(t=>{
      const v=document.querySelector('iframe').contentDocument.querySelector('video')
      return !v.paused && v.currentTime>t+.2
    },localTime,{timeout:5500})
    assert.equal(runs,localLoads)
    assert.match(await page.evaluate(()=>playback.diagnostics()),/recuperaciones locales 1/)
    await page.keyboard.press('Escape')
    console.log('recuperación, pausa, cambio de película y límite del decodificador correctos')
  }finally{
    if(fs.existsSync(file))fs.unlinkSync(file)
    await browser.close()
  }
})()
