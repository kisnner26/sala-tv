const {selectFilms, resume} = require('./app/library')
const assert = require('node:assert/strict')
const films = [{id:1},{id:2},{id:3}]
const saved = {1:{time:20,date:1,favorite:true},3:{time:10,date:2}}
assert.deepEqual(selectFilms(films,saved,1),[films[2],films[0]])
assert.deepEqual(selectFilms(films,saved,2),[films[0]])
assert.deepEqual([2,15.9,99].map(t=>resume(t,100)),[0,15,0])
const {browse,streamURL} = require('./app/library')
const items = [
  {id:1,title:'árbol',genres:['drama'],minutes:90,year:2000},
  {id:2,title:'luz',genres:['drama','acción'],minutes:92,year:1990}
]
assert.deepEqual(browse(items,saved,0,{query:'ARBOL',duration:1}),[items[0]])
assert.deepEqual(browse(items,saved,0,{genre:'acción',unseen:true}),[items[1]])
assert.deepEqual(browse(items,saved,3),[items[0]])
assert.deepEqual(browse(items,saved,0,{order:2}),items)
for(const url of ['https://archive.org.evil/download/a/b.mp4','https://archive.org/embed/a','http://archive.org/download/a/b.mp4','javascript:alert(1)'])
  assert.throws(()=>streamURL(url))
const fs = require('node:fs')
const catalog = JSON.parse(fs.readFileSync('app/catalog.js','utf8').split(' = ')[1])
assert.equal(new Set(catalog.map(f=>f.id)).size,catalog.length)
for(const f of catalog){
  assert.ok(f.genres.length && f.minutes>0 && f.title)
  assert.ok(fs.existsSync('app/'+(f.art||'art/'+f.id+'.jpg')))
  streamURL(f.url)
  if(f.subtitled){streamURL(f.subtitled);assert.notEqual(f.subtitled,f.url)}
  if(f.fallback)streamURL(f.fallback)
}
const {recommend}=require('./app/library')
const sample=['acción','romance','terror','acción','romance'].map((g,i)=>({id:i,genres:[g],minutes:100,year:2020}))
const wish=[{id:'x',genres:['terror']}]
assert.equal(recommend(sample,wish,{x:{wish:true}})[0].id,2)
assert.equal(recommend(sample,wish,{1:{favorite:true}})[0].id,4)
assert.equal(recommend(sample,wish,{0:{date:100,time:0}},100)[0].id,3)
assert.equal(recommend(sample,wish,{0:{date:100,time:12}},100)[0].reason,'para descubrir')
assert.equal(recommend(sample,wish,{0:{date:100},1:{favorite:true}}).length,3)
assert.equal(recommend([],[],{}).length,0)
const future=JSON.parse(fs.readFileSync('app/upcoming.js','utf8').slice('const upcoming = '.length))
assert.ok(future.length>=1000)
assert.equal(new Set(future.map(f=>f.id)).size,future.length)
assert.ok(future.every(f=>!f.url && f.title && f.year>=2024))
assert.equal(new Set([...future,...catalog].map(f=>f.id)).size,future.length+catalog.length)
assert.deepEqual(selectFilms(sample,{1:{later:120},2:{later:170}},8),[sample[2],sample[1]])
assert.equal(recommend(sample,[],{1:{rating:1}})[0].id,4)
assert.ok(!recommend(sample,[],{1:{rating:-1}}).some(f=>f.id===1))
assert.equal(recommend(sample,[],{1:{rating:-1}}).at(-1).id,4)
assert.ok(catalog.every(f=>f.plot.length>40))
for(const f of future){
  assert.ok(f.plot.trim().length>25,f.title)
  assert.match(f.art,/^stills\/[a-z0-9-]+\.jpg$/)
  assert.ok(fs.statSync('app/'+f.art).size>1000)
}
const recent=browse(catalog,{},4,{recent:true})
assert.ok(recent.every(f=>f.year>=2023))
for(const duration of [3,4]){
  const results=browse(catalog,{},4,{recent:true,duration})
  assert.ok(results.length && results.every(f=>!!f.short===(duration===4)))
}
const {plausibleDuration}=require('./app/library')
assert.equal(plausibleDuration(100,13.068005),false)
assert.equal(plausibleDuration(100,Infinity),false)
assert.equal(plausibleDuration(100,5950),true)
assert.equal(plausibleDuration(1,34),true)
const {promoteWishes}=require('./app/library')
const records={a:{wish:true,rating:1},b:{wish:true}}
const newFilms=[{id:'a',title:'obsesión',alias:'obsession'}]
promoteWishes(newFilms,records,20)
promoteWishes(newFilms,records,40)
assert.deepEqual(records,{a:{later:20,rating:1},b:{wish:true}})
for(const query of ['obsesion','obsession'])assert.deepEqual(browse(newFilms,{},5,{query}),newFilms)
assert.deepEqual(browse([{year:2026,short:true,title:'a'},{year:2026,title:'b'},{year:2025,title:'c'}],{},4,{release:2026}).map(f=>f.title),['b'])
assert.equal(new Set(catalog.map(f=>f.url)).size,catalog.length)
const spiders = query => browse(catalog,{},4,{query}).map(f=>f.id)
assert.ok(spiders('spiderman').length>=10)
assert.deepEqual(spiders('spider-man'),spiders('spiderman'))
assert.deepEqual(spiders('spider man'),spiders('spiderman'))

const searchFilm={title:'el jardín: otra vida',director:'maría pérez',year:2025,genres:['ficción']}
for(const query of ['2025 jardin','PEREZ ficción','otra   jardín','jardín otra','maría 2025']){
  assert.deepEqual(browse([searchFilm],{},5,{query}),[searchFilm])
}
assert.deepEqual(browse([searchFilm],{},5,{query:'jardín 2024'}),[])
assert.equal(recommend(sample,[],{1:{rating:-1}}).at(-1).reason,'para descubrir')
