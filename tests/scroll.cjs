const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1680,height:998}})
    await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await p.fill('#profiles input[type=text]','casa')
    await p.click('#profiles .primary')
    await p.waitForSelector('#profiles',{state:'hidden'})
    const total=await p.evaluate(()=>films.length)
    for(const area of ['main','#rail']){
      if(area==='#rail')await p.click('[data-tab="4"]')
      assert.equal(await p.locator('.card').count(),total)
      await p.mouse.move(850,600)
      await p.mouse.wheel(0,1000000)
      await p.locator('.card').last().waitFor()
      await p.waitForFunction(()=>document.querySelector('.card:last-child').getBoundingClientRect().bottom<=innerHeight)
      await p.evaluate(sel=>document.querySelector(sel).scrollTop=0,area)
      await p.locator('.card').first().focus()
      for(let i=5;i<total;i+=5)await p.keyboard.press('ArrowDown')
      for(let i=1;i<=(total-1)%5;i++)await p.keyboard.press('ArrowRight')
      assert.equal(await p.locator('.card:focus').getAttribute('data-index'),String(total-1))
      assert.ok(await p.locator('.card:last-child').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
      await p.keyboard.press('Escape')
    }
  }finally{await browser.close()}
})()
