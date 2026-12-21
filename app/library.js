function selectFilms(films, saved, section) {
  if (section === 8) return films.filter(f => saved[f.id]?.later).sort((a,b)=>saved[b.id].later-saved[a.id].later)
  if (section === 1) return films.filter(f => saved[f.id]?.time > 0)
    .sort((a,b) => saved[b.id].date - saved[a.id].date)
  if (section === 2) return films.filter(f => saved[f.id]?.favorite)
  return films
}
function resume(seconds, duration) {
  return seconds >= 5 && seconds < duration - 15 ? Math.floor(seconds) : 0
}
if (typeof module !== 'undefined') module.exports = {selectFilms, resume}

function normalizeTitle(text) {
  return text.toLowerCase().replace(/spider[ -]man/g,'spiderman').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
}
// Las fichas del catálogo son estables durante la sesión.
const searchIndex=new WeakMap()
function filmMatcher(query=''){
  const clean=text=>normalizeTitle(text).replace(/[^a-z0-9]+/g,' ').trim()
  const term=clean(query)
  if(!term)return ()=>true
  const words=term.split(' ')
  return film=>{
    let text=searchIndex.get(film)
    if(text===undefined){
      text=clean([film.title,film.alias,film.local,film.director,film.year,...(film.genres||[])].join(' '))
      searchIndex.set(film,text)
    }
    return words.every(word=>text.includes(word))
  }
}
function browse(source, saved, section, filters = {}) {
  const {genre, query = '', order, duration, unseen} = filters
  const matches=filmMatcher(query)
  const items = selectFilms(source, saved, section).filter(f =>
    (section !== 3 || saved[f.id]?.date) &&
    (!genre || f.genres.includes(genre)) &&
    (!filters.release || (f.year===filters.release && !f.short)) &&
    (!filters.recent || f.year >= 2023) &&
    (!duration || [true,f.minutes <= 90,f.minutes > 90,!f.short,!!f.short][duration]) &&
    (!unseen || !saved[f.id]?.date) &&
    matches(f))
  if(section === 3) return items.sort((a,b)=>saved[b.id].date-saved[a.id].date)
  if(order === 1) items.sort((a,b)=>a.title.localeCompare(b.title,'es'))
  if(order === 2) items.sort((a,b)=>b.year-a.year)
  if(order === 3) items.sort((a,b)=>a.minutes-b.minutes)
  return items
}
function streamURL(url) {
  const source = new URL(url)
  if(source.origin !== 'https://archive.org' || !/^\/download\/[^/]+\/.+\.mp4$/i.test(source.pathname)
      || source.username || source.password || source.search || source.hash)
    throw Error('fuente no admitida')
  return source.href
}
if(typeof module !== 'undefined') Object.assign(module.exports,{browse,streamURL})

// El historial permanece en el televisor. Una visita breve no implica interés.
function recommend(catalog, upcoming, saved, now=Date.now()) {
  const weights=new Map()
  for(const film of [...catalog,...upcoming]){
    const state=saved[film.id]
    if(!state) continue
    const progress=state.date ? (state.time ? Math.min(1,state.time/(film.minutes*60)) : 1) : 0
    const age=Math.max(0,now-(state.date||now))/86400000
    const signal=state.rating===-1 ? -2 : (state.rating===1?4:0)+(state.later?1:0)+(state.favorite?3:0)+(state.wish?1.5:0)+
      (progress>=.1 ? 2*progress*Math.pow(.5,age/60) : 0)
    for(const genre of film.genres){
      weights.set(genre,(weights.get(genre)||0)+signal/film.genres.length)
    }
  }
  const pool=catalog.filter(f=>!saved[f.id]?.rating && !saved[f.id]?.date && !saved[f.id]?.favorite).map(f=>{
    const best=f.genres.slice().sort((a,b)=>(weights.get(b)||0)-(weights.get(a)||0))[0]
    const score=(weights.get(best)||0)
    return {...f,score,best,reason:score>0?'por tu interés en '+best:'para descubrir'}
  })
  const picks=[], counts=new Map()
  while(pool.length && picks.length<30){
    const rank=f=>f.score/((counts.get(f.best)||0)+1)+
      .35/((counts.get(f.best)||0)+1)+.001*(Number(f.year)||1900)
    const pos=pool.reduce((i,f,j)=>rank(f)>rank(pool[i])?j:i,0)
    const [pick]=pool.splice(pos,1)
    counts.set(pick.best,(counts.get(pick.best)||0)+1)
    picks.push(pick)
  }
  return picks
}
if(typeof module!=='undefined') module.exports.recommend=recommend

function plausibleDuration(minutes,seconds){
  return Number.isFinite(seconds) && seconds>0 &&
    seconds>=Math.max(minutes*30,minutes*60-Math.max(35,minutes*12))
}
if(typeof module!=='undefined')module.exports.plausibleDuration=plausibleDuration

function promoteWishes(catalog,saved,now){
  for(const film of catalog){
    const state=saved[film.id]
    if(state?.wish){
      state.later=state.later||now
      delete state.wish
    }
  }
}
if(typeof module!=='undefined')module.exports.promoteWishes=promoteWishes
