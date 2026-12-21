const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const file=require('node:path').join(require('node:os').tmpdir(),'sala-seek-'+process.pid+'.mp4')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','color=black:s=160x90:r=5:d=240',
      '-c:v','libx264','-movflags','faststart','-g','5',file])
    const body=fs.readFileSync(file)
    const page=await browser.newPage()
    await page.addInitScript(()=>{
      window.tizen={tvinputdevice:{registerKey(){}}}
      window.saver=[]
      window.webapis={appcommon:{setScreenSaver:value=>saver.push(value)}}
    })
    await page.route('https://archive.org/**',route=>{
      const offset=Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1]||0)
      return route.fulfill({status:206,contentType:'video/mp4',body:body.subarray(offset),
        headers:{'Accept-Ranges':'bytes','Content-Range':'bytes '+offset+'-'+(body.length-1)+'/'+body.length}})
    })
    await page.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await page.fill('#profiles input[type=text]','cine')
    await page.click('#profiles .primary')
    const video=page.frameLocator('aside iframe').locator('video')
    // El televisor reproduce antes de entregar una duración finita.
    await video.evaluate(v=>{
      Object.defineProperty(v,'duration',{configurable:true,value:Infinity})
      v.ontimeupdate=null
    })
    await page.evaluate(()=>{films[0].minutes=5;playback.open(films[0])})
    await page.waitForFunction(()=>document.querySelector('#elapsed').textContent==='0:01',null,{timeout:5000})
    assert.match(await page.textContent('#remaining'),/^≈ −4:5/)
    assert.ok(await page.locator('#timeline').isDisabled())
    await video.evaluate(v=>{delete v.duration})
    await page.waitForFunction(()=>document.querySelector('#timeline').max==='240',null,{timeout:3000})
    assert.match(await page.textContent('#remaining'),/^−3:5/)
    assert.ok(await page.locator('#timeline').isEnabled())
    await page.keyboard.press('Escape')
    await page.evaluate(()=>{films[0].minutes=4;playback.open(films[0],80)})
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>80)
    await video.evaluate(v=>{
      v.currentTime=90
      v.dispatchEvent(new Event('durationchange'))
    })
    assert.ok(await video.evaluate(v=>v.currentTime>=90))
    await page.clock.install()
    const writes=await page.evaluate(()=>{
      const hud=document.querySelector('#controls')
      const changes=new MutationObserver(()=>{})
      changes.observe(hud,{attributes:true,childList:true,subtree:true})
      for(let n=0;n<250;n++)hud.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:n}))
      return changes.takeRecords().length
    })
    console.log('mutaciones del hud en 250 movimientos:',writes)
    assert.ok(writes<10)
    await page.keyboard.press('Enter')
    await page.clock.fastForward(21000)
    assert.ok(await page.locator('#pauseArt').isVisible())
    assert.equal(await page.evaluate(()=>saver.at(-1)),0)
    await page.clock.fastForward(900000)
    assert.equal(await page.evaluate(()=>saver.at(-1)),1)
    const start=await page.evaluate(()=>{const v=document.querySelector("iframe").contentDocument.querySelector("video")
      v.jumps=0
      v.addEventListener('seeking',()=>v.jumps++)
      return v.currentTime
    })
    await page.evaluate(()=>{playback.key(39);playback.key(37)})
    await page.waitForTimeout(600)
    assert.equal(await video.evaluate(v=>v.jumps),0)
    assert.equal(await page.textContent('#notice'),'')
    await video.evaluate(v=>{v.onseeked=null})
    await page.evaluate(()=>{for(const k of [39,39,39,37])playback.key(k)})
    await page.waitForTimeout(1100)
    assert.equal(await page.textContent('#notice'),'')
    assert.ok(await page.locator('#pauseArt').isHidden())
    assert.equal(await video.evaluate(v=>v.jumps),1)
    assert.ok(await video.evaluate((v,t)=>v.paused && Math.abs(v.currentTime-t-30)<1,start))
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(1100)
    assert.ok(await video.evaluate((v,t)=>!v.paused && Math.abs(v.currentTime-t-15)<3,start))
    await page.keyboard.press('ArrowRight')
    await page.locator('[aria-label="velocidad 1×"]').click()
    assert.equal(await video.evaluate(v=>v.playbackRate),1.25)
    await page.keyboard.press('Enter')
    for(const key of ['ArrowDown','ArrowLeft','ArrowLeft','ArrowLeft','ArrowLeft','Enter'])
      await page.keyboard.press(key)
    await page.waitForTimeout(1100)
    assert.ok(await video.evaluate(v=>!v.paused && v.currentTime<3))
    assert.match(await page.locator('#notice').getAttribute('data-finish'),/termina a las/)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    assert.ok(await video.evaluate(v=>v.paused && !v.src))
    console.log('saltos agrupados, pausa y salida correctos')
  }finally{
    if(fs.existsSync(file))fs.unlinkSync(file)
    await browser.close()
  }
})()
