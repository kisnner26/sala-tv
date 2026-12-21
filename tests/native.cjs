const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const file=require('node:path').join(require('node:os').tmpdir(),'sala-native-'+process.pid+'.mp4')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=black:s=160x90:r=5:d=240',
      '-c:v','libx264','-movflags','faststart','-g','5',file])
    const body=fs.readFileSync(file)
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      window.tizen={tvinputdevice:{registerKey(){}}}
      window.calls=[]
      window.webapis={avplay:{
        open(){calls.push('open')},
        setDisplayRect(){},setBufferingParam(){},setDisplayMethod(){},
        setListener(listener){this.listener=listener},
        getDuration(){return 240000},
        prepareAsync(done){setTimeout(done,20)},
        play(){calls.push('play')},pause(){calls.push('pause')},
        seekTo(ms,done){calls.push(ms);setTimeout(done,20)},
        stop(){calls.push('stop')},close(){calls.push('close')}
      }}
    })
    await page.route('https://archive.org/**',route=>{
      const offset=Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1]||0)
      return route.fulfill({status:206,contentType:'video/mp4',body:body.subarray(offset),
        headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+offset+'-'+(body.length-1)+'/'+body.length}})
    })
    await page.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await page.fill('#profiles input[type=text]','cine')
    await page.click('#profiles .primary')
    await page.click('#device')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    assert.match(await page.textContent('#engine'),/avplay/)
    await page.keyboard.press('Escape')
    await page.evaluate(()=>{films[0].minutes=films[1].minutes=4;playback.open(films[0],65)})
    await page.waitForFunction(()=>calls.includes('play'))
    assert.deepEqual(await page.evaluate(()=>calls),['open',65000,'play'])
    await page.evaluate(()=>{
      const listener=webapis.avplay.listener
      listener.onbufferingstart()
      listener.onbufferingprogress(45)
    })
    assert.equal(await page.textContent('#notice'),'cargando · 45 %')
    await page.evaluate(()=>{
      webapis.avplay.listener.onbufferingcomplete()
      webapis.avplay.getCurrentTime=()=>70000
    })
    await page.waitForFunction(()=>document.querySelector('#elapsed').textContent==='1:10')
    assert.equal(await page.evaluate(()=>calls.filter(c=>c==='open').length),1)
    await page.keyboard.press('Enter')
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(375)
    assert.equal(await page.textContent('#elapsed'),'1:25')
    assert.ok(!await page.evaluate(()=>calls.includes(85000)))
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(150)
    await page.keyboard.down('ArrowLeft')
    await page.keyboard.up('ArrowLeft')
    await page.keyboard.up('ArrowRight')
    await page.waitForFunction(()=>calls.includes(85000))
    assert.deepEqual(await page.evaluate(()=>calls.filter(Number.isFinite)),[65000,85000])
    await page.waitForTimeout(100)
    assert.equal(await page.textContent('#elapsed'),'1:25')
    await page.keyboard.press('Enter')
    await page.evaluate(()=>webapis.avplay.listener.onerror())
    await page.waitForFunction(()=>calls.includes('close'))
    assert.equal(await page.locator('aside object').count(),0)
    assert.ok(await page.locator('aside iframe').isVisible())
    assert.match(await page.evaluate(()=>playback.diagnostics()),/web/)
    await page.waitForFunction(()=>{
      const v=document.querySelector('iframe').contentDocument.querySelector('video')
      return !v.paused && v.currentTime>85 && v.currentTime<90
    })
    await page.evaluate(()=>playback.key(10233))
    await page.waitForFunction(()=>calls.filter(x=>x==='open').length===2)
    assert.ok(await page.frameLocator('iframe').locator('video').evaluate(v=>v.paused && !v.src))
    await page.keyboard.press('Escape')
    // Salir durante una carga no debe revivir la película al completarse.
    await page.evaluate(()=>{
      webapis.avplay.prepareAsync=done=>{window.lateReady=done}
      playback.open(films[0],40)
    })
    await page.keyboard.press('Escape')
    const before=await page.evaluate(()=>calls.length)
    await page.evaluate(()=>{
      lateReady()
      webapis.avplay.listener.onbufferingcomplete()
      webapis.avplay.listener.onerror()
    })
    assert.equal(await page.evaluate(()=>calls.length),before)
    assert.ok(await page.locator('aside').isHidden())
    assert.deepEqual(errors,[])
    console.log('avplay simulado, reanudación, pausa, salto y retorno al motor web correctos')
  }finally{if(fs.existsSync(file))fs.unlinkSync(file);await browser.close()}
})()
