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
    const before=runs
    await video.evaluate(v=>{
      v.playbackRate=0
      v.addEventListener('loadstart',()=>{v.playbackRate=1},{once:true})
    })
    await page.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('video').currentTime>82,null,{timeout:18000})
    assert.ok(runs>before)
    await page.keyboard.press('Enter')
    const paused=runs
    await video.evaluate(v=>v.dispatchEvent(new Event('waiting')))
    await page.waitForTimeout(12500)
    assert.equal(runs,paused)
    assert.ok(await video.evaluate(v=>v.paused))
    await page.keyboard.press('Escape')
    console.log('recuperación y pausa correctas')
  }finally{
    if(fs.existsSync(file))fs.unlinkSync(file)
    await browser.close()
  }
})()
