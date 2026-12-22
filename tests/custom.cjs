const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720},userAgent:'Mozilla/5.0 (SMART-TV; Linux; Tizen 8.0)'})
    p.setDefaultTimeout(5000)
    const key=k=>p.keyboard.press(k)
    const snap=async name=>{
      if(process.env.CAPTURE)await p.screenshot({path:name+'.jpg',animations:'disabled'})
    }
    await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await p.fill('#profiles input[type=text]','cine en casa')
    await p.click('[aria-label=iniciales]')
    await p.click('.portrait button')
    await snap('perfil')
    await p.click('#profiles .primary')
    assert.ok(await p.locator('.card').count()<=56)
    await p.click('#style')
    await key('ArrowUp')
    await key('ArrowRight')
    await key('ArrowDown')
    await snap('personalizar')
    for(let i=0;i<6;i++){
      await key('ArrowRight')
      await key('ArrowDown')
    }
    await p.click('#lookTabs button:last-child')
    for(let i=0;i<5;i++){
      await key('ArrowRight')
      await key('ArrowDown')
    }
    await key('Enter')
    await p.reload()
    await p.waitForSelector('body.grid')
    assert.equal(await p.textContent('#people .initials'),'ce')
    assert.equal(await p.getAttribute('#people .avatar','data-shape'),'1')
    assert.equal(await p.evaluate(()=>playback.jumpSeconds()),5)
    assert.equal(await p.getAttribute('body','data-efficiency'),'1')
    assert.equal(await p.locator('#backdrop').evaluate(el=>getComputedStyle(el).backgroundImage),'none')
    const count=await p.evaluate(()=>{
      let max=0
      for(let i=0;i<list.length;i+=5){
        focusMovie(i)
        max=Math.max(max,rail.childElementCount)
      }
      return max
    })
    assert.ok(count<=56)
    console.log('máximo de tarjetas en navegador tv',count)
    await p.click('#style')
    await p.click('#lookDefault')
    await key('Escape')
    assert.equal(await p.getAttribute('body','data-efficiency'),'1')
  }finally{await browser.close()}
})()
