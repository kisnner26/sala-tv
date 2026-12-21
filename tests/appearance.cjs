const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1280,height:720}})
    p.setDefaultTimeout(5000)
    const press=key=>p.keyboard.press(key)
    const setting=key=>p.getAttribute('body','data-'+key)
    await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await p.fill('#profiles input[type=text]','cine')
    await p.click('#profiles .primary')
    await p.click('#style')
    if(process.env.CAPTURE)await p.screenshot({path:'personalizar.jpg',animations:'disabled'})
    await press('ArrowLeft')
    assert.equal(await setting('glass'),'2')
    await press('Escape')
    assert.equal(await setting('glass'),'0')
    await press('Enter')
    for(const key of ['glass','scene','reading','covers','motion','clock']){
      await press('ArrowRight')
      assert.equal(await setting(key),'1')
      await press('ArrowDown')
    }
    await press('Enter')
    await p.reload()
    await p.waitForSelector('body[data-reading="1"]')
    assert.equal(await p.isVisible('time'),false)
    assert.equal(await p.locator('.card span').first().evaluate(el=>getComputedStyle(el).opacity),'0')
    await p.evaluate(()=>{
      Object.assign(films[0],{title:'una película con un título bastante largo sobre la vida en otros planetas',subtitled:films[1].url,plot:films[0].plot.repeat(5)})
      saved[films[0].id]={time:210}
    })
    await p.click('#more')
    assert.deepEqual(await p.locator('.panel').boundingBox(),{x:0,y:0,width:1280,height:720})
    assert.equal(await p.isVisible('#finish'),false)
    assert.ok(await p.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      return rect('.copy').top>=rect('.filmBar').bottom && rect('#dismiss').right<=innerWidth &&
        rect('.copy').bottom<rect('#choices').top && rect('#choices').width>=document.querySelector('#choices').scrollWidth-1
    }))
    await press('ArrowDown')
    assert.ok(await p.locator('#plot').evaluate(el=>el.scrollTop>0))
    await press('Escape')
    await p.click('#style')
    await p.click('#lookDefault')
    await p.click('#lookSave')
    await p.reload()
    await p.waitForSelector('body[data-reading="0"]')
    assert.equal(await p.isVisible('time'),true)
  }finally{await browser.close()}
})()
