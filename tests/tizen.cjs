const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1920,height:1080}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      window.tizen={tvinputdevice:{registerKey(){}}}
      window.saver=[]
      window.webapis={appcommon:{setScreenSaver:value=>saver.push(value)}}
    })
    await p.goto(pathToFileURL(process.cwd()+'/app/index.html').href)
    await p.fill('#profiles input[type=text]','sala')
    await p.click('#profiles .primary')
    await p.waitForSelector('#profiles',{state:'hidden'})
    for(const tab of [0,4,7]){
      await p.click('[data-tab="'+tab+'"]')
      const total=await p.evaluate(()=>list.length)
      const reused=await p.evaluate(()=>{
        mountRows(50)
        const pool=new Set(rail.children)
        for(let i=55;i<400;i+=5)mountRows(i)
        const count=Array.from(rail.children).filter(card=>pool.has(card)).length
        focusMovie(0)
        return count
      })
      assert.ok(reused>=54)

      for(let i=5;i<total;i+=5)await p.keyboard.press('ArrowDown')
      await p.evaluate(()=>focusMovie(list.length-1))
      await p.waitForTimeout(200)
      assert.equal(await p.locator('.card:focus').getAttribute('data-index'),String(total-1))
      assert.ok(await p.locator('.card').count()<=56)
      assert.ok(await p.locator('.card:focus').evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.height>0 && r.bottom<=innerHeight && r.top>=0
      }))
      await p.keyboard.press('Enter')
      assert.equal(await p.textContent('#filmTitle'),await p.evaluate(()=>list.at(-1).title))
      await p.keyboard.press('Escape')
      await p.keyboard.press('ArrowUp')
      assert.equal(await p.locator('.card:focus').getAttribute('data-index'),String(total-6))
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})()
