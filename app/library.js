function selectFilms(films, saved, section) {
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
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
}
function browse(source, saved, section, filters = {}) {
  const {genre, query = '', order, duration, unseen} = filters
  const items = selectFilms(source, saved, section).filter(f =>
    (section !== 3 || saved[f.id]?.date) &&
    (!genre || f.genres.includes(genre)) &&
    (!duration || (duration === 1 ? f.minutes <= 90 : f.minutes > 90)) &&
    (!unseen || !saved[f.id]?.date) &&
    normalizeTitle(f.title).includes(normalizeTitle(query.trim())))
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
