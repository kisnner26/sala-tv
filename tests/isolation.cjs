const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')

;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const fixtures=[
      ['html',{contentType:'text/html',body:'<script>window.open("https://example.org");top.location="https://example.org"</script>'}],
      ['redirect',{status:302,headers:{Location:'https://example.org/ad.mp4'}}]
    ]
    for(const path of process.argv.slice(2)){
      fixtures.push([path,{contentType:path.endsWith('.mp4')?'video/mp4':'text/html',body:fs.readFileSync(path)}])
    }
    for(const [name,response] of fixtures){
      const ctx=await browser.newContext()
      const page=await ctx.newPage()
      const unexpected=[]
      let intercepted=0
      ctx.on('page',()=>unexpected.push('popup'))
      await ctx.route('**/*',route=>{
        const url=new URL(route.request().url())
        if(url.protocol==='file:')return route.continue()
        if(url.origin==='https://archive.org' && route.request().resourceType()==='media'){
          intercepted++
          return route.fulfill(response)
        }
        unexpected.push(url.origin)
        return route.abort()
      })
      const home=pathToFileURL(process.cwd()+'/app/index.html').href
      await page.goto(home)
  await page.fill('#profiles input[type=text]','casa')
  await page.click('#profiles .primary')
  await page.waitForSelector('#profiles',{state:'hidden'})
      const frame=page.locator('aside iframe')
      assert.equal(await frame.getAttribute('sandbox'),'allow-same-origin')
      await page.locator('[data-tab="5"]').click()
      await page.keyboard.type('casa de orates')
      await page.locator('#play').click()
      await page.getByText(/ok para reintentar/).waitFor({timeout:8000})
      assert.ok(intercepted>=2)
      assert.equal(page.url(),home)
      assert.deepEqual(unexpected,[])
      assert.ok(await frame.evaluate(el=>el.contentDocument.querySelector('video').paused))
      await page.keyboard.press('Escape')
      await ctx.close()
      console.log(name,'rechazado')
    }
  }finally{await browser.close()}
})()
