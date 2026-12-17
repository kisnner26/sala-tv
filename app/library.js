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
